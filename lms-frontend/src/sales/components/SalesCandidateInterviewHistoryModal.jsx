import { useEffect, useMemo, useState } from "react";
import { getSchedulerStudentInterviewHistory } from "../services/salesService";
import "../styles/holdList.css";

const getInterviewDuration = (interview) => {
    const explicitDuration = Number(
        interview.durationMinutes ??
            interview.duration ??
            interview.durationInMinutes
    );

    if (Number.isFinite(explicitDuration) && explicitDuration > 0) {
        return `${explicitDuration} min`;
    }

    const startValue = interview.scheduledStart;
    const endValue = interview.scheduledEnd;

    if (!startValue || !endValue) return "Not available";

 const parseUtc = (value) => {
    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    return new Date(
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized)
            ? normalized
            : `${normalized}Z`
    );
};

const start = parseUtc(startValue);
const end = parseUtc(endValue);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
    ) {
        return "Not available";
    }

    const minutes = Math.round(
        (end.getTime() - start.getTime()) / 60000
    );

    if (minutes < 60) return `${minutes} min`;

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes
        ? `${hours} hr ${remainingMinutes} min`
        : `${hours} hr`;
};

const label = (value) =>
    String(value || "—")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());

// Added by Shweta - 2026-10-31
// Interview date/time from backend is UTC LocalDateTime.
const dateTime = (value) => {
    if (!value) return "Not scheduled";

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const hasTimezone =
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized);

    const date = new Date(
        hasTimezone ? normalized : `${normalized}Z`
    );

    if (Number.isNaN(date.getTime())) return "Not scheduled";

    return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC"
    }).format(date) + " UTC";
};
const getOutcome = (interview) => {
    const result = String(interview.result || "")
        .trim()
        .toUpperCase();

    const status = String(interview.status || "")
        .trim()
        .toUpperCase();

    // Cancellation always takes priority.
    if (status === "CANCELLED" || result === "CANCELLED") {
        return "CANCELLED";
    }

    // Only a genuinely pending result should remain pending.
    if (!result || result === "PENDING") {
        return "PENDING";
    }

    // Support legacy and current outcome values.
    if (result === "PASS") return "PASSED";
    if (result === "FAIL") return "FAILED";

    // Preserve all other final outcomes, including custom outcomes.
    return result;
};



