
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import studentService from "../../student/services/studentService";
import { formatUtcDateTime } from "../../shared/utils/formatDate";

const getInterviewRound = (value) =>
    String(value || "Interview")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());

const CandidateInterviewDashboardCard = () => {
    const navigate = useNavigate();

    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadInterviews = useCallback(async () => {
        try {
            setError("");

            const response = await studentService.getInterviews();

            setInterviews(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (err) {
            console.error("Student dashboard interviews loading failed:", err);
            setError("Unable to load interview updates.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadInterviews();

        const handleFocus = () => loadInterviews();

        window.addEventListener("focus", handleFocus);

        const refreshInterval = window.setInterval(
            loadInterviews,
            60000
        );

        return () => {
            window.removeEventListener("focus", handleFocus);
            window.clearInterval(refreshInterval);
        };
    }, [loadInterviews]);

    const upcomingInterviews = interviews
        .filter((item) =>
            item.status === "SCHEDULED" &&
            item.scheduledStart
        )
        .sort(
            (a, b) =>
                new Date(`${a.scheduledStart}Z`) -
                new Date(`${b.scheduledStart}Z`)
        );

    const pendingResults = interviews
        .filter((item) =>
            item.status === "COMPLETED" &&
            String(item.result || "").toUpperCase() === "PENDING"
        )
        .sort(
            (a, b) =>
                new Date(`${b.scheduledEnd || b.scheduledStart}Z`) -
                new Date(`${a.scheduledEnd || a.scheduledStart}Z`)
        );

    const visibleInterviews = [
        ...upcomingInterviews.map((item) => ({
            ...item,
            dashboardType: "UPCOMING"
        })),
        ...pendingResults.map((item) => ({
            ...item,
            dashboardType: "PENDING"
        }))
    ];

    if (loading) {
        return null;
    }

    if (error && visibleInterviews.length === 0) {
        return (
            <>
                <style>{`
                    .student-interview-error {
                        margin-bottom: 20px;
                        padding: 12px 16px;
                        border: 1px solid #fecaca;
                        border-radius: 8px;
                        background: #fff7f7;
                        color: #991b1b;
                        font-size: 13px;
                    }

                    .student-interview-error button {
                        margin-left: 12px;
                        border: none;
                        background: transparent;
                        color: #2457a7;
                        font-weight: 700;
                        cursor: pointer;
                    }
                `}</style>

                <div className="student-interview-error">
                    {error}
                    <button type="button" onClick={loadInterviews}>
                        Retry
                    </button>
                </div>
            </>
        );
    }

    if (visibleInterviews.length === 0) {
        return null;
    }

    const openDetails = (interview) => {
        navigate("/student/interviews", {
            state: {
                openInterviewId: interview.interviewId
            }
        });
    };

    return (
        <>
            <style>{`
                /* Added by Shweta - 2026-11-06 */

                .student-interview-summary {
                    width: 100%;
                    margin-bottom: 24px;
                    padding: 22px 24px;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    box-shadow: 0 3px 12px rgba(15, 23, 42, 0.045);
                    box-sizing: border-box;
                }

                .student-interview-summary * {
                    box-sizing: border-box;
                }

                .student-interview-summary-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 16px;
                    margin-bottom: 18px;
                }

                .student-interview-eyebrow {
                    display: block;
                    margin-bottom: 5px;
                    color: #64748b;
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: 1px;
                }

                .student-interview-summary-header h3 {
                    margin: 0;
                    color: #172b4d;
                    font-size: 19px;
                    font-weight: 700;
                }

                .student-interview-summary-header p {
                    margin: 5px 0 0;
                    color: #64748b;
                    font-size: 13px;
                }

                .student-interview-history-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 12px;
                    border: 1px solid #dbe5f0;
                    border-radius: 7px;
                    background: #ffffff;
                    color: #2457a7;
                    font-size: 12px;
                    font-weight: 600;
                    white-space: nowrap;
                    cursor: pointer;
                }

                .student-interview-history-link:hover {
                    background: #f1f6fd;
                    border-color: #9db9df;
                }

                .student-interview-list {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                .student-interview-item {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    min-width: 0;
                    padding: 15px 16px;
                    border: 1px solid #e3eaf2;
                    border-left: 3px solid #2563a8;
                    border-radius: 9px;
                    background: #fbfdff;
                }

                .student-interview-item.is-pending {
                    border-left-color: #d69b28;
                    background: #fffdf8;
                }

                .student-interview-item-icon {
                    display: flex;
                    flex-shrink: 0;
                    align-items: center;
                    justify-content: center;
                    width: 40px;
                    height: 40px;
                    border-radius: 9px;
                    background: #eaf2fc;
                    color: #2457a7;
                    font-size: 18px;
                }

                .student-interview-item.is-pending .student-interview-item-icon {
                    background: #fff2d7;
                    color: #a66c08;
                }

                .student-interview-item-info {
                    flex: 1;
                    min-width: 0;
                }

                .student-interview-title-row {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 9px;
                }

                .student-interview-title-row strong {
                    color: #172b4d;
                    font-size: 14px;
                    font-weight: 700;
                }

                .student-interview-status {
                    display: inline-flex;
                    align-items: center;
                    padding: 4px 9px;
                    border-radius: 20px;
                    font-size: 10px;
                    font-weight: 700;
                }

                .student-interview-status.scheduled {
                    background: #e8f1fc;
                    color: #2457a7;
                }

                .student-interview-status.pending {
                    background: #fff1d6;
                    color: #946200;
                }

                .student-interview-meta {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 7px 18px;
                    margin-top: 8px;
                    color: #64748b;
                    font-size: 12px;
                }

                .student-interview-meta span {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    min-width: 0;
                }

                .student-interview-meta i {
                    color: #8293a8;
                }

                .student-interview-detail-btn {
                    display: inline-flex;
                    flex-shrink: 0;
                    align-items: center;
                    gap: 8px;
                    padding: 9px 13px;
                    border: 1px solid #2457a7;
                    border-radius: 7px;
                    background: #2457a7;
                    color: #ffffff;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                }

                .student-interview-detail-btn:hover {
                    background: #194681;
                    border-color: #194681;
                }

                @media (max-width: 700px) {
                    .student-interview-summary {
                        padding: 17px;
                    }

                    .student-interview-summary-header {
                        align-items: flex-start;
                        flex-direction: column;
                    }

                    .student-interview-item {
                        align-items: flex-start;
                        flex-wrap: wrap;
                    }

                    .student-interview-item-info {
                        flex-basis: calc(100% - 60px);
                    }

                    .student-interview-detail-btn {
                        margin-left: 55px;
                    }
                }
            `}</style>

            <section className="student-interview-summary">

                <div className="student-interview-summary-header">
                    <div>
                        <span className="student-interview-eyebrow">
                            CAREER & PLACEMENT
                        </span>

                        <h3>Interview Updates</h3>

                        <p>
                            Stay updated on your scheduled interviews and results.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="student-interview-history-link"
                        onClick={() => navigate("/student/interviews")}
                    >
                        View All Interviews
                        <i className="bi bi-arrow-right"></i>
                    </button>
                </div>

                <div className="student-interview-list">

                    {visibleInterviews.map((interview) => {
                        const isPending =
                            interview.dashboardType === "PENDING";

                        return (
                            <article
                                className={`student-interview-item ${
                                    isPending ? "is-pending" : ""
                                }`}
                                key={interview.interviewId}
                            >
                           

                                <div className="student-interview-item-info">

                                    <div className="student-interview-title-row">
                                        <strong>
                                            {getInterviewRound(interview.roundType)}
                                        </strong>

                                        <span
                                            className={`student-interview-status ${
                                                isPending
                                                    ? "pending"
                                                    : "scheduled"
                                            }`}
                                        >
                                            {isPending
                                                ? "Result Pending"
                                                : "Scheduled"}
                                        </span>
                                    </div>

                                    <div className="student-interview-meta">
                                        <span>
                                            <i className="bi bi-building"></i>
                                            {interview.clientName || "Client interview"}
                                        </span>

                                        {!isPending && (
                                            <span>
                                                <i className="bi bi-clock"></i>
                                                {formatUtcDateTime(
                                                    interview.scheduledStart
                                                )} UTC
                                            </span>
                                        )}

                                        {isPending && (
                                            <span>
                                                <i className="bi bi-check-circle"></i>
                                                Interview completed
                                            </span>
                                        )}

                                        <span>
                                            <i className="bi bi-camera-video"></i>
                                            {String(interview.interviewMode || "")
                                                .replaceAll("_", " ")}
                                        </span>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    className="student-interview-detail-btn"
                                    onClick={() => openDetails(interview)}
                                >
                                    View Details
                                    <i className="bi bi-chevron-right"></i>
                                </button>

                            </article>
                        );
                    })}

                </div>
            </section>
        </>
    );
};

export default CandidateInterviewDashboardCard;
