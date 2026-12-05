import React, {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import { Link } from "react-router-dom";

import managementService from "../services/managementService";
import {
    DonutChart,
    BarChart,
    HorizontalBars,
    PERFORMANCE_LEVELS
} from "../components/ExecutiveCharts";
import {
    getErrorMessage,
    formatDate,
    getInitials,
    titleCase
} from "../utils/managementFormatters";

import "../styles/executiveEmployee.css";
import "../styles/executiveCandidateAnalytics.css";

// Added by Shweta - 2026-11-20
// Rebuilt by Shweta - 2026-11-25 : tabbed performance page

const PAGE_SIZE = 10;

const number = (value) =>
    Number(value ?? 0).toLocaleString("en-IN");

const percent = (value) =>
    value == null ? "—" : `${Number(value).toFixed(1)}%`;

const score = (value) =>
    value == null ? "—" : `${Number(value).toFixed(1)} / 10`;

const shortDate = (value) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short"
    });

const TABS = [
    { id: "overview", label: "Overview" },
    { id: "lifecycle", label: "Lifecycle" },
    { id: "performance", label: "Performance" },
    { id: "candidates", label: "Candidates" }
];

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function KpiCard({ label, value, helper, tone = "blue" }) {
    return (
        <article className={`hrca-kpi hrca-kpi-${tone}`}>
            <span>{label}</span>
            <strong>{value ?? "—"}</strong>
            {helper && <small>{helper}</small>}
        </article>
    );
}

function Panel({ title, subtitle, aside, children }) {
    return (
        <section className="hrca-panel">
            <div className="hrca-panel-heading">
                <div>
                    <h2>{title}</h2>
                    {subtitle && <p>{subtitle}</p>}
                </div>
                {aside && <span>{aside}</span>}
            </div>

            {children}
        </section>
    );
}

function LevelChip({ level }) {
    const meta = PERFORMANCE_LEVELS[level] || PERFORMANCE_LEVELS.UNSCORED;

    return (
        <span
            className="hrca-chip"
            style={{ color: meta.color, background: `${meta.color}1A` }}
        >
            {meta.label}
        </span>
    );
}

function Empty({ children }) {
    return <div className="hrca-empty">{children}</div>;
}

