
import { useCallback, useEffect, useState } from "react";

import {
    FiX,
    FiClock,
    FiUser,
    FiCheckCircle,
    FiAlertCircle,
    FiRefreshCw
} from "react-icons/fi";

import { useToast } from "../../shared/components/ToastContext";

import {
    getSalesLifecycleReviews,
    getSalesLifecycleHistory,
    markSalesCandidateInactive,
    restartSalesCandidateCycle
} from "../services/salesService";

import "../styles/salesLifecycleReviewModal.css";

// Added by Shweta - 2026-10-24
// Admin reviews lifecycle history and makes the decision.
// Sales employee assignment belongs exclusively to Team Lead.

const ADMIN_REASONS = new Set([
    "RESHUFFLED_60_EXPIRED",
    "ADMIN_150_EXPIRED"
]);

const unwrapList = (response) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;

    return [];
};

const label = (value) =>
    value
        ? String(value)
              .replaceAll("_", " ")
              .toLowerCase()
              .replace(/\b\w/g, (char) => char.toUpperCase())
        : "—";

// Added by Shweta - 2026-10-31
const dateTime = (value) => {
    if (!value) return "—";

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const date = new Date(
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized)
            ? normalized
            : `${normalized}Z`
    );

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    }).format(date) + " UTC";
};
const duration = (phase) => {
    if (phase === "INITIAL_90") return "90 Days";
    if (phase === "RESHUFFLED_60") return "60 Days";
    if (phase === "ADMIN_RESTART_150") return "150 Days";

    return "—";
};

// Added by Shweta - 2026-10-31
const getUtcTimestamp = (value) => {
    if (!value) return 0;

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const date = new Date(
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized)
            ? normalized
            : `${normalized}Z`
    );

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};
function Detail({ title, value }) {
    return (
        <div className="slrm-detail">
            <span>{title}</span>
            <strong>{value ?? "—"}</strong>
        </div>
    );
}

