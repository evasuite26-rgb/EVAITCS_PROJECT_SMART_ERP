import React, {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import { Link } from "react-router-dom";
import {
    FiFlag,
    FiAlertTriangle,
    FiCheckCircle,
    FiPrinter,
    FiDownload,
    FiChevronRight
} from "react-icons/fi";

import managementService from "../services/managementService";
import { EmployeeModal } from "../components/ExecutiveSalesPerformance";
import { PERFORMANCE_LEVELS } from "../components/ExecutiveCharts";
import {
    getErrorMessage,
    formatDate,
    formatDateTime,
    titleCase
} from "../utils/managementFormatters";

// Old stylesheet stays imported: the detail pop-ups (em-modal-*, em-detail-table ...) still use it.
import "../styles/executiveEmployee.css";
import "../styles/executiveDashboard.css";

const TARGETS = {
    employeeAttendance: 90,   // % present vs eligible days
    employeePerformance: 70,  // % average performance score
    employeeCoverage: 100,    // % of employees that have a score
    candidateAttendance: 80,  // % candidate attendance
    candidateScore: 70,       // % (average assessment score / 10)
    followupCompletion: 80,   // % follow-ups completed
    counsellorFloor: 50,      // % below this a counsellor is flagged
    leadConversion: 20,       // % converted leads of all leads
    selectionRate: 40,        // % selected of (selected + rejected)
    selectionFlag: 30         // % below this a Sales employee is flagged
};

const MIN_DECIDED_INTERVIEWS = 3;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const number = (value) =>
    Number(value ?? 0).toLocaleString("en-IN");

const percent = (value) =>
    value == null ? "—" : `${Number(value).toFixed(1)}%`;

const score10 = (value) =>
    value == null ? "—" : `${Number(value).toFixed(2)}/10`;

const whole = (value) =>
    value == null ? "—" : `${Math.round(Number(value))}%`;

const shortDate = (value) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short"
    });

const CATEGORY_META = PERFORMANCE_LEVELS;

const categoryOf = (key) =>
    CATEGORY_META[key] || CATEGORY_META.UNSCORED;

// good = on / above target, warn = within 10% of target, bad = more than 10% below
const statusOf = (value, target) => {
    if (value == null || Number.isNaN(Number(value))) return "na";

    const current = Number(value);

    if (current >= target) return "good";
    if (current >= target * 0.9) return "warn";
    return "bad";
};

const selectionPct = (selected, rejected) => {
    const decided = Number(selected ?? 0) + Number(rejected ?? 0);

    return decided === 0
        ? null
        : (Number(selected ?? 0) / decided) * 100;
};

const SECTIONS = [
    { id: "xd-finance", theme: "finance", label: "Finance" },
    { id: "xd-sales", theme: "sales", label: "Sales" },
    { id: "xd-training", theme: "training", label: "Training" },
    { id: "xd-recruitment", theme: "recruitment", label: "Recruitment" },
    { id: "xd-team", theme: "team", label: "Team Performance" }
];

/* ------------------------------------------------------------------ */
/* Reusable pieces used by the pop-ups                                 */
/* ------------------------------------------------------------------ */

function EmptyState({ children }) {
    return <div className="em-empty-state">{children}</div>;
}

function CategoryChip({ category }) {
    const meta = categoryOf(category);

    return (
        <span
            className="em-chip"
            style={{
                color: meta.color,
                background: `${meta.color}1A`
            }}
        >
            {meta.label}
        </span>
    );
}

function CategoryLegend({ distribution }) {
    const items = Object.keys(CATEGORY_META).map((key) => ({
        key,
        ...CATEGORY_META[key],
        value: Number(distribution?.[key.toLowerCase()] ?? 0)
    }));

    return (
        <div className="em-legend">
            {items.map((item) => (
                <span key={item.key}>
                    <i style={{ background: item.color }} />
                    {item.label}
                    <strong>{number(item.value)}</strong>
                </span>
            ))}
        </div>
    );
}

function DetailModal({
                         eyebrow,
                         title,
                         summary,
                         onClose,
                         children
                     }) {
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };

        window.addEventListener("keydown", handleKeyDown);
        return () =>
            window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    return (
        <div
            className="em-modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                className="em-candidate-modal em-modal-wide"
                role="dialog"
                aria-modal="true"
                aria-labelledby="em-modal-title"
            >
                <header>
                    <div>
                        <span>{eyebrow}</span>
                        <h2 id="em-modal-title">{title}</h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </header>

                <div className="em-modal-body">
                    {summary && (
                        <div className="em-modal-count">{summary}</div>
                    )}
                    {children}
                </div>
            </section>
        </div>
    );
}

function NameList({ items, emptyText }) {
    if (items.length === 0) {
        return <EmptyState>{emptyText}</EmptyState>;
    }

    return (
        <ol className="em-candidate-name-list">
            {items.map((item, index) => (
                <li key={`${item.primary}-${index}`}>
                    <span>{index + 1}</span>
                    <div>
                        <strong>{item.primary || "Unnamed"}</strong>
                        {item.secondary && <small>{item.secondary}</small>}
                    </div>
                </li>
            ))}
        </ol>
    );
}

/* ------------------------------------------------------------------ */
/* Modal bodies                                                        */
/* ------------------------------------------------------------------ */