function LoadMore({ shown, total, loading, onClick }) {
    return (
        <div className="hrca-load-more">
            <span>
                Showing {number(shown)} of {number(total)}
            </span>

            {shown < total && (
                <button
                    type="button"
                    onClick={onClick}
                    disabled={loading}
                >
                    {loading ? "Loading…" : "Load more"}
                </button>
            )}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

function OverviewTab({ activity }) {
    const bars = activity.map((day) => ({
        label: shortDate(day.date),
        value: Number(day.applicationsReceived ?? 0),
        tooltip: `${shortDate(day.date)}: ${day.applicationsReceived} applications`
    }));

    return (
        <div className="hrca-grid-2">
            <Panel
                title="Applications per Day"
                subtitle="New candidate applications received"
            >
                <BarChart
                    data={bars}
                    height={140}
                    color="#4169df"
                    emptyText="No applications in this period."
                />
            </Panel>

            <Panel
                title="Daily Activity"
                subtitle="Scroll for earlier days"
                aside={`${activity.length} days`}
            >
                {activity.length === 0 ? (
                    <Empty>No activity in this period.</Empty>
                ) : (
                    <div className="hrca-scroll">
                        <table className="hrca-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Applications</th>
                                    <th>Stage changes</th>
                                    <th>Assessments</th>
                                </tr>
                            </thead>

                            <tbody>
                                {[...activity].reverse().map((day) => (
                                    <tr key={day.date}>
                                        <td>
                                            <strong>{formatDate(day.date)}</strong>
                                        </td>
                                        <td>{number(day.applicationsReceived)}</td>
                                        <td>
                                            {number(
                                                Number(day.applicationStageChanges ?? 0)
                                                + Number(day.batchStageChanges ?? 0)
                                            )}
                                        </td>
                                        <td>{number(day.assessmentsCompleted)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Panel>
        </div>
    );
}

function LifecycleTab({ data, onOpenStage }) {
    const applicationStages = Object.entries(
        data?.applicationStageDistribution ?? {}
    ).sort((a, b) => Number(b[1]) - Number(a[1]));

    const enrollmentSlices = Object.entries(
        data?.enrollmentStageDistribution ?? {}
    ).map(([stage, count]) => ({
        label: titleCase(stage),
        value: count
    }));

    return (
        <div className="hrca-grid-2">
            <Panel
                title="Application Stages"
                subtitle="Select a stage to see its candidates"
                aside={`${applicationStages.length} stages`}
            >
                {applicationStages.length === 0 ? (
                    <Empty>No stage data available.</Empty>
                ) : (
                    <div className="hrca-stage-list">
                        {applicationStages.map(([stage, count]) => (
                            <button
                                type="button"
                                key={stage}
                                onClick={() => onOpenStage(stage)}
                            >
                                <span>{titleCase(stage)}</span>
                                <strong>{number(count)}</strong>
                                <i>View →</i>
                            </button>
                        ))}
                    </div>
                )}
            </Panel>

            <Panel
                title="Enrollment Stages"
                subtitle="Where enrolled candidates currently are"
            >
                <DonutChart
                    data={enrollmentSlices}
                    size={150}
                    centerLabel="Enrolled"
                    emptyText="No enrollment records available."
                />
            </Panel>
        </div>
    );
}

function PerformanceTab({ data, learning }) {
    const distribution = learning?.performanceDistribution ?? {};

    const slices = ["EXCELLENT", "GOOD", "AVERAGE", "POOR"].map((key) => ({
        label: PERFORMANCE_LEVELS[key].label,
        value: Number(distribution[key.toLowerCase()] ?? 0),
        color: PERFORMANCE_LEVELS[key].color
    }));

    const batchBars = (learning?.batches ?? []).map((batch) => ({
        label: batch.batchName,
        value: Number(batch.averageScoreOutOf10 ?? 0),
        tooltip: `${batch.batchName}: ${score(batch.averageScoreOutOf10)}`
    }));

    const ranked = useMemo(
        () => [...(learning?.candidates ?? [])].sort(
            (a, b) =>
                Number(b.averageScoreOutOf10 ?? -1)
                - Number(a.averageScoreOutOf10 ?? -1)
        ),
        [learning]
    );

    const [visible, setVisible] = useState(PAGE_SIZE);

    return (
        <>
            <div className="hrca-mini-row">
                <div>
                    <span>Assessments completed (period)</span>
                    <strong>{number(data?.assessmentsCompletedInPeriod)}</strong>
                </div>
                <div>
                    <span>Assessment completion</span>
                    <strong>{percent(data?.assessmentCompletionPercentage)}</strong>
                </div>
                <div>
                    <span>Average score</span>
                    <strong>{score(learning?.averageAssessmentScoreOutOf10)}</strong>
                </div>
                <div>
                    <span>Attendance compliance</span>
                    <strong>{percent(data?.attendanceCompliancePercentage)}</strong>
                </div>
            </div>

            <div className="hrca-grid-2">
                <Panel
                    title="Performance Levels"
                    subtitle="Candidates by assessment result"
                >
                    <DonutChart
                        data={slices}
                        size={150}
                        centerLabel="Scored"
                        emptyText="No scored assessments in this period."
                    />
                </Panel>

                <Panel
                    title="Batch-wise Average Score"
                    subtitle="Average assessment score out of 10"
                >
                    <BarChart
                        data={batchBars}
                        max={10}
                        height={130}
                        color="#7B57C9"
                        format={(value) => Number(value).toFixed(1)}
                        emptyText="No completed batch assessments."
                    />
                </Panel>
            </div>

            <Panel
                title="Candidate Performance"
                subtitle="Highest average score first"
                aside={`${ranked.length} candidates`}
            >
                {ranked.length === 0 ? (
                    <Empty>No candidate assessment data available.</Empty>
                ) : (
                    <>
                        <div className="hrca-scroll hrca-scroll-tall">
                            <table className="hrca-table">
                                <thead>
                                    <tr>
                                        <th>Candidate</th>
                                        <th>Batch</th>
                                        <th>Assessments</th>
                                        <th>Average</th>
                                        <th>Level</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {ranked.slice(0, visible).map((row) => (
                                        <tr key={`${row.batchId}-${row.personId}`}>
                                            <td>
                                                <strong>{row.candidateName}</strong>
                                            </td>
                                            <td>{row.batchName}</td>
                                            <td>{number(row.assessmentsCompleted)}</td>
                                            <td>
                                                <strong>
                                                    {score(row.averageScoreOutOf10)}
                                                </strong>
                                            </td>
                                            <td>
                                                <LevelChip level={row.performanceCategory} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <LoadMore
                            shown={Math.min(visible, ranked.length)}
                            total={ranked.length}
                            onClick={() => setVisible((value) => value + PAGE_SIZE)}
                        />
                    </>
                )}
            </Panel>
        </>
    );
}

function CandidatesTab({
    stages,
    stage,
    onStageChange,
    list,
    scoreByPerson,
    onLoadMore
}) {
    return (
        <Panel
            title="Candidate Register"
            subtitle="Latest applications first"
            aside={stage ? titleCase(stage) : "All stages"}
        >
            <div className="hrca-filter">
                <label htmlFor="hrca-stage">Stage</label>

                <select
                    id="hrca-stage"
                    value={stage}
                    onChange={(event) => onStageChange(event.target.value)}
                >
                    <option value="">All stages</option>
                    {stages.map(([name, count]) => (
                        <option key={name} value={name}>
                            {titleCase(name)} ({number(count)})
                        </option>
                    ))}
                </select>
            </div>

            {list.error && (
                <div className="hr-alert hr-alert-error" role="alert">
                    {list.error}
                </div>
            )}

            {list.items.length === 0 && !list.loading ? (
                <Empty>No candidates found for this stage.</Empty>
            ) : (
                <ul className="hrca-candidates">
                    {list.items.map((candidate) => {
                        const result = scoreByPerson.get(candidate.personId);

                        return (
                            <li key={candidate.personId}>
                                <div className="hrca-avatar">
                                    {getInitials(candidate.candidateName)}
                                </div>

                                <div className="hrca-candidate-main">
                                    <strong>{candidate.candidateName}</strong>
                                    <small>
                                        Applied {formatDate(candidate.appliedDate)}
                                        {candidate.counsellorName
                                            ? ` · Counsellor ${candidate.counsellorName}`
                                            : ""}
                                    </small>
                                </div>

                                <div className="hrca-candidate-stage">
                                    <span className="hrca-stage-pill">
                                        {titleCase(candidate.applicationStage)}
                                    </span>
                                    <small>
                                        {candidate.batchName
                                            ? `${candidate.batchName} · ${titleCase(candidate.enrollmentStage)}`
                                            : "Not enrolled in a batch"}
                                    </small>
                                </div>

                                <div className="hrca-candidate-score">
                                    {result ? (
                                        <>
                                            <strong>{score(result.averageScoreOutOf10)}</strong>
                                            <LevelChip level={result.performanceCategory} />
                                        </>
                                    ) : (
                                        <small>No recent assessment</small>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            <LoadMore
                shown={list.items.length}
                total={list.total}
                loading={list.loading}
                onClick={onLoadMore}
            />
        </Panel>
    );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ExecutiveCandidateAnalyticsPage() {

    const [data, setData] = useState(null);
    const [learning, setLearning] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [tab, setTab] = useState("overview");
    const [stage, setStage] = useState("");

    const [list, setList] = useState({
        items: [],
        page: 0,
        total: 0,
        loading: false,
        error: ""
    });

    useEffect(() => {
        let active = true;

        const load = async () => {
            setLoading(true);
            setError("");

            const results = await Promise.allSettled([
                managementService.getCurrent15WorkingDayCandidateAnalytics(),
                managementService.getCandidateLearningDashboard()
            ]);

            if (!active) return;

            if (results[0].status === "fulfilled") setData(results[0].value);
            if (results[1].status === "fulfilled") setLearning(results[1].value);

            const failed = results.filter((r) => r.status === "rejected");

            if (failed.length) {
                setError(
                    failed
                        .map((r) =>
                            getErrorMessage(
                                r.reason,
                                "Unable to load candidate analytics."
                            )
                        )
                        .join(" | ")
                );
            }

            setLoading(false);
        };

        load();

        return () => {
            active = false;
        };
    }, []);

    // Latest 10 first; "Load more" appends the next 10.
    const fetchCandidates = useCallback(async (stageName, page, replace) => {
        setList((current) => ({
            ...current,
            items: replace ? [] : current.items,
            loading: true,
            error: ""
        }));

        try {
            const response = await managementService.getCandidateList({
                stage: stageName,
                page,
                size: PAGE_SIZE
            });

            setList((current) => ({
                items: replace
                    ? response.candidates
                    : [...current.items, ...response.candidates],
                page: response.page,
                total: response.totalCandidates,
                loading: false,
                error: ""
            }));
        } catch (err) {
            setList((current) => ({
                ...current,
                loading: false,
                error: getErrorMessage(err, "Unable to load candidates.")
            }));
        }
    }, []);

    // Loaded only when the Candidates tab is opened (or the stage changes).
    useEffect(() => {
        if (tab === "candidates") {
            fetchCandidates(stage, 0, true);
        }
    }, [tab, stage, fetchCandidates]);

    const openStage = (stageName) => {
        setStage(stageName);
        setTab("candidates");
    };

    const activity = useMemo(
        () => data?.dailyActivity ?? [],
        [data]
    );

    const stages = useMemo(
        () => Object.entries(data?.applicationStageDistribution ?? {})
            .sort((a, b) => Number(b[1]) - Number(a[1])),
        [data]
    );

    // Latest assessment result per candidate (from the learning report).
    const scoreByPerson = useMemo(() => {
        const map = new Map();

        for (const row of learning?.candidates ?? []) {
            const existing = map.get(row.personId);

            if (!existing
                || Number(row.assessmentsCompleted)
                > Number(existing.assessmentsCompleted)) {
                map.set(row.personId, row);
            }
        }

        return map;
    }, [learning]);

    const dash = (value) => (loading ? "—" : value);

    return (
        <div className="hr-page hr-candidate-analytics">


            {error && (
                <div className="hr-alert hr-alert-error" role="alert">
                    {error}
                </div>
            )}

            <div className="hrca-period">
                <span>Reporting period</span>
                <strong>
                    {formatDate(data?.fromDate)}
                    {" — "}
                    {formatDate(data?.toDate)}
                </strong>
                <small>
                    Latest {data?.workingDays ?? 15} completed company
                    working days
                </small>
            </div>

            <section className="hrca-kpis">
                <KpiCard
                    label="Total candidates"
                    value={dash(number(data?.totalCandidates))}
                    helper="Application records"
                />
                <KpiCard
                    label="In training"
                    value={dash(number(data?.activeEnrollments))}
                    helper={`${number(data?.totalEnrollments)} enrollments`}
                    tone="purple"
                />
                <KpiCard
                    label="Course completed"
                    value={dash(number(data?.completedEnrollments))}
                    tone="green"
                />
                <KpiCard
                    label="Dropped"
                    value={dash(number(data?.droppedEnrollments))}
                    tone="orange"
                />
                <KpiCard
                    label="Average score"
                    value={dash(score(learning?.averageAssessmentScoreOutOf10))}
                    helper={`${number(learning?.candidatesAssessed)} candidates scored`}
                    tone="green"
                />
            </section>

            <nav className="hrca-tabs" aria-label="Candidate analytics sections">
                {TABS.map((item) => (
                    <button
                        type="button"
                        key={item.id}
                        className={tab === item.id ? "is-active" : ""}
                        onClick={() => setTab(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </nav>

            {tab === "overview" && <OverviewTab activity={activity} />}

            {tab === "lifecycle" && (
                <LifecycleTab data={data} onOpenStage={openStage} />
            )}

            {tab === "performance" && (
                <PerformanceTab data={data} learning={learning} />
            )}

            {tab === "candidates" && (
                <CandidatesTab
                    stages={stages}
                    stage={stage}
                    onStageChange={setStage}
                    list={list}
                    scoreByPerson={scoreByPerson}
                    onLoadMore={() => fetchCandidates(stage, list.page + 1, false)}
                />
            )}

            <div className="hrca-footer-links">
                <Link to="/management">Back to Executive Dashboard</Link>
            </div>

            <p className="hrca-disclaimer">
                Stage counts are point-in-time. Scores come from completed
                assessments in the reporting period, and attendance counts
                company working days only.
            </p>

        </div>
    );
}