export default function SalesLifecycleReviewModal({
    assignmentId,
    onClose,
    onCompleted
}) {
    const { showToast } = useToast();

    const [review, setReview] = useState(null);
    const [history, setHistory] = useState([]);

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    // Added by Shweta - 2026-10-24
    // Replaces browser confirmation dialogs.
    const [confirmation, setConfirmation] = useState(null);

    const loadReview = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await getSalesLifecycleReviews();
            const reviews = unwrapList(response);

            const selected = reviews.find(
                (item) =>
                    String(item.assignmentId) ===
                    String(assignmentId)
            );

            if (
                !selected ||
                !ADMIN_REASONS.has(selected.endReason)
            ) {
                setReview(null);
                setHistory([]);
                setError(
                    "This assignment is no longer awaiting an Admin decision."
                );
                return;
            }

            const historyResponse =
                await getSalesLifecycleHistory(
                    selected.studentPersonId
                );

            setReview(selected);

           setHistory(
    unwrapList(historyResponse).sort(
        (a, b) =>
            getUtcTimestamp(a.assignedAt) -
            getUtcTimestamp(b.assignedAt)
    )
);
        } catch (err) {
            console.error(
                "Sales lifecycle review failed:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Unable to load candidate lifecycle details."
            );
        } finally {
            setLoading(false);
        }
    }, [assignmentId]);

    useEffect(() => {
        if (assignmentId) {
            void loadReview();
        }
    }, [assignmentId, loadReview]);

    useEffect(() => {
        const handleKey = (event) => {
            if (event.key !== "Escape" || busy) return;

            if (confirmation) {
                setConfirmation(null);
            } else {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKey);

        return () =>
            window.removeEventListener("keydown", handleKey);
    }, [busy, confirmation, onClose]);

    const candidateName =
        review?.studentName ||
        (review?.studentPersonId
            ? `Candidate #${review.studentPersonId}`
            : "Candidate");

    // Added by Shweta - 2026-10-24
    // Admin confirms the action inside this modal.
    const requestInactive = () => {
        if (!review || busy) return;
        setConfirmation("INACTIVE");
    };

    const requestRestart = () => {
        if (!review || busy) return;
        setConfirmation("RESTART");
    };

    const confirmDecision = async () => {
        if (!review || !confirmation || busy) return;

        const decision = confirmation;

        try {
            setBusy(true);

            if (decision === "INACTIVE") {
                await markSalesCandidateInactive(
                    review.assignmentId
                );

                showToast(
                    "Candidate marked inactive successfully.",
                    "success"
                );
            } else if (decision === "RESTART") {
                // Added by Shweta - 2026-10-24
                // This API must approve restart for Team Lead.
                // It must NOT create an assignment or require
                // a Sales employee ID.

                await restartSalesCandidateCycle(
                    review.assignmentId
                );

                showToast(
                    "150-day restart approved. Candidate sent to Team Lead for assignment.",
                    "success"
                );
            }

            setConfirmation(null);

            // Parent closes modal and refreshes notifications.
            onCompleted?.({
                assignmentId: review.assignmentId,
                notificationType:
                    decision === "INACTIVE"
                        ? "SALES_CANDIDATE_INACTIVE"
                        : "SALES_RESTART_APPROVED"
            });
        } catch (err) {
            console.error(
                "Sales lifecycle decision failed:",
                err
            );

            showToast(
                err?.response?.data?.message ||
                    (decision === "INACTIVE"
                        ? "Unable to mark candidate inactive."
                        : "Unable to approve restart. Please try again."),
                "error"
            );
        } finally {
            setBusy(false);
        }
    };

    if (!assignmentId) return null;

    return (
        <div
            className="slrm-backdrop"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !busy
                ) {
                    if (confirmation) {
                        setConfirmation(null);
                    } else {
                        onClose();
                    }
                }
            }}
        >
            <section
                className="slrm-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="slrm-title"
            >
                <header className="slrm-header">
                    <div>
                        <span className="slrm-eyebrow">
                            ADMIN · SALES LIFECYCLE
                        </span>

                        <h2 id="slrm-title">
                            Candidate Lifecycle Review
                        </h2>

                        <p>
                            Complete assignment history and Admin decision
                        </p>
                    </div>

                    <button
                        type="button"
                        className="slrm-close"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close lifecycle review"
                    >
                        <FiX size={20} />
                    </button>
                </header>

                <div className="slrm-body">
                    {loading ? (
                        <div className="slrm-state">
                            <FiRefreshCw />
                            <p>Loading candidate history...</p>
                        </div>
                    ) : error ? (
                        <div className="slrm-state slrm-error">
                            <FiAlertCircle />

                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={loadReview}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : review ? (
                        <>
                            <div className="slrm-candidate">
                                <div className="slrm-avatar">
                                    {candidateName
                                        .charAt(0)
                                        .toUpperCase()}
                                </div>

                                <div>
                                    <h3>{candidateName}</h3>

                                    <p>
                                        Candidate ID:{" "}
                                        {review.studentPersonId}
                                    </p>
                                </div>

                                <span className="slrm-expired">
                                    {review.endReason ===
                                    "RESHUFFLED_60_EXPIRED"
                                        ? "60-Day Expired"
                                        : "150-Day Expired"}
                                </span>
                            </div>

                            <div className="slrm-summary">
                                <Detail
                                    title="Previous Sales Employee"
                                    value={
                                        review.salesEmployeeName ||
                                        `Employee #${review.salesEmployeePersonId}`
                                    }
                                />

                                <Detail
                                    title="Assignment Started"
                                    value={dateTime(review.assignedAt)}
                                />

                                <Detail
                                    title="Lifecycle Due"
                                    value={dateTime(
                                        review.dueAt ??
                                        review.lifecycleDueAt
                                    )}
                                />

                                <Detail
                                    title="Actual Ended At"
                                    value={dateTime(review.endedAt)}
                                />
                            </div>

                            <div className="slrm-history-heading">
                                <div>
                                    <h3>
                                        Complete Assignment History
                                    </h3>

                                    <p>
                                        Every assignment cycle is retained
                                        for audit and review.
                                    </p>
                                </div>

                                <span>
                                    {history.length} Records
                                </span>
                            </div>

                            <div className="slrm-timeline">
                                {history.length === 0 ? (
                                    <p>
                                        No assignment history available.
                                    </p>
                                ) : (
                                    history.map((entry, index) => {
                                        const phase =
                                            entry.phase ??
                                            entry.lifecyclePhase;

                                        const status =
                                            entry.status ??
                                            entry.assignmentStatus;

                                        const cycle =
                                            entry.cycleNumber ??
                                            entry.lifecycleCycleNumber;

                                        return (
                                            <article
                                                className="slrm-history-card"
                                                key={
                                                    entry.assignmentId ??
                                                    index
                                                }
                                            >
                                                <div className="slrm-history-title">
                                                    <div className="slrm-history-phase">
                                                        <span className="slrm-step">
                                                            {index + 1}
                                                        </span>

                                                        <div>
                                                            <h4>
                                                                {label(phase)}
                                                            </h4>

                                                            <p>
                                                                {duration(phase)}
                                                                {" · "}
                                                                Cycle{" "}
                                                                {cycle ?? "—"}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <span
                                                        className={`slrm-status ${
                                                            status === "ACTIVE"
                                                                ? "active"
                                                                : "ended"
                                                        }`}
                                                    >
                                                        {status === "ACTIVE" ? (
                                                            <FiCheckCircle />
                                                        ) : (
                                                            <FiClock />
                                                        )}

                                                        {label(status)}
                                                    </span>
                                                </div>

                                                <div className="slrm-history-grid">
                                                    <Detail
                                                        title="Assignment ID"
                                                        value={
                                                            entry.assignmentId
                                                        }
                                                    />

                                                    <Detail
                                                        title="Sales Employee"
                                                        value={
                                                            entry.salesEmployeeName ||
                                                            `Employee #${entry.salesEmployeePersonId}`
                                                        }
                                                    />

                                                    <Detail
                                                        title="Assigned By"
                                                        value={
                                                            entry.assignedByName ||
                                                            (entry.assignedByPersonId
                                                                ? `Person #${entry.assignedByPersonId}`
                                                                : "—")
                                                        }
                                                    />

                                                    <Detail
                                                        title="Assigned At"
                                                        value={dateTime(
                                                            entry.assignedAt
                                                        )}
                                                    />

                                                    <Detail
                                                        title="Due At"
                                                        value={dateTime(
                                                            entry.dueAt ??
                                                            entry.lifecycleDueAt
                                                        )}
                                                    />

                                                    <Detail
                                                        title="Ended At"
                                                        value={dateTime(
                                                            entry.endedAt
                                                        )}
                                                    />

                                                    <Detail
                                                        title="End Reason"
                                                        value={label(
                                                            entry.endReason
                                                        )}
                                                    />

                                                    <Detail
                                                        title="Profile Reconfirmation"
                                                        value={
                                                            entry.profileReconfirmationRequired ===
                                                            true
                                                                ? "Required"
                                                                : entry.profileReconfirmationRequired ===
                                                                  false
                                                                ? "Not Required"
                                                                : "—"
                                                        }
                                                    />
                                                </div>
                                            </article>
                                        );
                                    })
                                )}
                            </div>

                            {/* Added by Shweta - 2026-10-24 */}
                            {/* Inline confirmation replaces window.confirm */}

                            {confirmation && (
                                <div
                                    className="slrm-restart-panel"
                                    role="alertdialog"
                                    aria-label="Confirm lifecycle decision"
                                >
                                    <h3>
                                        <FiAlertCircle />

                                        {confirmation === "INACTIVE"
                                            ? "Confirm Mark Inactive"
                                            : "Confirm 150-Day Restart"}
                                    </h3>

                                    {confirmation === "INACTIVE" ? (
                                        <p>
                                            Mark{" "}
                                            <strong>{candidateName}</strong>{" "}
                                            inactive? The candidate will
                                            not be assigned to a Sales
                                            employee.
                                        </p>
                                    ) : (
                                        <p>
                                            Approve a new 150-day Sales
                                            cycle for{" "}
                                            <strong>{candidateName}</strong>?
                                            The candidate will be sent
                                            to Team Lead, who will select
                                            the Sales employee and start
                                            the new assignment.
                                        </p>
                                    )}
                                </div>
                            )}
                        </>
                    ) : null}
                </div>

                {review && !loading && !error && (
                    <footer className="slrm-footer">
                        {confirmation ? (
                            <>
                                <button
                                    type="button"
                                    className="slrm-btn slrm-btn-secondary"
                                    onClick={() =>
                                        setConfirmation(null)
                                    }
                                    disabled={busy}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className={`slrm-btn ${
                                        confirmation === "INACTIVE"
                                            ? "slrm-btn-inactive"
                                            : "slrm-btn-primary"
                                    }`}
                                    onClick={confirmDecision}
                                    disabled={busy}
                                >
                                    {busy
                                        ? "Processing..."
                                        : confirmation === "INACTIVE"
                                        ? "Confirm Inactive"
                                        : "Approve & Send to Team Lead"}
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    className="slrm-btn slrm-btn-secondary"
                                    onClick={onClose}
                                    disabled={busy}
                                >
                                    Close
                                </button>

                                <button
                                    type="button"
                                    className="slrm-btn slrm-btn-inactive"
                                    onClick={requestInactive}
                                    disabled={busy}
                                >
                                    Mark Inactive
                                </button>

                                <button
                                    type="button"
                                    className="slrm-btn slrm-btn-primary"
                                    onClick={requestRestart}
                                    disabled={busy}
                                >
                                    <FiRefreshCw />
                                    Restart for 150 Days
                                </button>
                            </>
                        )}
                    </footer>
                )}
            </section>
        </div>
    );
}
