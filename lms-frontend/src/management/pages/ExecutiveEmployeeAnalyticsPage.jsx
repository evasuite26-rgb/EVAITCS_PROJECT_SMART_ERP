import React, {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import { Link } from "react-router-dom";

import managementService from "../services/managementService";
import ExecutiveSalesPerformance from "../components/ExecutiveSalesPerformance";
import {
    DonutChart,
    BarChart,
    HorizontalBars,
    PERFORMANCE_LEVELS
} from "../components/ExecutiveCharts";
import {
    getErrorMessage,
    formatDate,
    titleCase
} from "../utils/managementFormatters";

import "../styles/executiveEmployee.css";

// Added by Shweta - 2026-11-24
// Final merged page: ExecutiveDashboardPage.jsx is no longer needed.

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const number = (value) =>
    Number(value ?? 0).toLocaleString("en-IN");

const percent = (value) =>
    value == null ? "—" : `${Number(value).toFixed(1)}%`;

const score10 = (value) =>
    value == null ? "—" : `${Number(value).toFixed(2)}/10`;

const CATEGORY_META = PERFORMANCE_LEVELS;

const categoryOf = (key) =>
    CATEGORY_META[key] || CATEGORY_META.UNSCORED;



/* ------------------------------------------------------------------ */
/* Reusable UI pieces                                                  */
/* ------------------------------------------------------------------ */

function MetricCard({
    label,
    value,
    description,
    tone = "blue",
    onClick
}) {
    const content = (
        <>
            <span className="em-metric-label">{label}</span>
            <strong>{value ?? "—"}</strong>
            <small>{description}</small>
            {onClick && (
                <span className="em-metric-hint">View details →</span>
            )}
        </>
    );

    if (onClick) {
        return (
            <button
                type="button"
                className={`em-metric-card em-${tone} em-clickable`}
                onClick={onClick}
            >
                {content}
            </button>
        );
    }

    return (
        <article className={`em-metric-card em-${tone}`}>
            {content}
        </article>
    );
}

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

function StackedBar({ distribution }) {
    const items = Object.keys(CATEGORY_META).map((key) => ({
        key,
        ...CATEGORY_META[key],
        value: Number(distribution?.[key.toLowerCase()] ?? 0)
    }));

    const total = items.reduce((sum, item) => sum + item.value, 0);

    return (
        <div className="em-stacked-track">
            {total > 0 && items
                .filter((item) => item.value > 0)
                .map((item) => (
                    <div
                        key={item.key}
                        title={`${item.label}: ${item.value}`}
                        style={{
                            width: `${(item.value / total) * 100}%`,
                            background: item.color
                        }}
                    />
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
/* Panels                                                              */
/* ------------------------------------------------------------------ */

function CandidateStagePanel({ stages, onSelect }) {
    const maxValue = Math.max(
        1,
        ...stages.map(([, count]) => Number(count))
    );

    return (
        <section className="em-panel">
            <div className="em-panel-heading">
                <div>
                    <h2>Candidate Lifecycle</h2>
                </div>

                <Link to="/management/candidate-analytics">
                    Detailed report
                </Link>
            </div>

            {stages.length === 0 ? (
                <EmptyState>
                    No candidate stage records are available.
                </EmptyState>
            ) : (
                <div className="em-stage-list">
                    {stages.map(([stage, count]) => {
                        const value = Number(count);

                        return (
                            <button
                                type="button"
                                className="em-stage-row"
                                key={stage}
                                onClick={() => onSelect(stage)}
                            >
                                <span className="em-stage-name">
                                    {titleCase(stage)}
                                </span>

                                <span className="em-stage-track">
                                    <span
                                        style={{
                                            width: `${(value / maxValue) * 100}%`
                                        }}
                                    />
                                </span>

                                <strong>{number(value)}</strong>
                            </button>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

const TREND_METRICS = [
    {
        key: "applicationsReceived",
        label: "Applications",
        className: "em-bar-blue"
    },
    {
        key: "candidateStageChanges",
        label: "Stage changes",
        className: "em-bar-purple"
    },
    {
        key: "assessmentsCompleted",
        label: "Assessments",
        className: "em-bar-green"
    }
];

function ActivityTrendPanel({ days }) {
    const maxValue = Math.max(
        1,
        ...days.flatMap((day) =>
            TREND_METRICS.map((metric) => Number(day[metric.key] ?? 0))
        )
    );

    return (
        <section className="em-panel">
            <div className="em-panel-heading">
                <div>
                    <h2>Daily Activity</h2>
                </div>

                <span className="em-period-label">
                    {days.length} working days
                </span>
            </div>

            {days.length === 0 ? (
                <EmptyState>
                    No activity recorded in this reporting period.
                </EmptyState>
            ) : (
                <>
                    <div className="em-chart-legend">
                        {TREND_METRICS.map((metric) => (
                            <span key={metric.key}>
                                <i className={metric.className} />
                                {metric.label}
                            </span>
                        ))}
                    </div>

                    <div className="em-activity-table-wrap">
                        <table className="em-activity-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    {TREND_METRICS.map((metric) => (
                                        <th key={metric.key}>{metric.label}</th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {days.map((day) => (
                                    <tr key={day.date}>
                                        <td>{formatDate(day.date)}</td>

                                        {TREND_METRICS.map((metric) => {
                                            const value = Number(day[metric.key] ?? 0);

                                            return (
                                                <td key={metric.key}>
                                                    <div className="em-activity-cell">
                                                        <strong>{number(value)}</strong>
                                                        <span className="em-mini-track">
                                                            <span
                                                                className={metric.className}
                                                                style={{
                                                                    width: `${(value / maxValue) * 100}%`
                                                                }}
                                                            />
                                                        </span>
                                                    </div>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </section>
    );
}

function DepartmentPanel({ departments }) {
    return (
        <section className="em-panel">
            <div className="em-panel-heading">
                <div>
                    <h2>Employees by Department</h2>
                    <p>
                        How many active employees each department has,
                        with that department's average attendance and
                        performance.
                    </p>
                </div>
            </div>

            {departments.length === 0 ? (
                <EmptyState>
                    No department employee data is available.
                </EmptyState>
            ) : (
                <div className="em-dept-grid">
                    <DonutChart
                        data={departments.map((department) => ({
                            label: department.name,
                            value: department.headcount
                        }))}
                        centerLabel="Employees"
                    />

                    <div className="em-table-wrap">
                        <table className="em-detail-table">
                            <thead>
                                <tr>
                                    <th>Department</th>
                                    <th>Employees</th>
                                    <th>Avg attendance</th>
                                    <th>Avg performance</th>
                                </tr>
                            </thead>

                            <tbody>
                                {departments.map((department) => (
                                    <tr key={department.name}>
                                        <td>
                                            <strong>{department.name}</strong>
                                        </td>
                                        <td>{number(department.headcount)}</td>
                                        <td>{percent(department.attendance)}</td>
                                        <td>{percent(department.performance)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </section>
    );
}

function LearningPanel({ learning, onOpenCandidates }) {
    const batches = learning?.batches ?? [];
    const distribution = learning?.performanceDistribution ?? {};

    const scoredTotal = ["excellent", "good", "average", "poor"].reduce(
        (sum, key) => sum + Number(distribution[key] ?? 0),
        0
    );

    return (
        <section className="em-panel">
            <div className="em-panel-heading">
                <div>
                    <h2>Candidate Learning Intelligence</h2>
                    <p>
                        Batch-wise assessment performance from completed
                        assessment records.
                    </p>
                </div>
            </div>

            <div className="em-learning-summary">
                <div>
                    <span>Active reporting batches</span>
                    <strong>{number(learning?.totalBatches)}</strong>
                </div>
                <div>
                    <span>Completed in period</span>
                    <strong>{number(learning?.completedAssessments)}</strong>
                </div>
                <div>
                    <span>Candidates with scores</span>
                    <strong>{number(learning?.candidatesAssessed)}</strong>
                </div>
                <div>
                    <span>Average score / 10</span>
                    <strong>{score10(learning?.averageAssessmentScoreOutOf10)}</strong>
                </div>
            </div>

            <div className="em-learning-grid">
                <div>
                    <h3>Batch-wise Performance</h3>

                    {batches.length === 0 ? (
                        <EmptyState>
                            No completed batch assessments in this
                            reporting period.
                        </EmptyState>
                    ) : (
                        <div className="em-batch-list">
                            {batches.map((batch) => (
                                <button
                                    type="button"
                                    className="em-batch-row"
                                    key={batch.batchId}
                                    onClick={() => onOpenCandidates(batch)}
                                >
                                    <div className="em-batch-heading">
                                        <div>
                                            <strong>{batch.batchName}</strong>
                                            <span>
                                                {number(batch.candidatesAssessed)} scored
                                                {" · "}
                                                {number(batch.assessmentsCompleted)} assessments
                                            </span>
                                        </div>

                                        <div className="em-batch-average">
                                            {score10(batch.averageScoreOutOf10)}
                                        </div>
                                    </div>

                                    <StackedBar distribution={batch.distribution} />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <h3>Overall Distribution</h3>

                    {scoredTotal === 0 ? (
                        <EmptyState>
                            No scored candidate assessment results are
                            available.
                        </EmptyState>
                    ) : (
                        <DonutChart
                            size={130}
                            data={performanceSlices(distribution)}
                            centerValue={number(scoredTotal)}
                            centerLabel="Candidates"
                        />
                    )}

                    <button
                        type="button"
                        className="em-link-button"
                        onClick={() => onOpenCandidates(null)}
                    >
                        View all candidate performance →
                    </button>
                </div>
            </div>
        </section>
    );
}

const performanceSlices = (distribution) =>
    ["EXCELLENT", "GOOD", "AVERAGE", "POOR"].map((key) => ({
        label: CATEGORY_META[key].label,
        value: Number(distribution?.[key.toLowerCase()] ?? 0),
        color: CATEGORY_META[key].color
    }));

const shortDate = (value) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short"
    });

function ChartCard({ title, subtitle, wide, children }) {
    return (
        <div className={`em-chart-card${wide ? " em-span-2" : ""}`}>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
            {children}
        </div>
    );
}

function TrainingAnalyticsPanel({ learning, analytics, trend }) {
    const batchBars = (learning?.batches ?? []).map((batch) => ({
        label: batch.batchName,
        value: Number(batch.averageScoreOutOf10 ?? 0),
        tooltip: `${batch.batchName}: ${score10(batch.averageScoreOutOf10)}`
    }));

    // Days without any attendance record (no class) are not plotted.
    const attendanceBars = (trend?.days ?? [])
        .filter((day) => Number(day.attendanceRecords ?? 0) > 0)
        .map((day) => ({
            label: shortDate(day.date),
            value: (Number(day.presentAttendanceRecords ?? 0)
                / Number(day.attendanceRecords)) * 100,
            tooltip: `${shortDate(day.date)}: ${number(day.presentAttendanceRecords)} present of ${number(day.attendanceRecords)}`
        }));

    const enrollmentSlices = Object.entries(
        analytics?.enrollmentStageDistribution ?? {}
    ).map(([stage, count]) => ({
        label: titleCase(stage),
        value: count
    }));

    return (
        <section className="em-panel">
            <div className="em-panel-heading">
                <div>
                    <h2>Training Analytics</h2>
                    <p>
                        Candidates in training, their assessment results
                        and daily attendance for the reporting period.
                    </p>
                </div>
            </div>

            <div className="em-learning-summary">
                <div>
                    <span>Total enrollments</span>
                    <strong>{number(analytics?.totalEnrollments)}</strong>
                </div>
                <div>
                    <span>Active in training</span>
                    <strong>{number(analytics?.activeEnrollments)}</strong>
                </div>
                <div>
                    <span>Completed</span>
                    <strong>{number(analytics?.completedEnrollments)}</strong>
                </div>
                <div>
                    <span>Dropped</span>
                    <strong>{number(analytics?.droppedEnrollments)}</strong>
                </div>
            </div>

            <div className="em-chart-grid">
                <ChartCard
                    title="Candidate Performance"
                    subtitle="Donut: candidates by assessment result"
                >
                    <DonutChart
                        size={140}
                        data={performanceSlices(learning?.performanceDistribution)}
                        centerLabel="Scored"
                        emptyText="No scored assessments in this period."
                    />
                </ChartCard>

                <ChartCard
                    title="Enrollment Stages"
                    subtitle="Pie: where enrolled candidates currently are"
                >
                    <DonutChart
                        variant="pie"
                        size={140}
                        data={enrollmentSlices}
                        emptyText="No enrollment records available."
                    />
                </ChartCard>

                <ChartCard
                    title="Batch-wise Average Score"
                    subtitle="Bar: average assessment score out of 10"
                    wide
                >
                    <BarChart
                        data={batchBars}
                        max={10}
                        color="#7B57C9"
                        format={(value) => Number(value).toFixed(1)}
                        emptyText="No completed batch assessments in this period."
                    />
                </ChartCard>

                <ChartCard
                    title="Daily Candidate Attendance"
                    subtitle="Bar: % present on each working day with attendance marked"
                    wide
                >
                    <BarChart
                        data={attendanceBars}
                        max={100}
                        color="#15966A"
                        format={(value) => `${Math.round(value)}%`}
                        emptyText="No attendance marked in this period."
                    />
                </ChartCard>
            </div>
        </section>
    );
}

function CounsellorLeadsPanel({ leads }) {
    const counsellors = leads?.counsellors ?? [];

    const statusSlices = Object.entries(leads?.leadsByStatus ?? {})
        .map(([status, count]) => ({
            label: titleCase(status),
            value: count
        }));

    return (
        <section className="em-panel">
            <div className="em-panel-heading">
                <div>
                    <h2>Counsellor &amp; Leads</h2>
                    <p>
                        Lead pipeline and how each counsellor is handling
                        assigned leads and follow-ups.
                    </p>
                </div>
            </div>

            <div className="em-learning-summary">
                <div>
                    <span>Total leads</span>
                    <strong>{number(leads?.totalLeads)}</strong>
                </div>
                <div>
                    <span>New in period</span>
                    <strong>{number(leads?.newLeadsInPeriod)}</strong>
                </div>
                <div>
                    <span>Converted</span>
                    <strong>{number(leads?.convertedLeads)}</strong>
                </div>
                <div>
                    <span>Follow-up completion</span>
                    <strong>{percent(leads?.followupCompletionPercentage)}</strong>
                </div>
            </div>

            <div className="em-chart-grid">
                <ChartCard
                    title="Leads by Status"
                    subtitle="Pie: current status of all active leads"
                >
                    <DonutChart
                        variant="pie"
                        size={140}
                        data={statusSlices}
                        emptyText="No lead records available."
                    />
                </ChartCard>

                <ChartCard
                    title="Active Leads per Counsellor"
                    subtitle="Leads currently assigned"
                >
                    <HorizontalBars
                        data={counsellors.map((counsellor) => ({
                            label: counsellor.employeeName,
                            value: counsellor.activeLeads
                        }))}
                        emptyText="No active counsellors found."
                    />
                </ChartCard>

                <ChartCard
                    title="Follow-up Completion by Counsellor"
                    subtitle="Bar: completed ÷ scheduled follow-ups in the period"
                    wide
                >
                    <BarChart
                        data={counsellors
                            .filter((c) => c.followupCompletionPercentage != null)
                            .map((counsellor) => ({
                                label: counsellor.employeeName,
                                value: Number(counsellor.followupCompletionPercentage),
                                tooltip: `${counsellor.employeeName}: ${counsellor.followupsCompleted} of ${counsellor.followupsScheduled} follow-ups`
                            }))}
                        max={100}
                        color="#3978C8"
                        format={(value) => `${Math.round(value)}%`}
                        emptyText="No follow-ups were scheduled in this period."
                    />
                </ChartCard>
            </div>

            {counsellors.length > 0 && (
                <div className="em-table-wrap em-counsellor-table">
                    <table className="em-detail-table">
                        <thead>
                            <tr>
                                <th>Counsellor</th>
                                <th>Active leads</th>
                                <th>Assigned (period)</th>
                                <th>Converted</th>
                                <th>Conversion</th>
                                <th>Follow-ups done</th>
                                <th>Completion</th>
                            </tr>
                        </thead>

                        <tbody>
                            {counsellors.map((counsellor) => (
                                <tr key={counsellor.personId}>
                                    <td>
                                        <strong>{counsellor.employeeName}</strong>
                                    </td>
                                    <td>{number(counsellor.activeLeads)}</td>
                                    <td>{number(counsellor.assignedInPeriod)}</td>
                                    <td>{number(counsellor.convertedInPeriod)}</td>
                                    <td>{percent(counsellor.conversionPercentage)}</td>
                                    <td>
                                        {number(counsellor.followupsCompleted)}
                                        {" / "}
                                        {number(counsellor.followupsScheduled)}
                                    </td>
                                    <td>
                                        <strong>
                                            {percent(counsellor.followupCompletionPercentage)}
                                        </strong>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ExecutiveEmployeeAnalyticsPage() {

    const [dashboard, setDashboard] = useState(null);
    const [trend, setTrend] = useState(null);
    const [learning, setLearning] = useState(null);
    const [employees, setEmployees] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [leads, setLeads] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // { type: "...", payload?: ... }
    const [modal, setModal] = useState(null);
    const closeModal = useCallback(() => setModal(null), []);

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
                managementService.getLeadOverview()
            ]);

            if (!active) return;

            const [
                dashboardResult,
                trendResult,
                learningResult,
                employeeResult,
                analyticsResult,
                leadResult
            ] = results;

            if (dashboardResult.status === "fulfilled") {
                setDashboard(dashboardResult.value);
            }
            if (trendResult.status === "fulfilled") {
                setTrend(trendResult.value);
            }
            if (learningResult.status === "fulfilled") {
                setLearning(learningResult.value);
            }
            if (employeeResult.status === "fulfilled") {
                setEmployees(employeeResult.value);
            }
            if (analyticsResult.status === "fulfilled") {
                setAnalytics(analyticsResult.value);
            }
            if (leadResult.status === "fulfilled") {
                setLeads(leadResult.value);
            }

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

    const employeeRows = employees?.employees ?? [];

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
                    scoredCount: 0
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

    const scrollTo = (id) =>
        document.getElementById(id)?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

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
                const candidates = learning?.candidates ?? [];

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

    return (
        <div className="em-page">

            {error && <div className="em-error">{error}</div>}

          

            <section className="em-report-period">
                <div>
                    <span>Reporting period</span>
                    <strong>
                        {formatDate(dashboard?.fromDate)}
                        {" — "}
                        {formatDate(dashboard?.toDate)}
                    </strong>
                </div>

                <span>
                    Latest {dashboard?.workingDays ?? 15} completed
                    company working days
                </span>
            </section>

            {/* ================= ORGANIZATION OVERVIEW ================= */}
            <section className="em-section" id="em-overview">
                <div className="em-section-heading">
                    <div>
                        <h2>Organization Overview</h2>
                        <p>
                            Factual counts from current ERP records and
                            the selected reporting period. Click a card
                            for the full list.
                        </p>
                    </div>
                </div>

                <div className="em-group-label">Employees</div>

                <div className="em-metric-grid em-compact">
                    <MetricCard
                        label="Total Employees"
                        value={dash(number(employees?.totalEmployees
                            ?? dashboard?.totalActiveEmployees))}
                        description="Employees with ACTIVE status"
                        tone="blue"
                        onClick={() => setModal({ type: "employees" })}
                    />

                    <MetricCard
                        label="Total Performance"
                        value={dash(percent(employees?.averagePerformancePercentage))}
                        description={`${number(employees?.scoredEmployees)} of ${number(employees?.totalEmployees)} employees scored`}
                        tone="green"
                        onClick={() => setModal({ type: "employeePerformance" })}
                    />

                    <MetricCard
                        label="Total Attendance"
                        value={dash(percent(employees?.attendanceCompliancePercentage))}
                        description="Present vs eligible working days"
                        tone="orange"
                        onClick={() => setModal({ type: "employeeAttendance" })}
                    />
                </div>

                <div className="em-group-label">Candidates</div>

                <div className="em-metric-grid em-compact">
                    <MetricCard
                        label="Total Candidates"
                        value={dash(number(dashboard?.totalCandidates))}
                        description="Application records in ERP"
                        tone="purple"
                        onClick={() => setModal({ type: "candidates" })}
                    />

                    <MetricCard
                        label="Avg Assessment Score"
                        value={dash(score10(learning?.averageAssessmentScoreOutOf10))}
                        description={`${number(learning?.completedAssessments)} completed · ${number(dashboard?.totalAssessments)} total assessments`}
                        tone="green"
                        onClick={() =>
                            setModal({ type: "candidatePerformance", payload: null })}
                    />

                    <MetricCard
                        label="Candidate Attendance"
                        value={dash(percent(dashboard?.attendanceCompliancePercentage))}
                        description={`${number(dashboard?.presentAttendanceRecords)} present of ${number(dashboard?.totalAttendanceRecords)} recorded`}
                        tone="orange"
                    />
                </div>
            </section>

            {/* ================= CANDIDATE LIFECYCLE ================= */}
            <section className="em-main-grid" id="em-candidates">
                <CandidateStagePanel
                    stages={stages}
                    onSelect={(stage) =>
                        setModal({ type: "stage", payload: stage })}
                />

                <ActivityTrendPanel days={trend?.days ?? []} />
            </section>

            {/* ================= WORKFORCE ================= */}
            <div id="em-workforce">
                <DepartmentPanel departments={departments} />
            </div>

            {/* ================= TRAINING / LEARNING ================= */}
            <div id="em-learning" className="em-stack">
                <TrainingAnalyticsPanel
                    learning={learning}
                    analytics={analytics}
                    trend={trend}
                />

                <LearningPanel
                    learning={learning}
                    onOpenCandidates={(batch) =>
                        setModal({ type: "candidatePerformance", payload: batch })}
                />
            </div>

            {/* ================= COUNSELLOR & LEADS ================= */}
            <div id="em-leads">
                <CounsellorLeadsPanel leads={leads} />
            </div>

            {/* ================= SALES ================= */}
            <div id="em-sales">
                <ExecutiveSalesPerformance />
            </div>

            <footer className="em-dashboard-footer">
                Executive reports are derived from actual ERP business records.
                Employee performance is scored by role (see the
                "Based on" column). Candidate attendance counts company
                working days only.
            </footer>

            {renderModal()}
        </div>
    );
}