import { useCallback, useEffect, useMemo, useState } from "react";
import StudentLayout from "../layouts/StudentLayout";
import studentService from "../services/studentService";
import { formatUtcDateTime } from "../../shared/utils/formatDate";
import "../../external-trainer/style/trainer-assessments.css";
import "../styles/studentAssessmentResults.css";

// Added by Srishti Nigam - 25 Nov 2026 - Student sees only the level (no numbers):
// Poor = red, Beginner = orange, Intermediate = blue, Advanced = green.
const LEVELS = {
    POOR: {
        label: "Poor",
        className: "student-level-poor",
        message: "You are just getting started with this. Revise the basics and keep practising - you will improve.",
    },
    BEGINNER: {
        label: "Beginner",
        className: "student-level-beginner",
        message: "Good start! You know the basics. Keep practising to reach the next level.",
    },
    INTERMEDIATE: {
        label: "Intermediate",
        className: "student-level-intermediate",
        message: "Nice work! You have a solid understanding. A little more practice will take you to Advanced.",
    },
    ADVANCED: {
        label: "Advanced",
        className: "student-level-advanced",
        message: "Excellent! You have a strong command of this. Keep up the great work.",
    },
};

const levelKeyFromText = (value) => {
    const normalized = String(value || "").trim().toUpperCase();
    if (normalized === "FAIL" || normalized === "POOR") return "POOR";
    if (normalized === "BEGINNER") return "BEGINNER";
    if (normalized === "INTERMEDIATE") return "INTERMEDIATE";
    if (normalized === "ADVANCED") return "ADVANCED";
    return null;
};

// Same thresholds the backend uses (< 3 Poor, < 6 Beginner, < 8 Intermediate, else Advanced).
const levelKeyFromAverage = (value) => {
    if (value == null || !Number.isFinite(Number(value))) return null;
    const number = Number(value);
    if (number < 3) return "POOR";
    if (number < 6) return "BEGINNER";
    if (number < 8) return "INTERMEDIATE";
    return "ADVANCED";
};

const LevelBadge = ({ levelKey }) => (
    levelKey && LEVELS[levelKey]
        ? <span className={`student-level-badge ${LEVELS[levelKey].className}`}>{LEVELS[levelKey].label}</span>
        : <span className="student-level-badge student-level-none">Not available</span>
);

const evaluatorLabel = (type) => {
    const normalized = String(type || "").toUpperCase();
    if (normalized === "EXTERNAL_TRAINER") return "External Trainer";
    if (normalized === "CLASS_TRAINER") return "Trainer";
    return normalized.replaceAll("_", " ") || "Evaluator";
};

