import { useCallback, useEffect, useState } from "react";
import SalesInterviewResultModal from "../components/SalesInterviewResultModal";
import {
    getCoordinatorUpcomingInterviews
} from "../services/salesService";
import "../styles/interviewCoordinatorDashboard.css";

// Added by Shweta - 2026-11-17
// Parse backend UTC LocalDateTime without browser timezone conversion.
const parseUtcDateTime = value => {
    if (!value) return null;

    const normalized = String(value).trim().replace(" ", "T");
    const hasTimezone = /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized);

    const date = new Date(
        hasTimezone ? normalized : `${normalized}Z`
    );

    return Number.isNaN(date.getTime()) ? null : date;
};

// Added by Shweta - 2026-11-17
// Display interview date and time consistently in UTC.
const formatUtcDateTime = value => {
    const date = parseUtcDateTime(value);

    if (!date) return "Schedule unavailable";

    const dateLabel = new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }).format(date);

    const timeLabel = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "UTC"
    }).format(date);

    return `${dateLabel} · ${timeLabel} `;
};

const formatLabel = value =>
    String(value || "Not specified")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, character => character.toUpperCase());

export default function InterviewCoordinatorDashboardPage() {
    const [refreshKey, setRefreshKey] = useState(0);

    const [upcomingInterviews, setUpcomingInterviews] = useState([]);
    const [upcomingLoading, setUpcomingLoading] = useState(true);
    const [upcomingError, setUpcomingError] = useState("");

    // Added by Shweta - 2026-11-17
    // Load only upcoming interviews assigned to the logged-in coordinator.
    const loadUpcomingInterviews = useCallback(async () => {
        setUpcomingError("");

        try {
            const response = await getCoordinatorUpcomingInterviews();

            const data = Array.isArray(response?.data)
                ? response.data
                : [];

            const uniqueInterviews = [
                ...new Map(
                    data.map(interview => [
                        interview.interviewId,
                        interview
                    ])
                ).values()
            ];

            setUpcomingInterviews(uniqueInterviews);
        } catch (error) {
            console.error(
                "Unable to load upcoming coordinator interviews:",
                error
            );

            setUpcomingError(
                error?.response?.data?.message ||
                "Unable to load your upcoming interviews."
            );
        } finally {
            setUpcomingLoading(false);
        }
    }, []);

    // Added by Shweta - 2026-11-17
    // Refresh both dashboard sections after feedback submission.
    const handleFeedbackSuccess = useCallback(() => {
        setRefreshKey(previous => previous + 1);
    }, []);

    // Refresh upcoming interviews after page load, feedback submission,
    // and periodically so ended interviews leave the Upcoming section.
    useEffect(() => {
        loadUpcomingInterviews();

        const refreshTimer = window.setInterval(() => {
            loadUpcomingInterviews();
        }, 60000);

        return () => window.clearInterval(refreshTimer);
    }, [loadUpcomingInterviews, refreshKey]);

    const now = Date.now();

    // Also hide interviews locally as soon as their scheduled end passes.
    const visibleUpcomingInterviews = upcomingInterviews.filter(interview => {
        const end = parseUtcDateTime(interview.scheduledEnd);

        return end && end.getTime() > now;
    });

    return (
        <main className="ic-dashboard">

            {/* Added by Shweta - 2026-11-17 */}
            {/* Upcoming assigned interview cards */}
            <section className="ic-upcoming-section">

                <div className="ic-section-header">
                    <div>
                        <h2>Upcoming Assigned Interviews</h2>
                        <p>
                            Interviews assigned to you that are yet to finish.
                        </p>
                    </div>

                    <span className="ic-count">
                        {visibleUpcomingInterviews.length}
                    </span>
                </div>

                {upcomingLoading && (
                    <div className="ic-panel-state">
                        Loading your assigned interviews...
                    </div>
                )}

                {!upcomingLoading && upcomingError && (
                    <div className="ic-panel-state ic-panel-error">
                        <span>{upcomingError}</span>

                        <button
                            type="button"
                            onClick={loadUpcomingInterviews}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {!upcomingLoading &&
                    !upcomingError &&
                    visibleUpcomingInterviews.length === 0 && (
                        <div className="ic-empty-state">
                            <div className="ic-empty-icon">✓</div>

                            <h3>No upcoming interviews</h3>

                            <p>
                                New interviews assigned to you will appear here.
                            </p>
                        </div>
                    )}

                {!upcomingLoading &&
                    !upcomingError &&
                    visibleUpcomingInterviews.length > 0 && (
                        <div className="ic-upcoming-grid">

                            {visibleUpcomingInterviews.map(interview => (
                                <article
                                    className="ic-interview-card"
                                    key={interview.interviewId}
                                >
                                    {/* Left: Round & Candidate Info */}
                                    <div className="ic-card-left">
                                        <span className="ic-card-eyebrow">
                                            {formatLabel(interview.roundType)}
                                        </span>
                                        <h3>
                                            {interview.studentName || "Candidate"}
                                        </h3>
                                        <div className="ic-company-inline">
                                            <span>Company:</span>
                                            <strong>{interview.clientName || "Not specified"}</strong>
                                        </div>
                                    </div>

                                    {/* Middle: Horizontal Details Strip */}
                                    <div className="ic-card-details-horizontal">
                                        <div className="ic-detail-item">
                                            <span className="ic-detail-label">Job Position</span>
                                            <strong>{interview.jobTitle || "Not specified"}</strong>
                                        </div>

                                        <div className="ic-detail-item">
                                            <span className="ic-detail-label">Interview Mode</span>
                                            <strong>{formatLabel(interview.interviewMode)}</strong>
                                        </div>

                                        <div className="ic-detail-item">
                                            <span className="ic-detail-label">Scheduled Date & Time</span>
                                            <strong>{formatUtcDateTime(interview.scheduledStart)}</strong>
                                            {interview.scheduledEnd && (
                                                <small>Ends: {formatUtcDateTime(interview.scheduledEnd)}</small>
                                            )}
                                        </div>

                                        {interview.durationMinutes && (
                                            <div className="ic-detail-item">
                                                <span className="ic-detail-label">Duration</span>
                                                <strong>{interview.durationMinutes} mins</strong>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right: Status */}
                                    <div className="ic-card-right">
                                        <span className="ic-status-pill">
                                            Scheduled
                                        </span>
                                    </div>

                                </article>
                            ))}

                        </div>
                    )}
            </section>

            {/* Existing reusable feedback workflow */}
            <section className="ic-feedback-section">
                <div className="ic-section-header">
                    <div>
                        <h2>Pending Interview Feedback</h2>
                        <p>
                            Submit feedback after your assigned interview ends.
                        </p>
                    </div>
                </div>

                <SalesInterviewResultModal
                    mode="INTERVIEW_COORDINATOR"
                    refreshKey={refreshKey}
                    onSuccess={handleFeedbackSuccess}
                />
            </section>

        </main>
    );
}