function EmployeePerformanceBody({ overview }) {
    const rows = [...(overview?.employees ?? [])].sort((a, b) => {
        // Scored employees first (highest first), unscored last.
        const left = a.performancePercentage;
        const right = b.performancePercentage;

        if (left == null && right == null) {
            return a.employeeName.localeCompare(b.employeeName);
        }
        if (left == null) return 1;
        if (right == null) return -1;
        return Number(right) - Number(left);
    });

    if (rows.length === 0) {
        return <EmptyState>No employee records available.</EmptyState>;
    }

    return (
        <>
            <CategoryLegend
                distribution={overview?.performanceDistribution}
            />

            <div className="em-table-wrap">
                <table className="em-detail-table">
                    <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Department</th>
                        <th>Performance</th>
                        <th>Level</th>
                        <th>Based on</th>
                    </tr>
                    </thead>

                    <tbody>
                    {rows.map((employee) => {
                        const meta = categoryOf(
                            employee.performanceCategory
                        );

                        return (
                            <tr key={employee.personId}>
                                <td>
                                    <strong>{employee.employeeName}</strong>
                                </td>
                                <td>{employee.departmentName || "—"}</td>
                                <td>
                                    <strong style={{ color: meta.color }}>
                                        {employee.performancePercentage == null
                                            ? "—"
                                            : percent(
                                                employee.performancePercentage
                                            )}
                                    </strong>
                                </td>
                                <td>
                                    <CategoryChip
                                        category={employee.performanceCategory}
                                    />
                                </td>
                                <td className="em-basis">
                                    {employee.performanceBasis || "—"}
                                    {employee.performanceDetail && (
                                        <small>{employee.performanceDetail}</small>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>

            <p className="em-modal-note">
                Scored by role: Sales on interviews scheduled,
                Counsellor on follow-up completion, Trainer on course
                topics completed, Interview Coordinator on interviews
                completed, External Trainer on assessments taken and
                Sales Team Lead on interviews given a coordinator.
                Project Coordinator (and any role without recorded work) is
                scored on attendance.
            </p>
        </>
    );
}

function EmployeeAttendanceBody({ overview }) {
    const rows = overview?.employees ?? [];

    if (rows.length === 0) {
        return <EmptyState>No employee records available.</EmptyState>;
    }

    return (
        <div className="em-table-wrap">
            <table className="em-detail-table">
                <thead>
                <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Present / Working days</th>
                    <th>Attendance</th>
                </tr>
                </thead>

                <tbody>
                {rows.map((employee) => {
                    const value = employee.attendancePercentage;

                    return (
                        <tr key={employee.personId}>
                            <td>
                                <strong>{employee.employeeName}</strong>
                            </td>
                            <td>{employee.departmentName || "—"}</td>
                            <td>
                                {number(employee.presentDays)}
                                {" / "}
                                {number(employee.eligibleDays)}
                            </td>
                            <td>
                                <div className="em-inline-bar">
                                        <span className="em-mini-track">
                                            <span
                                                style={{
                                                    width: `${Number(value ?? 0)}%`,
                                                    background: "#279c79"
                                                }}
                                            />
                                        </span>
                                    <strong>{percent(value)}</strong>
                                </div>
                            </td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}

function CandidatePerformanceBody({ candidates, batch }) {
    const rows = candidates.filter(
        (candidate) => !batch || candidate.batchId === batch.batchId
    );

    if (rows.length === 0) {
        return (
            <EmptyState>
                No candidate assessment data available.
            </EmptyState>
        );
    }

    return (
        <div className="em-table-wrap">
            <table className="em-detail-table">
                <thead>
                <tr>
                    <th>Candidate</th>
                    <th>Batch</th>
                    <th>Assessments</th>
                    <th>Average / 10</th>
                    <th>Level</th>
                </tr>
                </thead>

                <tbody>
                {rows.map((candidate) => (
                    <tr key={`${candidate.batchId}-${candidate.personId}`}>
                        <td>
                            <strong>{candidate.candidateName}</strong>
                        </td>
                        <td>{candidate.batchName}</td>
                        <td>{number(candidate.assessmentsCompleted)}</td>
                        <td>
                            <strong>
                                {score10(candidate.averageScoreOutOf10)}
                            </strong>
                        </td>
                        <td>
                            <CategoryChip
                                category={candidate.performanceCategory}
                            />
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* New dashboard building blocks                                       */
/* ------------------------------------------------------------------ */

function Badge({ tone = "slate", children }) {
    return <span className={`xd-badge xd-badge-${tone}`}>{children}</span>;
}

function Kpi({ label, value, helper, helperTone, onClick }) {
    const body = (
        <>
            <span className="xd-kpi-label">{label}</span>
            <strong className="xd-kpi-value">{value ?? "—"}</strong>
            {helper && (
                <small className={`xd-kpi-helper${helperTone ? ` xd-${helperTone}` : ""}`}>
                    {helper}
                </small>
            )}
        </>
    );

    if (onClick) {
        return (
            <button type="button" className="xd-kpi xd-clickable" onClick={onClick}>
                {body}
            </button>
        );
    }

    return <article className="xd-kpi">{body}</article>;
}

function Card({ title, meta, children, className = "" }) {
    return (
        <div className={`xd-card ${className}`}>
            <div className="xd-card-head">
                <h3>{title}</h3>
                {meta && <span className="xd-card-meta">{meta}</span>}
            </div>
            {children}
        </div>
    );
}

function Empty({ children }) {
    return <div className="xd-empty">{children}</div>;
}

// Vertical bars: value above the bar, label below (item.dark = darker highlight)
function VBars({ data, max, height = 150, format = number, emptyText }) {
    const items = data ?? [];

    if (items.length === 0) return <Empty>{emptyText}</Empty>;

    const top = Math.max(
        1,
        max ?? Math.max(...items.map((item) => Number(item.value ?? 0)))
    );

    return (
        <div className="xd-vbars-scroll">
            <div
                className="xd-vbars"
                style={{
                    "--xd-h": `${height}px`,
                    minWidth: `${items.length * 46}px`
                }}
            >
                {items.map((item) => {
                    const value = Number(item.value ?? 0);

                    return (
                        <div
                            className="xd-vbar"
                            key={item.label}
                            title={item.tooltip ?? `${item.label}: ${format(value)}`}
                        >
                            <span className="xd-vbar-value">
                                {item.empty ? "—" : format(value)}
                            </span>

                            <div className="xd-vbar-plot">
                                <div
                                    className={`xd-vbar-fill${item.dark ? " xd-dark" : ""}${item.empty ? " xd-empty-bar" : ""}`}
                                    style={{
                                        height: `${Math.min(100, (value / top) * 100)}%`,
                                        ...(item.color ? { background: item.color } : {})
                                    }}
                                />
                            </div>

                            <span className="xd-vbar-label">{item.label}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// label | bar | value rows (item.red = red bar, item.onClick = clickable row)
function HBars({ data, format = number, emptyText, suffix }) {
    const items = data ?? [];

    if (items.length === 0) return <Empty>{emptyText}</Empty>;

    const top = Math.max(1, ...items.map((item) => Number(item.value ?? 0)));

    return (
        <div className="xd-hbars">
            {items.map((item) => {
                const value = Number(item.value ?? 0);

                const row = (
                    <>
                        <span className="xd-hbar-label" title={item.label}>
                            {item.label}
                        </span>

                        <span className="xd-hbar-track">
                            <span
                                className={item.red ? "xd-red-fill" : ""}
                                style={{
                                    width: `${(value / top) * 100}%`,
                                    ...(item.color ? { background: item.color } : {})
                                }}
                            />
                        </span>

                        <strong className="xd-hbar-value">{format(value)}</strong>

                        {suffix && (
                            <small className="xd-hbar-suffix">{suffix(item)}</small>
                        )}
                    </>
                );

                return item.onClick ? (
                    <button
                        type="button"
                        key={item.label}
                        className="xd-hbar-row xd-clickable"
                        onClick={item.onClick}
                    >
                        {row}
                    </button>
                ) : (
                    <div className="xd-hbar-row" key={item.label}>
                        {row}
                    </div>
                );
            })}
        </div>
    );
}

function SectionBand({ theme, id, title, subtitle, children }) {
    return (
        <section className={`xd-section xd-theme-${theme}`} id={id}>
            <header className="xd-band">
                <h2>{title}</h2>
                <span>{subtitle}</span>
            </header>

            <div className="xd-section-body">{children}</div>
        </section>
    );
}

function FlagCard({ theme, title, flags, emptyText, onOpen }) {
    return (
        <article className={`xd-flag-card xd-theme-${theme}`}>
            <header>
                <h3>{title}</h3>
                {flags.length > 0 && (
                    <span className="xd-flag-count">
                        {flags.length} {flags.length === 1 ? "flag" : "flags"}
                    </span>
                )}
            </header>

            <ul>
                {flags.length === 0 ? (
                    <li className="xd-flag-clear">
                        <FiCheckCircle size={15} />
                        <span>{emptyText}</span>
                    </li>
                ) : (
                    flags.map((flag) => (
                        <li key={flag.key}>
                            <button type="button" onClick={() => onOpen(flag)}>
                                <FiAlertTriangle size={15} />
                                <span>{flag.text}</span>
                            </button>
                        </li>
                    ))
                )}
            </ul>
        </article>
    );
}

function DepartmentCard({ department, onOpen }) {
    const measures = [
        {
            label: "Average attendance",
            value: department.attendance,
            target: TARGETS.employeeAttendance
        },
        {
            label: "Average performance",
            value: department.performance,
            target: TARGETS.employeePerformance
        },
        {
            label: "Employees with a score",
            value: department.headcount
                ? (department.scoredCount / department.headcount) * 100
                : null,
            target: TARGETS.employeeCoverage
        }
    ];

    const statuses = measures.map((item) => statusOf(item.value, item.target));

    let overall = "good";
    if (statuses.includes("warn")) overall = "warn";
    if (statuses.includes("bad") || department.below > 0) overall = "bad";

    const overallLabel = {
        good: "On track",
        warn: "Watch",
        bad: "Needs attention"
    }[overall];

    const total = Math.max(
        1,
        department.on + department.watch + department.below + department.unscored
    );

    const segments = [
        ["on", department.on],
        ["watch", department.watch],
        ["below", department.below],
        ["unscored", department.unscored]
    ];

    return (
        <button
            type="button"
            className="xd-dept xd-clickable"
            onClick={() => onOpen(department.name)}
        >
            <div className="xd-dept-head">
                <div>
                    <h4>{department.name}</h4>
                    <small>
                        {number(department.headcount)}{" "}
                        {department.headcount === 1 ? "person" : "people"}
                    </small>
                </div>

                <Badge tone={{ good: "green", warn: "amber", bad: "red" }[overall]}>
                    {overallLabel}
                </Badge>
            </div>

            <div className="xd-dept-measures">
                {measures.map((item, index) => (
                    <div key={item.label}>
                        <span>{item.label}</span>
                        <p>
                            <i className={`xd-dot xd-dot-${statuses[index]}`} />
                            <strong>{whole(item.value)}</strong>
                            <em>target {item.target}%</em>
                        </p>
                    </div>
                ))}
            </div>

            <div className="xd-dept-foot">
                <span>Employees on track</span>

                <div className="xd-seg-track">
                    {segments
                        .filter(([, count]) => count > 0)
                        .map(([key, count]) => (
                            <span
                                key={key}
                                className={`xd-seg xd-seg-${key}`}
                                style={{ width: `${(count / total) * 100}%` }}
                            />
                        ))}
                </div>

                <small>
                    {department.on} on track · {department.watch} watch ·{" "}
                    {department.below} below
                    {department.unscored > 0 && ` · ${department.unscored} not scored`}
                </small>
            </div>
        </button>
    );
}

/* ------------------------------------------------------------------ */
/* CSV export                                                          */
/* ------------------------------------------------------------------ */

const csvCell = (value) => {
    let text = value == null ? "" : String(value);

    // Stop spreadsheet formula injection from names / free text.
    if (/^[=+\-@]/.test(text)) text = `'${text}`;

    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const downloadCsv = (rows, fileName) => {
    const content = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${content}`], {
        type: "text/csv;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ExecutiveManagementDashboardPage() {

    const [dashboard, setDashboard] = useState(null);
    const [trend, setTrend] = useState(null);
    const [learning, setLearning] = useState(null);
    const [employees, setEmployees] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [leads, setLeads] = useState(null);
    const [sales, setSales] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // { type: "...", payload?: ... }
    const [modal, setModal] = useState(null);
    const closeModal = useCallback(() => setModal(null), []);
    const [salesEmployeeId, setSalesEmployeeId] = useState(null);

    useEffect(() => {
        let active = true;

        const loadDashboard = async () => {
            setLoading(true);
            setError("");

            const results = await Promise.allSettled([
                managementService.getDashboard(),
                managementService.getActivityTrend(),
                managementService.getCandidateLearningDashboard(),
                managementService.getEmployeeOverview(),
                managementService.getCurrent15WorkingDayCandidateAnalytics(),
                managementService.getLeadOverview(),
                managementService.getSalesPerformance()
            ]);

            if (!active) return;

            const [
                dashboardResult,
                trendResult,
                learningResult,
                employeeResult,
                analyticsResult,
                leadResult,
                salesResult
            ] = results;

            if (dashboardResult.status === "fulfilled") setDashboard(dashboardResult.value);
            if (trendResult.status === "fulfilled") setTrend(trendResult.value);
            if (learningResult.status === "fulfilled") setLearning(learningResult.value);
            if (employeeResult.status === "fulfilled") setEmployees(employeeResult.value);
            if (analyticsResult.status === "fulfilled") setAnalytics(analyticsResult.value);
            if (leadResult.status === "fulfilled") setLeads(leadResult.value);
            if (salesResult.status === "fulfilled") setSales(salesResult.value);

            const failures = results.filter(
                (result) => result.status === "rejected"
            );

            if (failures.length) {
                setError(
                    failures
                        .map((result) =>
                            getErrorMessage(
                                result.reason,
                                "Unable to load one or more executive reports."
                            )
                        )
                        .join(" | ")
                );
            }

            setLoading(false);
        };

        loadDashboard();

        return () => {
            active = false;
        };
    }, []);

    /* ----------------------------- derived data ----------------------------- */

    const stages = useMemo(
        () => Object.entries(dashboard?.candidatesByStage ?? {})
            .sort((a, b) => Number(b[1]) - Number(a[1])),
        [dashboard]
    );

    // Every candidate name once, with the stage it is currently in.
    const allCandidateNames = useMemo(
        () => Object.entries(dashboard?.candidateNamesByStage ?? {})
            .flatMap(([stage, names]) =>
                (names ?? []).map((name) => ({
                    primary: name,
                    secondary: titleCase(stage)
                }))
            ),
        [dashboard]
    );

    const employeeRows = useMemo(
        () => employees?.employees ?? [],
        [employees]
    );

    const departments = useMemo(() => {
        const map = new Map();

        for (const employee of employeeRows) {
            const name = employee.departmentName || "Unassigned";

            if (!map.has(name)) {
                map.set(name, {
                    name,
                    headcount: 0,
                    present: 0,
                    eligible: 0,
                    scoreTotal: 0,
                    scoredCount: 0,
                    on: 0,
                    watch: 0,
                    below: 0,
                    unscored: 0
                });
            }

            const department = map.get(name);

            department.headcount++;
            department.present += Number(employee.presentDays ?? 0);
            department.eligible += Number(employee.eligibleDays ?? 0);

            // Unscored employees are never counted as 0%.
            if (employee.performancePercentage != null) {
                department.scoreTotal += Number(employee.performancePercentage);
                department.scoredCount++;
            }

            const level = employee.performanceCategory;

            if (employee.performancePercentage == null || level === "UNSCORED") {
                department.unscored++;
            } else if (level === "EXCELLENT" || level === "GOOD") {
                department.on++;
            } else if (level === "AVERAGE") {
                department.watch++;
            } else {
                department.below++;
            }
        }

        return [...map.values()]
            .map((item) => ({
                ...item,
                attendance: item.eligible
                    ? Math.min(100, (item.present / item.eligible) * 100)
                    : null,
                performance: item.scoredCount
                    ? item.scoreTotal / item.scoredCount
                    : null
            }))
            .sort((a, b) => b.headcount - a.headcount);
    }, [employeeRows]);

    const salesEmployees = useMemo(
        () => [...(sales?.employees ?? [])].sort(
            (a, b) =>
                Number(b.completedInterviewRecords)
                - Number(a.completedInterviewRecords)
        ),
        [sales]
    );

    const salesTotals = useMemo(() => {
        const sum = (key) =>
            salesEmployees.reduce(
                (total, item) => total + Number(item[key] ?? 0),
                0
            );

        return {
            pendingResult: sum("pendingFeedbackCount"),
            noShows: sum("candidateNoShows"),
            upcoming: sum("upcomingInterviews")
        };
    }, [salesEmployees]);

    const upcomingRows = useMemo(
        () => salesEmployees
            .flatMap((employee) =>
                (employee.upcomingInterviewDetails ?? []).map((item) => ({
                    ...item,
                    employeeName: employee.employeeName
                }))
            )
            .sort((a, b) =>
                String(a.scheduledStart ?? "").localeCompare(
                    String(b.scheduledStart ?? "")
                )
            )
            .slice(0, 8),
        [salesEmployees]
    );

    const candidates = useMemo(
        () => learning?.candidates ?? [],
        [learning]
    );

    const poorCandidates = candidates.filter(
        (candidate) => candidate.performanceCategory === "POOR"
    ).length;

    const candidateRows = useMemo(
        () => [...candidates]
            .filter((candidate) => candidate.averageScoreOutOf10 != null)
            .sort(
                (a, b) =>
                    Number(a.averageScoreOutOf10) - Number(b.averageScoreOutOf10)
            )
            .slice(0, 8),
        [candidates]
    );

    const counsellors = useMemo(
        () => leads?.counsellors ?? [],
        [leads]
    );

    const selectionRate = selectionPct(
        sales?.totalSelectedInterviews,
        sales?.totalRejectedInterviews
    );

    const batchBars = useMemo(() => {
        const bars = (learning?.batches ?? []).map((batch) => ({
            label: batch.batchName,
            value: Number(batch.averageScoreOutOf10 ?? 0),
            tooltip: `${batch.batchName}: ${score10(batch.averageScoreOutOf10)}`
        }));

        const best = Math.max(0, ...bars.map((bar) => bar.value));

        return bars.map((bar) => ({ ...bar, dark: bar.value === best && best > 0 }));
    }, [learning]);

    // Every working day of the period is plotted. A day with no attendance
    // marked (no class) shows an empty bar instead of a misleading 0%.
    const attendanceBars = (trend?.days ?? []).map((day) => {
        const recorded = Number(day.attendanceRecords ?? 0);

        if (recorded === 0) {
            return {
                label: shortDate(day.date),
                value: 0,
                empty: true,
                tooltip: `${shortDate(day.date)}: no attendance marked`
            };
        }

        return {
            label: shortDate(day.date),
            value: (Number(day.presentAttendanceRecords ?? 0) / recorded) * 100,
            tooltip: `${shortDate(day.date)}: ${number(day.presentAttendanceRecords)} present of ${number(recorded)}`
        };
    });

    const applicationBars = (trend?.days ?? []).map((day) => ({
        label: shortDate(day.date),
        value: Number(day.applicationsReceived ?? 0),
        tooltip: `${shortDate(day.date)}: ${number(day.applicationsReceived)} applications`
    }));

    const enrollmentBars = Object.entries(analytics?.enrollmentStageDistribution ?? {})
        .map(([stage, count]) => ({ label: titleCase(stage), value: Number(count) }));

    const leadStatusBars = Object.entries(leads?.leadsByStatus ?? {})
        .map(([status, count]) => ({ label: titleCase(status), value: Number(count) }))
        .sort((a, b) => b.value - a.value);

    const leadConversion = leads?.totalLeads
        ? (Number(leads.convertedLeads ?? 0) / Number(leads.totalLeads)) * 100
        : null;

    const outcomeBars = [
        { label: "Selected", value: sales?.totalSelectedInterviews, color: "#15803d" },
        { label: "Rejected", value: sales?.totalRejectedInterviews, color: "#b91c1c" },
        { label: "Candidate no-show", value: salesTotals.noShows, color: "#d97706" },
        { label: "Result pending", value: salesTotals.pendingResult, color: "#64748b" }
    ];

    /* ------------------------------- red flags ------------------------------- */

    const flags = useMemo(() => {
        const result = { finance: [], sales: [], training: [], recruitment: [], team: [] };

        if (loading) return result;

        // ---- Sales
        if (salesTotals.pendingResult > 0) {
            result.sales.push({
                key: "s-pending",
                section: "xd-sales",
                text: `${number(salesTotals.pendingResult)} interview${salesTotals.pendingResult === 1 ? "" : "s"} done, result not entered yet`
            });
        }

        const lowSelection = salesEmployees.filter((employee) => {
            const decided = Number(employee.selectedInterviews ?? 0)
                + Number(employee.rejectedInterviews ?? 0);
            const rate = selectionPct(
                employee.selectedInterviews,
                employee.rejectedInterviews
            );

            return decided >= MIN_DECIDED_INTERVIEWS
                && rate != null
                && rate < TARGETS.selectionFlag;
        });

        if (lowSelection.length > 0) {
            result.sales.push({
                key: "s-selection",
                section: "xd-sales",
                text: `${lowSelection[0].employeeName}${lowSelection.length > 1 ? ` +${lowSelection.length - 1} more` : ""}: selection rate below ${TARGETS.selectionFlag}%`
            });
        }

        if (salesTotals.noShows > 0) {
            result.sales.push({
                key: "s-noshow",
                section: "xd-sales",
                text: `${number(salesTotals.noShows)} candidate no-show${salesTotals.noShows === 1 ? "" : "s"} in this period`
            });
        }

        // ---- Training
        if (poorCandidates > 0) {
            result.training.push({
                key: "t-poor",
                modal: { type: "candidatePerformance", payload: null },
                text: `${number(poorCandidates)} candidate${poorCandidates === 1 ? "" : "s"} rated Poor in assessments`
            });
        }

        const candidateAttendance = dashboard?.attendanceCompliancePercentage;

        if (candidateAttendance != null
            && Number(candidateAttendance) < TARGETS.candidateAttendance) {
            result.training.push({
                key: "t-attendance",
                section: "xd-training",
                text: `Candidate attendance ${percent(candidateAttendance)}, below ${TARGETS.candidateAttendance}% target`
            });
        }

        if (Number(analytics?.droppedEnrollments ?? 0) > 0) {
            result.training.push({
                key: "t-dropped",
                section: "xd-training",
                text: `${number(analytics.droppedEnrollments)} enrollment${analytics.droppedEnrollments === 1 ? "" : "s"} dropped out`
            });
        }

        // ---- Recruitment
        const followup = leads?.followupCompletionPercentage;

        if (followup != null && Number(followup) < TARGETS.followupCompletion) {
            result.recruitment.push({
                key: "r-followup",
                section: "xd-recruitment",
                text: `Follow-up completion ${percent(followup)} vs ${TARGETS.followupCompletion}% target`
            });
        }

        const lowCounsellors = counsellors.filter(
            (item) =>
                item.followupCompletionPercentage != null
                && Number(item.followupCompletionPercentage) < TARGETS.counsellorFloor
        );

        if (lowCounsellors.length > 0) {
            result.recruitment.push({
                key: "r-counsellor",
                section: "xd-recruitment",
                text: `${lowCounsellors.length} counsellor${lowCounsellors.length === 1 ? "" : "s"} below ${TARGETS.counsellorFloor}% follow-up completion`
            });
        }

        if (leadConversion != null && leadConversion < TARGETS.leadConversion) {
            result.recruitment.push({
                key: "r-conversion",
                section: "xd-recruitment",
                text: `Lead conversion ${percent(leadConversion)}, below ${TARGETS.leadConversion}% target`
            });
        }

        // ---- Team
        const lowAttendance = departments
            .filter((item) => item.attendance != null
                && item.attendance < TARGETS.employeeAttendance)
            .sort((a, b) => a.attendance - b.attendance);

        if (lowAttendance.length > 0) {
            result.team.push({
                key: "e-attendance",
                modal: { type: "department", payload: lowAttendance[0].name },
                text: `${lowAttendance[0].name}: attendance ${percent(lowAttendance[0].attendance)} vs ${TARGETS.employeeAttendance}% target${lowAttendance.length > 1 ? ` (+${lowAttendance.length - 1} more)` : ""}`
            });
        }

        const poorEmployees = employeeRows.filter(
            (item) => item.performanceCategory === "POOR"
        ).length;

        if (poorEmployees > 0) {
            result.team.push({
                key: "e-poor",
                modal: { type: "employeePerformance" },
                text: `${poorEmployees} employee${poorEmployees === 1 ? "" : "s"} rated Poor on performance`
            });
        }

        const unscored = employeeRows.filter(
            (item) => item.performancePercentage == null
        ).length;

        if (unscored > 0) {
            result.team.push({
                key: "e-unscored",
                modal: { type: "employeePerformance" },
                text: `${unscored} employee${unscored === 1 ? " has" : "s have"} no performance score yet`
            });
        }

        return result;
    }, [
        loading, salesTotals, salesEmployees, poorCandidates, dashboard,
        analytics, leads, counsellors, leadConversion, departments, employeeRows
    ]);

    const openFlagCount = Object.values(flags)
        .reduce((sum, list) => sum + list.length, 0);

    /* -------------------------------- actions -------------------------------- */

    const scrollTo = (id) =>
        document.getElementById(id)?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    const openFlag = (flag) => {
        if (flag.modal) {
            setModal(flag.modal);
            return;
        }

        if (flag.section) scrollTo(flag.section);
    };

    const periodLabel = dashboard?.fromDate
        ? `${formatDate(dashboard.fromDate)} — ${formatDate(dashboard.toDate)}`
        : "—";

    const exportCsv = () => {
        const rows = [];
        const add = (...cells) => rows.push(cells);

        add("Executive Dashboard");
        add("Reporting period", periodLabel);
        add();

        add("RED FLAGS");
        add("Area", "Flag");
        SECTIONS.forEach((section) => {
            const key = section.id.replace("xd-", "");
            (flags[key] ?? []).forEach((flag) =>
                add(section.label, flag.text)
            );
        });
        add();

        add("DEPARTMENTS");
        add("Department", "Employees", "Avg attendance %", "Avg performance %",
            "On track", "Watch", "Below", "Not scored");
        departments.forEach((item) =>
            add(item.name, item.headcount,
                item.attendance == null ? "" : item.attendance.toFixed(1),
                item.performance == null ? "" : item.performance.toFixed(1),
                item.on, item.watch, item.below, item.unscored)
        );
        add();

        add("SALES - EMPLOYEE REPORT");
        add("Employee", "Interviews done", "Selected", "Rejected", "Result pending",
            "Upcoming", "Selection rate %", "Placed", "Placed (all time)");
        salesEmployees.forEach((item) => {
            const rate = selectionPct(item.selectedInterviews, item.rejectedInterviews);

            add(item.employeeName, item.completedInterviewRecords,
                item.selectedInterviews, item.rejectedInterviews,
                item.pendingFeedbackCount, item.upcomingInterviews,
                rate == null ? "" : rate.toFixed(0),
                item.placements, item.allTimePlacedCandidates);
        });
        add();

        add("CANDIDATE PERFORMANCE");
        add("Candidate", "Batch", "Assessments", "Average / 10", "Level");
        candidates.forEach((item) =>
            add(item.candidateName, item.batchName, item.assessmentsCompleted,
                item.averageScoreOutOf10 ?? "",
                categoryOf(item.performanceCategory).label)
        );
        add();

        add("COUNSELLORS");
        add("Counsellor", "Active leads", "Assigned (period)", "Converted",
            "Conversion %", "Follow-ups done", "Follow-ups scheduled", "Completion %");
        counsellors.forEach((item) =>
            add(item.employeeName, item.activeLeads, item.assignedInPeriod,
                item.convertedInPeriod, item.conversionPercentage ?? "",
                item.followupsCompleted, item.followupsScheduled,
                item.followupCompletionPercentage ?? "")
        );

        downloadCsv(rows, `executive-dashboard-${new Date().toISOString().slice(0, 10)}.csv`);
    };

    /* -------------------------------- pop-ups -------------------------------- */

    const renderModal = () => {
        if (!modal) return null;

        switch (modal.type) {

            case "employees":
                return (
                    <DetailModal
                        eyebrow="Employee register"
                        title="Total Employees"
                        summary={`${number(employeeRows.length)} active employees`}
                        onClose={closeModal}
                    >
                        <NameList
                            items={employeeRows.map((employee) => ({
                                primary: employee.employeeName,
                                secondary: [
                                    employee.designationName,
                                    employee.departmentName
                                ].filter(Boolean).join(" · ")
                            }))}
                            emptyText="No employee records available."
                        />
                    </DetailModal>
                );

            case "employeePerformance":
                return (
                    <DetailModal
                        eyebrow="Employee performance"
                        title="Performance of every employee"
                        summary={`${number(employees?.scoredEmployees)} of ${number(employees?.totalEmployees)} employees scored`}
                        onClose={closeModal}
                    >
                        <EmployeePerformanceBody overview={employees} />
                    </DetailModal>
                );

            case "employeeAttendance":
                return (
                    <DetailModal
                        eyebrow="Employee attendance"
                        title="Attendance of every employee"
                        summary={`Latest ${employees?.workingDays ?? 15} completed working days`}
                        onClose={closeModal}
                    >
                        <EmployeeAttendanceBody overview={employees} />
                    </DetailModal>
                );

            case "department": {
                const rows = employeeRows.filter(
                    (employee) =>
                        (employee.departmentName || "Unassigned") === modal.payload
                );

                const distribution = {};
                rows.forEach((employee) => {
                    const key = (employee.performanceCategory || "UNSCORED").toLowerCase();
                    distribution[key] = (distribution[key] ?? 0) + 1;
                });

                return (
                    <DetailModal
                        eyebrow="Department"
                        title={modal.payload}
                        summary={`${number(rows.length)} employees`}
                        onClose={closeModal}
                    >
                        <EmployeePerformanceBody
                            overview={{
                                ...employees,
                                employees: rows,
                                performanceDistribution: distribution
                            }}
                        />
                    </DetailModal>
                );
            }

            case "candidates":
                return (
                    <DetailModal
                        eyebrow="Candidate register"
                        title="Total Candidates"
                        summary={`${number(allCandidateNames.length)} candidate names returned`}
                        onClose={closeModal}
                    >
                        <NameList
                            items={allCandidateNames}
                            emptyText="No candidate names were returned."
                        />
                    </DetailModal>
                );

            case "stage":
                return (
                    <DetailModal
                        eyebrow="Candidate register"
                        title={titleCase(modal.payload)}
                        summary={`${number(
                            (dashboard?.candidateNamesByStage?.[modal.payload] ?? []).length
                        )} candidate names returned`}
                        onClose={closeModal}
                    >
                        <NameList
                            items={(dashboard?.candidateNamesByStage?.[modal.payload] ?? [])
                                .map((name) => ({ primary: name }))}
                            emptyText="No candidate names were returned for this stage."
                        />
                    </DetailModal>
                );

            case "candidatePerformance": {
                const batch = modal.payload;

                return (
                    <DetailModal
                        eyebrow="Candidate performance"
                        title={batch?.batchName || "All candidates"}
                        summary="Individual assessment performance from completed assessment records"
                        onClose={closeModal}
                    >
                        <CandidatePerformanceBody
                            candidates={candidates}
                            batch={batch}
                        />
                    </DetailModal>
                );
            }

            default:
                return null;
        }
    };

    const dash = (value) => (loading ? "—" : value);

    const statusTone = (value, target) =>
        ({ good: "good", warn: "warn", bad: "bad", na: undefined })[statusOf(value, target)];

    /* --------------------------------- view --------------------------------- */

    return (
        <div className="xd-page">

            {/* ================= HEADER ================= */}
            <header className="xd-header">
                <div>

                    <h1>Executive Dashboard</h1>
                    <p>
                        Reporting period {periodLabel} · latest{" "}
                        {dashboard?.workingDays ?? 15} completed working days
                    </p>
                </div>

                <div className="xd-actions">
                    <div className="xd-range">
                        <span>Date range</span>
                        <div>Last {dashboard?.workingDays ?? 15} working days</div>
                    </div>

                </div>
            </header>

            {error && <div className="xd-error">{error}</div>}

            <nav className="xd-pills" aria-label="Dashboard sections">
                {SECTIONS.map((section) => (
                    <button
                        type="button"
                        key={section.id}
                        className={`xd-pill xd-theme-${section.theme}`}
                        onClick={() => scrollTo(section.id)}
                    >
                        {section.label}
                    </button>
                ))}

            </nav>

            {/* ================= RED FLAGS ================= */}
            <section className="xd-flags">
                <div className="xd-flags-title">
                    <FiFlag size={18} />
                    <h2>Red Flags</h2>
                    <span className="xd-open-pill">{openFlagCount} open</span>
                    <small>
                        Auto-generated from the targets used on this page · click a flag to open the records
                    </small>
                </div>

                <div className="xd-flag-grid">
                    <FlagCard
                        theme="finance"
                        title="Finance"
                        flags={flags.finance}
                        emptyText="Finance data is not connected yet"
                        onOpen={openFlag}
                    />
                    <FlagCard
                        theme="sales"
                        title="Sales"
                        flags={flags.sales}
                        emptyText="No Sales flags"
                        onOpen={openFlag}
                    />
                    <FlagCard
                        theme="training"
                        title="Training"
                        flags={flags.training}
                        emptyText="No Training flags"
                        onOpen={openFlag}
                    />
                    <FlagCard
                        theme="recruitment"
                        title="Recruitment"
                        flags={flags.recruitment}
                        emptyText="No Recruitment flags"
                        onOpen={openFlag}
                    />
                    <FlagCard
                        theme="team"
                        title="Team"
                        flags={flags.team}
                        emptyText="No Team flags"
                        onOpen={openFlag}
                    />
                </div>
            </section>

            {/* ================= FINANCE (no data source yet) ================= */}
            <SectionBand
                theme="finance"
                id="xd-finance"
                title="Finance"
                subtitle="Revenue, collections, overdue payments"
            >
                <div className="xd-kpi-grid">
                    <Kpi label="Revenue collected (MTD)" value="—" helper="No data yet" />
                    <Kpi label="Outstanding" value="—" helper="No data yet" />
                    <Kpi label="Placements (MTD)" value="—" helper="No data yet" />
                    <Kpi label="Forecast next 30 days" value="—" helper="No data yet" />
                </div>

                <div className="xd-grid xd-grid-split">
                    <Card title="Collected vs Forecast">
                        <Empty>Finance data will appear here once it is connected.</Empty>
                    </Card>

                    <Card title="Overdue Payments">
                        <Empty>Finance data will appear here once it is connected.</Empty>
                    </Card>
                </div>
            </SectionBand>

            {/* ================= SALES ================= */}
            <SectionBand
                theme="sales"
                id="xd-sales"
                title="Sales"
                subtitle="Interviews, selections and placements"
            >
                <div className="xd-kpi-grid">
                    <Kpi
                        label="Interviews completed"
                        value={dash(number(sales?.totalCompletedInterviewRecords))}
                        helper={`${number(sales?.totalCandidatesInterviewed)} different candidates`}
                    />
                    <Kpi
                        label="Upcoming interviews"
                        value={dash(number(sales?.totalUpcomingInterviews))}
                        helper="Scheduled in the next 15 days"
                    />
                    <Kpi
                        label="Selection rate"
                        value={dash(selectionRate == null ? "—" : `${selectionRate.toFixed(0)}%`)}
                        helper={`target ${TARGETS.selectionRate}%`}
                        helperTone={statusTone(selectionRate, TARGETS.selectionRate)}
                    />
                    <Kpi
                        label="Placed"
                        value={dash(number(sales?.totalPlacements))}
                        helper={`${number(sales?.totalAllTimePlacements)} placed all time`}
                        helperTone="good"
                    />
                </div>

                <div className="xd-grid xd-grid-split-narrow">
                    <Card title="Interview Outcomes">
                        <HBars
                            data={outcomeBars}
                            emptyText="No interview results in this period."
                        />
                        <p className="xd-note">
                            Result pending = interview done, result not entered yet.
                        </p>
                    </Card>

                    <Card title="Upcoming Interviews" meta="Next 15 days">
                        {upcomingRows.length === 0 ? (
                            <Empty>No interviews scheduled in the next 15 days.</Empty>
                        ) : (
                            <div className="xd-table-wrap">
                                <table className="xd-table">
                                    <thead>
                                    <tr>
                                        <th>Candidate</th>
                                        <th>Client</th>
                                        <th>Round</th>
                                        <th>Date</th>
                                        <th>Employee</th>
                                        <th>Result</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {upcomingRows.map((item) => (
                                        <tr key={item.interviewId}>
                                            <td><strong>{item.candidateName}</strong></td>
                                            <td>{item.clientCompanyName || "—"}</td>
                                            <td>{item.roundType || "—"}</td>
                                            <td>{formatDateTime(item.scheduledStart)}</td>
                                            <td>{item.employeeName}</td>
                                            <td><Badge tone="slate">Scheduled</Badge></td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                </div>

                <Card title="Employee-wise Sales Performance" meta="Select an employee for candidate-level details">
                    {salesEmployees.length === 0 ? (
                        <Empty>{loading ? "Loading Sales performance…" : "No active Sales employees found."}</Empty>
                    ) : (
                        <div className="xd-table-wrap">
                            <table className="xd-table xd-table-num">
                                <thead>
                                <tr>
                                    <th>Employee</th>
                                    <th>Done</th>
                                    <th>Selected</th>
                                    <th>Rejected</th>
                                    <th>Result pending</th>
                                    <th>Upcoming</th>
                                    <th>Placed</th>
                                    <th>Placed (all time)</th>
                                    <th>Selection rate</th>
                                </tr>
                                </thead>
                                <tbody>
                                {salesEmployees.map((employee) => {
                                    const rate = selectionPct(
                                        employee.selectedInterviews,
                                        employee.rejectedInterviews
                                    );
                                    const decided = Number(employee.selectedInterviews ?? 0)
                                        + Number(employee.rejectedInterviews ?? 0);

                                    return (
                                        <tr
                                            key={employee.personId}
                                            className="xd-row-click"
                                            onClick={() => setSalesEmployeeId(employee.personId)}
                                        >
                                            <td>
                                                <strong>{employee.employeeName}</strong>
                                            </td>
                                            <td>{number(employee.completedInterviewRecords)}</td>
                                            <td>{number(employee.selectedInterviews)}</td>
                                            <td>{number(employee.rejectedInterviews)}</td>
                                            <td>{number(employee.pendingFeedbackCount)}</td>
                                            <td>{number(employee.upcomingInterviews)}</td>
                                            <td><strong>{number(employee.placements)}</strong></td>
                                            <td>{number(employee.allTimePlacedCandidates)}</td>
                                            <td
                                                className={
                                                    rate == null
                                                        ? ""
                                                        : decided >= MIN_DECIDED_INTERVIEWS && rate < TARGETS.selectionFlag
                                                            ? "xd-bad"
                                                            : "xd-good"
                                                }
                                            >
                                                <strong>
                                                    {rate == null ? "—" : `${rate.toFixed(0)}%`}
                                                </strong>
                                            </td>
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </SectionBand>

            {/* ================= TRAINING ================= */}
            <SectionBand
                theme="training"
                id="xd-training"
                title="Training"
                subtitle="Candidates in training and their performance"
            >
                <div className="xd-kpi-grid">
                    <Kpi
                        label="Candidates in training"
                        value={dash(number(analytics?.activeEnrollments))}
                        helper={`${number(learning?.totalBatches)} active reporting batches`}
                        onClick={() => setModal({ type: "candidates" })}
                    />
                    <Kpi
                        label="Average score"
                        value={dash(score10(learning?.averageAssessmentScoreOutOf10))}
                        helper={`target ${(TARGETS.candidateScore / 10).toFixed(1)}/10`}
                        helperTone={statusTone(
                            learning?.averageAssessmentScoreOutOf10 == null
                                ? null
                                : Number(learning.averageAssessmentScoreOutOf10) * 10,
                            TARGETS.candidateScore
                        )}
                        onClick={() => setModal({ type: "candidatePerformance", payload: null })}
                    />
                    <Kpi
                        label="Candidate attendance"
                        value={dash(percent(dashboard?.attendanceCompliancePercentage))}
                        helper={`${number(dashboard?.presentAttendanceRecords)} present of ${number(dashboard?.totalAttendanceRecords)} recorded`}
                        helperTone={statusTone(
                            dashboard?.attendanceCompliancePercentage,
                            TARGETS.candidateAttendance
                        )}
                    />
                    <Kpi
                        label="At-risk candidates"
                        value={dash(number(poorCandidates))}
                        helper="Assessment level rated Poor"
                        helperTone={poorCandidates > 0 ? "bad" : undefined}
                        onClick={() => setModal({ type: "candidatePerformance", payload: null })}
                    />
                </div>

                <div className="xd-grid xd-grid-split">
                    <Card title="Batch-wise Average Score" meta="Out of 10 · darker bar = best batch">
                        <VBars
                            data={batchBars}
                            max={10}
                            format={(value) => Number(value).toFixed(1)}
                            emptyText="No completed batch assessments in this period."
                        />
                    </Card>

                    <Card
                        title="Candidate Performance"
                        meta={<Link to="/management/candidate-analytics">Candidate analytics →</Link>}
                    >
                        {candidateRows.length === 0 ? (
                            <Empty>No scored candidate assessments in this period.</Empty>
                        ) : (
                            <div className="xd-table-wrap">
                                <table className="xd-table xd-table-num">
                                    <thead>
                                    <tr>
                                        <th>Candidate</th>
                                        <th>Batch</th>
                                        <th>Avg score</th>
                                        <th>Assessments</th>
                                        <th>Status</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {candidateRows.map((candidate) => {
                                        const level = candidate.performanceCategory;
                                        const tone = level === "EXCELLENT" || level === "GOOD"
                                            ? "green"
                                            : level === "AVERAGE" ? "amber"
                                                : level === "POOR" ? "red" : "slate";
                                        const label = level === "EXCELLENT" || level === "GOOD"
                                            ? "On track"
                                            : level === "AVERAGE" ? "Watch"
                                                : level === "POOR" ? "At risk" : "Not scored";

                                        return (
                                            <tr key={`${candidate.batchId}-${candidate.personId}`}>
                                                <td><strong>{candidate.candidateName}</strong></td>
                                                <td>{candidate.batchName}</td>
                                                <td className={level === "POOR" ? "xd-bad" : ""}>
                                                    <strong>{score10(candidate.averageScoreOutOf10)}</strong>
                                                </td>
                                                <td>{number(candidate.assessmentsCompleted)}</td>
                                                <td><Badge tone={tone}>{label}</Badge></td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <button
                            type="button"
                            className="xd-link"
                            onClick={() => setModal({ type: "candidatePerformance", payload: null })}
                        >
                            View all candidate performance <FiChevronRight size={14} />
                        </button>
                    </Card>
                </div>

                <div className="xd-grid xd-grid-split">
                    <Card title="Daily Candidate Attendance" meta="% present on each working day · — = attendance not marked">
                        <VBars
                            data={attendanceBars}
                            max={100}
                            height={130}
                            format={(value) => `${Math.round(value)}%`}
                            emptyText="No attendance marked in this period."
                        />
                    </Card>

                    <Card title="Enrollment Stages" meta="Where enrolled candidates are now">
                        <HBars
                            data={enrollmentBars}
                            emptyText="No enrollment records available."
                        />
                    </Card>
                </div>
            </SectionBand>

            {/* ================= RECRUITMENT ================= */}
            <SectionBand
                theme="recruitment"
                id="xd-recruitment"
                title="Recruitment"
                subtitle="Leads, counsellors and candidate pipeline"
            >
                <div className="xd-kpi-grid">
                    <Kpi
                        label="New leads (period)"
                        value={dash(number(leads?.newLeadsInPeriod))}
                        helper={`${number(leads?.totalLeads)} total leads`}
                    />
                    <Kpi
                        label="Converted"
                        value={dash(number(leads?.convertedLeads))}
                        helper={leadConversion == null
                            ? "—"
                            : `lead → converted ${leadConversion.toFixed(0)}%`}
                        helperTone={statusTone(leadConversion, TARGETS.leadConversion)}
                    />
                    <Kpi
                        label="Follow-up completion"
                        value={dash(percent(leads?.followupCompletionPercentage))}
                        helper={`target ${TARGETS.followupCompletion}%`}
                        helperTone={statusTone(
                            leads?.followupCompletionPercentage,
                            TARGETS.followupCompletion
                        )}
                    />
                    <Kpi
                        label="Total candidates"
                        value={dash(number(dashboard?.totalCandidates))}
                        helper="Application records in ERP"
                        onClick={() => setModal({ type: "candidates" })}
                    />
                </div>

                <div className="xd-grid xd-grid-split">
                    <Card title="Counsellor Performance" meta="Leads and follow-ups">
                        {counsellors.length === 0 ? (
                            <Empty>No active counsellors found.</Empty>
                        ) : (
                            <div className="xd-table-wrap">
                                <table className="xd-table xd-table-num">
                                    <thead>
                                    <tr>
                                        <th>Counsellor</th>
                                        <th>Active</th>
                                        <th>Assigned</th>
                                        <th>Converted</th>
                                        <th>Follow-ups</th>
                                        <th>Completion</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {counsellors.map((counsellor) => {
                                        const completion = counsellor.followupCompletionPercentage;
                                        const low = completion != null
                                            && Number(completion) < TARGETS.followupCompletion;

                                        return (
                                            <tr key={counsellor.personId}>
                                                <td><strong>{counsellor.employeeName}</strong></td>
                                                <td>{number(counsellor.activeLeads)}</td>
                                                <td>{number(counsellor.assignedInPeriod)}</td>
                                                <td>{number(counsellor.convertedInPeriod)}</td>
                                                <td>
                                                    {number(counsellor.followupsCompleted)} / {number(counsellor.followupsScheduled)}
                                                </td>
                                                <td>
                                                    <div className="xd-inline-bar">
                                                            <span className="xd-mini-track">
                                                                <span
                                                                    className={low ? "xd-red-fill" : ""}
                                                                    style={{ width: `${Math.min(100, Number(completion ?? 0))}%` }}
                                                                />
                                                            </span>
                                                        <strong className={low ? "xd-bad" : ""}>
                                                            {completion == null ? "—" : `${Math.round(Number(completion))}%`}
                                                        </strong>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>

                    <Card
                        title="Candidate Lifecycle"
                        meta={<Link to="/management/candidate-analytics">Detailed report →</Link>}
                    >
                        <HBars
                            data={stages.map(([stage, count]) => ({
                                label: titleCase(stage),
                                value: Number(count),
                                onClick: () => setModal({ type: "stage", payload: stage })
                            }))}
                            emptyText="No candidate stage records are available."
                        />
                        <p className="xd-note">Select a stage to see the candidate names.</p>
                    </Card>
                </div>

                <div className="xd-grid xd-grid-split">
                    <Card title="Leads by Status" meta="All active leads">
                        <HBars
                            data={leadStatusBars}
                            emptyText="No lead records available."
                        />
                    </Card>

                    <Card title="Applications per Day" meta="Applications received">
                        <VBars
                            data={applicationBars}
                            height={130}
                            emptyText="No activity recorded in this reporting period."
                        />
                    </Card>
                </div>
            </SectionBand>

            {/* ================= TEAM PERFORMANCE ================= */}
            <SectionBand
                theme="team"
                id="xd-team"
                title="Team Performance"
                subtitle="Department scorecard, actual vs target"
            >
                <div className="xd-kpi-grid">
                    <Kpi
                        label="Total employees"
                        value={dash(number(employees?.totalEmployees ?? dashboard?.totalActiveEmployees))}
                        helper="Employees with ACTIVE status"
                        onClick={() => setModal({ type: "employees" })}
                    />
                    <Kpi
                        label="Average performance"
                        value={dash(percent(employees?.averagePerformancePercentage))}
                        helper={`${number(employees?.scoredEmployees)} of ${number(employees?.totalEmployees)} employees scored`}
                        helperTone={statusTone(
                            employees?.averagePerformancePercentage,
                            TARGETS.employeePerformance
                        )}
                        onClick={() => setModal({ type: "employeePerformance" })}
                    />
                    <Kpi
                        label="Employee attendance"
                        value={dash(percent(employees?.attendanceCompliancePercentage))}
                        helper={`target ${TARGETS.employeeAttendance}%`}
                        helperTone={statusTone(
                            employees?.attendanceCompliancePercentage,
                            TARGETS.employeeAttendance
                        )}
                        onClick={() => setModal({ type: "employeeAttendance" })}
                    />
                    <Kpi
                        label="Departments"
                        value={dash(number(departments.length))}
                        helper="With active employees"
                    />
                </div>

                <div className="xd-legend">
                    <span><i className="xd-dot xd-dot-good" /> On target</span>
                    <span><i className="xd-dot xd-dot-warn" /> Within 10% of target</span>
                    <span><i className="xd-dot xd-dot-bad" /> More than 10% below target</span>
                </div>

                {departments.length === 0 ? (
                    <Empty>No department employee data is available.</Empty>
                ) : (
                    <div className="xd-dept-grid">
                        {departments.map((department) => (
                            <DepartmentCard
                                key={department.name}
                                department={department}
                                onOpen={(name) => setModal({ type: "department", payload: name })}
                            />
                        ))}
                    </div>
                )}

                <Link to="/management/employee-analytics" className="xd-link">
                    Open Employee Analytics <FiChevronRight size={14} />
                </Link>

                <p className="xd-note">
                    Each department shows its 3 key measures. Select a card to open that
                    department's employee list. Targets are set at the top of this page.
                </p>
            </SectionBand>

            <footer className="xd-footer">
                Colors: Finance green · Sales blue · Training purple · Recruitment amber · Team slate ·
                Red = flag / below threshold. Executive reports are derived from actual ERP business
                records. Employee performance is scored by role. Candidate attendance counts company
                working days only.
            </footer>

            {renderModal()}

            {salesEmployeeId != null && (
                <EmployeeModal
                    employees={salesEmployees}
                    initialId={salesEmployeeId}
                    onClose={() => setSalesEmployeeId(null)}
                />
            )}
        </div>
    );
}