function SalesCandidateInterviewHistoryModal({
    student,
    roundType,
    onClose
}) {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await getSchedulerStudentInterviewHistory(
                    student.studentPersonId
                );

                const data = Array.isArray(response.data)
                    ? response.data
                    : [];

                if (!cancelled) {
                    setInterviews(data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err?.response?.data?.message ||
                            "Unable to load interview history."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [student.studentPersonId]);

 // Added by Shweta - 2026-10-26
// Show interviews belonging only to the active assignment.

const filtered = useMemo(() => {
    const assignmentId = student?.salesStudentAssignmentId;

    if (assignmentId == null) {
        return [];
    }

    return interviews.filter((interview) => {
        const interviewAssignmentId =
            interview.salesStudentAssignmentId;

        return (
            interviewAssignmentId != null &&
            String(interviewAssignmentId) === String(assignmentId) &&
            interview.roundType === roundType &&
            interview.status !== "CANCELLED"
        );
    });
}, [interviews, roundType, student?.salesStudentAssignmentId]);

    return (
        <div
            className="sih-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <section
                className="sih-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="sih-title"
            >
                <header className="sih-header">
                    <div>
                        <span className="sih-eyebrow">
                            CANDIDATE INTERVIEW HISTORY
                        </span>

                        <h2 id="sih-title">
                            {student.studentName || "Candidate"}
                        </h2>

                        <p>
                            {label(roundType)} · {filtered.length} interview
                            {filtered.length === 1 ? "" : "s"}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="sih-close"
                        onClick={onClose}
                        aria-label="Close interview history"
                    >
                        ×
                    </button>
                </header>

                <div className="sih-body">
                    {loading ? (
                        <div className="sih-state">
                            Loading interview history…
                        </div>
                    ) : error ? (
                        <div className="sih-error" role="alert">
                            {error}
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="sih-state">
                            No {label(roundType).toLowerCase()} interviews found.
                        </div>
                    ) : (
                        <div className="sih-list">
                            {filtered.map((interview, index) => {
                                const outcome = getOutcome(interview);

                                const hasFeedback =
                                    typeof interview.interviewFeedback ===
                                        "string" &&
                                    interview.interviewFeedback.trim().length >
                                        0;

const interviewCoordinatorFeedback =
    typeof interview.interviewCoordinatorFeedback === "string"
        ? interview.interviewCoordinatorFeedback.trim()
        : "";

const hasInterviewCoordinatorFeedback =
    interviewCoordinatorFeedback.length > 0;

                                const isCancelled =
                                    outcome === "CANCELLED";

                                const isPending = outcome === "PENDING";

                                return (
                                    <article
                                        className="sih-interview"
                                        key={
                                            interview.interviewId ??
                                            `${roundType}-${index}`
                                        }
                                    >
                                        <div className="sih-card-top">
                                            
<div className="sih-main">
    <h3 style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: "650", color: "#0f213e" }}>
        Client:{" "}
        <span style={{ fontWeight: "400", color: "#475569", marginLeft: "4px" }}>
            {interview.clientName ||
                interview.clientCompanyName ||
                "Client not specified"}
        </span>
    </h3>

    <h3 style={{ margin: "0", fontSize: "14px", fontWeight: "650", color: "#0f213e" }}>
        Job Role:{" "}
        <span style={{ fontWeight: "400", color: "#475569", marginLeft: "4px" }}>
            {interview.jobTitle || "Role not specified"}
          {interview.erpJobCode
    ? ` · ERP Job ID: ${interview.erpJobCode}`
    : interview.clientJobId
        ? ` · ERP Job ID: JOB-${interview.clientJobId}`
        : ""}
        </span>
    </h3>
</div>
                                            <span
                                               className={`sih-result ${
    outcome === "PASSED"
        ? "sih-result-passed"
        : outcome === "PENDING"
          ? "sih-result-pending"
          : "sih-result-failed"
}`}
                                            >
                                                {outcome === "PASSED"
                                                    ? "Passed"
                                                    : outcome === "FAILED"
                                                      ? "Failed"
                                                      : isCancelled
                                                        ? "Cancelled"
                                                        : isPending
                                                          ? "Pending Feedback"
                                                          : label(outcome)}
                                            </span>
                                        </div>

                                        <div className="sih-details">
                                            <div>
                                                <span>Interview date</span>
                                                <strong>
                                                    {dateTime(
                                                        interview.scheduledStart
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>End time</span>
                                                <strong>
                                                    {dateTime(
                                                        interview.scheduledEnd
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Interview mode</span>
                                                <strong>
                                                    {label(
                                                        interview.interviewMode
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Status</span>
                                                <strong>
                                                    {label(interview.status)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Sales Executive</span>
                                                <strong>
                                                    {interview.salesPersonName ||
                                                        "—"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Duration</span>
                                                <strong>
                                                    {getInterviewDuration(
                                                        interview
                                                    )}
                                                </strong>
                                            </div>
                                        </div>

                                        {interview.notes && (
                                            <div className="sih-notes">
                                                <span>Interview notes</span>
                                                <p>{interview.notes}</p>
                                            </div>
                                        )}

                                        {/* Added by Shweta - 22 Oct 2026 - Display Interview Coordinator feedback */}
{(hasInterviewCoordinatorFeedback || interviewCoordinatorFeedback) && (
    <div className="sih-feedback sih-interview-coordinator-feedback">
        <div className="sih-feedback-readonly">
           
            <div className="sih-feedback-text">
                <span>Interview Coordinator Feedback</span>

                {interviewCoordinatorFeedback ? (
                    <p>{interviewCoordinatorFeedback}</p>
                ) : (
                    <p>No written Interview Coordinator feedback is available.</p>
                )}
            </div>
        </div>
    </div>
)}

                                        {!isPending && !isCancelled && (
                                            <div className="sih-feedback">
                                                {hasFeedback ? (
                                                    <div className="sih-feedback-readonly">
                                                        <div className="sih-feedback-outcome">
                                                            <span>
                                                                Final outcome
                                                            </span>
                                                            <strong>
                                                                {label(outcome)}
                                                            </strong>
                                                        </div>

                                                        <div className="sih-feedback-text">
                                                            <span>
                                                                Feedback
                                                            </span>
                                                            <p>
                                                                {
                                                                    interview.interviewFeedback
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <p className="sih-state">
                                                        Outcome recorded. No
                                                        written feedback is
                                                        available.
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        {isPending && (
                                            <div className="sih-feedback">
                                                <p className="sih-state">
                                                    Feedback has not been
                                                    submitted yet.
                                                </p>
                                            </div>
                                        )}

                                        {isCancelled && hasFeedback && (
                                            <div className="sih-feedback">
                                                <div className="sih-feedback-text">
                                                    <span>Feedback</span>
                                                    <p>
                                                        {
                                                            interview.interviewFeedback
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        

                                        {interview.meetingLink && (
                                            <a
                                                className="sih-meeting-link"
                                                href={interview.meetingLink}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                Open meeting link
                                            </a>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>

                <footer className="sih-footer">
                    <button type="button" onClick={onClose}>
                        Close
                    </button>
                </footer>
            </section>
        </div>
    );
}

export default SalesCandidateInterviewHistoryModal;