export default function StudentAssessmentResultsPage() {
    const [student, setStudent] = useState(null);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [expandedWeeks, setExpandedWeeks] = useState({});

    const loadResults = useCallback(async (showLoader = false) => {
        if (showLoader) setRefreshing(true);
        setError("");

        try {
            const [dashboardResponse, resultsResponse] = await Promise.all([
                studentService.getDashboard(),
                studentService.getMyAssessmentResults()
            ]);

            setStudent(dashboardResponse?.data || {});
            setResults(Array.isArray(resultsResponse?.data) ? resultsResponse.data : []);
        } catch (err) {
            console.error("Student assessment results loading error:", err);
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to load assessment results. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadResults();
        const intervalId = window.setInterval(() => loadResults(), 15000);
        const handleFocus = () => loadResults();
        window.addEventListener("focus", handleFocus);

        return () => {
            window.clearInterval(intervalId);
            window.removeEventListener("focus", handleFocus);
        };
    }, [loadResults]);

    // Added by Srishti Nigam - 24 Nov 2026 - Student must see only the External Trainer's results.
    const externalResults = useMemo(
        () => results.filter((result) =>
            String(result?.evaluatorType || "").toUpperCase() === "EXTERNAL_TRAINER"
        ),
        [results]
    );

    const groupedResults = useMemo(() => {
        const groups = new Map();

        externalResults
            .filter((result) => String(result?.status || "").toUpperCase() === "COMPLETED")
            .forEach((result) => {
                const key = `${result.batchId ?? "no-batch"}-${result.assessmentWeek}`;
                if (!groups.has(key)) {
                    groups.set(key, {
                        key,
                        batchId: result.batchId,
                        assessmentWeek: result.assessmentWeek,
                        assessments: []
                    });
                }
                groups.get(key).assessments.push(result);
            });

        return Array.from(groups.values()).sort((a, b) => {
            const batchOrder = Number(a.batchId || 0) - Number(b.batchId || 0);
            return batchOrder || Number(a.assessmentWeek || 0) - Number(b.assessmentWeek || 0);
        });
    }, [externalResults]);

    const performanceMatrix = useMemo(() => {
        const completed = externalResults.filter((item) =>
            String(item?.status || "").toUpperCase() === "COMPLETED" &&
            Number.isFinite(Number(item?.assessmentAverage))
        );
        const byBatch = new Map();
        completed.forEach((item) => {
            const batchKey = String(item.batchId ?? "unknown");
            if (!byBatch.has(batchKey)) byBatch.set(batchKey, new Map());
            const weeks = byBatch.get(batchKey);
            const weekKey = Number(item.assessmentWeek);
            if (!weeks.has(weekKey)) weeks.set(weekKey, []);
            weeks.get(weekKey).push(Number(item.assessmentAverage));
        });
        return Array.from(byBatch.entries()).map(([batchId, weeks]) => {
            const weekNumbers = Array.from(weeks.keys()).sort((a, b) => a - b);
            const assessmentAverages = Array.from(weeks.values()).flat();
            const overall = assessmentAverages.length
                ? assessmentAverages.reduce((sum, value) => sum + value, 0) / assessmentAverages.length
                : null;
            return {
                batchId,
                weekNumbers,
                weeks: Object.fromEntries(weekNumbers.map((week) => {
                    const values = weeks.get(week);
                    return [week, values.reduce((sum, value) => sum + value, 0) / values.length];
                })),
                overall
            };
        });
    }, [externalResults]);

    const toggleWeek = (key) => {
        setExpandedWeeks((current) => ({ ...current, [key]: !current[key] }));
    };

    if (loading) {
        return <div className="student-assessment-results-loading">Loading assessment results...</div>;
    }

    return (
        <StudentLayout student={student || { dashboardType: "TRAINING" }}>
            <main className="student-assessment-results-page">
                <header className="student-assessment-results-header">
                    <div>
                        <h1>Assessment Results</h1>
                        <p>View the results submitted by your External Trainer.</p>
                    </div>
                    <button
                        type="button"
                        className="student-assessment-refresh-btn"
                        onClick={() => loadResults(true)}
                        disabled={refreshing}
                    >
                        {refreshing ? "Refreshing..." : "Refresh results"}
                    </button>
                </header>

                {error && <div className="student-assessment-results-error" role="alert">{error}</div>}

                {!error && groupedResults.length === 0 && (
                    <section className="student-assessment-empty-state">
                        <h2>No assessment results yet</h2>
                        <p>Your results will appear here as soon as your External Trainer submits an assessment.</p>
                    </section>
                )}

                {performanceMatrix.length > 0 && (
                    <section className="student-performance-matrix">
                        <div className="student-performance-matrix-heading">
                            <div>
                                <h2>Performance Matrix</h2>
                                <p>Only completed assessments are included. Weeks appear when an assessment result is submitted.</p>
                            </div>
                        </div>
                        {performanceMatrix.map((matrix) => (
                            <div className="student-performance-matrix-table-wrap" key={matrix.batchId}>
                                <h3>Batch {matrix.batchId}</h3>
                                <table className="student-performance-matrix-table">
                                    <thead><tr>
                                        <th>Assessment</th>
                                        {matrix.weekNumbers.map((week) => <th key={week}>Week {week}</th>)}
                                        <th>Overall</th>
                                    </tr></thead>
                                    <tbody><tr>
                                        <th>Your level</th>
                                        {matrix.weekNumbers.map((week) => (
                                            <td key={week}>
                                                <LevelBadge levelKey={levelKeyFromAverage(matrix.weeks[week])} />
                                            </td>
                                        ))}
                                        <td>
                                            <LevelBadge levelKey={levelKeyFromAverage(matrix.overall)} />
                                        </td>
                                    </tr></tbody>
                                </table>
                            </div>
                        ))}
                    </section>
                )}

                <div className="student-assessment-week-list">
                    {groupedResults.map((group) => {
                        const expanded = Boolean(expandedWeeks[group.key]);
                        return (
                            <section className={`student-assessment-week-section${expanded ? " is-expanded" : ""}`} key={group.key}>
                                <button
                                    type="button"
                                    className="student-assessment-week-toggle"
                                    aria-expanded={expanded}
                                    aria-controls={`assessment-results-${group.key}`}
                                    onClick={() => toggleWeek(group.key)}
                                >
                                    <span className="student-assessment-week-toggle-title">
                                        <strong>Week {group.assessmentWeek} Assessment</strong>
                                        <small>
                                            Submitted by External Trainer
                                        </small>
                                    </span>
                                    <span className="student-assessment-week-toggle-icon" aria-hidden="true">
                                        {expanded ? "−" : "+"}
                                    </span>
                                </button>

                                {expanded && (
                                    <div className="student-assessment-week-content" id={`assessment-results-${group.key}`}>
                                        {group.assessments.map((assessment) => (
                                            <section className="student-assessment-trainer-result" key={assessment.studentAssessmentId}>
                                                <div className="student-assessment-result-panel-header">
                                                    <div>
                                                        <span className="assessment-panel-eyebrow">Assessment Result</span>
                                                        <h3>{evaluatorLabel(assessment.evaluatorType)}</h3>
                                                        <p>Week {assessment.assessmentWeek} Assessment</p>
                                                        {(() => {
                                                            const levelKey = levelKeyFromAverage(assessment.assessmentAverage)
                                                                || levelKeyFromText(assessment.assessmentPerformanceLevel);
                                                            return (
                                                                <div className="student-assessment-overall-level">
                                                                    <span>Your level:</span>
                                                                    <LevelBadge levelKey={levelKey} />
                                                                    {levelKey && <p className={`student-level-message ${LEVELS[levelKey].className}-text`}>{LEVELS[levelKey].message}</p>}
                                                                </div>
                                                            );
                                                        })()}
                                                    </div>
                                                    <div className="student-assessment-result-submitted">
                                                        <span className="trainer-assessment-completed">Completed</span>
                                                        <small>Submitted {formatUtcDateTime(assessment.completedAt)}</small>
                                                    </div>
                                                </div>

                                                <div className="student-assessment-topic-table-wrapper">
                                                    <div className="student-assessment-topic-table">
                                                        <div className="student-assessment-topic-row student-assessment-topic-header">
                                                            <span>Topic</span>
                                                            <span>Level</span>
                                                            <span>Comment</span>
                                                        </div>

                                                        {(assessment.topics || []).map((topic) => (
                                                            <div
                                                                className="student-assessment-topic-row"
                                                                key={topic.studentAssessmentTopicResultId || topic.curriculumTopicId}
                                                            >
                                                                <div className="student-assessment-topic-name">
                                                                    <strong>{topic.topicName || "Curriculum topic"}</strong>
                                                                    <small>Week {topic.weekNumber ?? assessment.assessmentWeek}</small>
                                                                </div>

                                                                <div className="student-assessment-topic-level">
                                                                    {(() => {
                                                                        const topicLevel = levelKeyFromText(topic.performanceLevel);
                                                                        return (
                                                                            <>
                                                                                <LevelBadge levelKey={topicLevel} />
                                                                                {topicLevel && <small className={`student-level-message ${LEVELS[topicLevel].className}-text`}>{LEVELS[topicLevel].message}</small>}
                                                                            </>
                                                                        );
                                                                    })()}
                                                                </div>

                                                                <label className="student-assessment-comment student-assessment-comment-field">
                                                                    <span>Comment</span>
                                                                    <textarea value={topic.comment || ""} rows={3} disabled readOnly />
                                                                </label>
                                                            </div>
                                                        ))}

                                                        {(!assessment.topics || assessment.topics.length === 0) && (
                                                            <div className="student-assessment-no-topics">No topic-level details were provided.</div>
                                                        )}
                                                    </div>
                                                </div>
                                            </section>
                                        ))}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            </main>
        </StudentLayout>
    );
}
