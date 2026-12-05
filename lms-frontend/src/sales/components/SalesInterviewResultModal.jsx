import { useCallback, useEffect, useState } from "react";
import {
    getStudentInterviewHistory,
    updateSchedulerInterviewFeedback,
    getCoordinatorPendingFeedback,
    updateCoordinatorInterviewFeedback,
    getPendingSalesOfferConfirmations,
    confirmSalesInterviewOffer
} from "../services/salesService";
import "../styles/sales.css";

const EMPTY_STUDENTS = [];

// Added by Shweta - 2026-10-24
// Backend-controlled interview outcomes.
// These values must match SalesInterviewResult.java.
export const STANDARD_OUTCOMES = [
    {
        value: "NEXT_ROUND_RECOMMENDED",
        label: "Recommended for Next Round"
    },
    {
        value: "SELECTED",
        label: "Selected — Offer Received"
    },
    {
        value: "REJECTED",
        label: "Rejected"
    },
    {
        value: "POSITION_ON_HOLD",
        label: "Position on Hold"
    },
    {
        value: "INTERVIEW_RESCHEDULED",
        label: "Interview Rescheduled"
    },
    {
        value: "INTERVIEWER_NO_SHOW",
        label: "Interviewer No Show"
    },
    {
        value: "CANDIDATE_NO_SHOW",
        label: "Candidate No Show"
    }
];

// Added by Shweta - 2026-10-24
const OUTCOME_DESCRIPTIONS = {
    NEXT_ROUND_RECOMMENDED:
        "Candidate has cleared this interview round and is recommended for the next round.",

    SELECTED:
        "Candidate has received an offer. Offer confirmation and assignment closure are required.",

    REJECTED:
        "Candidate was rejected for this company/job opportunity.",

    POSITION_ON_HOLD:
        "The client has temporarily placed this position on hold.",

    INTERVIEW_RESCHEDULED:
        "The same interview round needs to be rescheduled.",

    INTERVIEWER_NO_SHOW:
        "The interviewer did not attend. Reschedule the same round.",

    CANDIDATE_NO_SHOW:
        "The candidate did not attend. Record the reason and arrange follow-up."
};

const getInterviews = response => {
    const data = response?.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.interviews)) return data.interviews;
    if (Array.isArray(data?.bookings)) return data.bookings;
    return [];
};

// Added by Shweta - 2026-10-31
// Parse backend UTC LocalDateTime without browser timezone conversion.
const parseUtcDateTime = (value) => {
    if (!value) return null;

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const hasTimezone =
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized);

    const date = new Date(
        hasTimezone ? normalized : `${normalized}Z`
    );

    return Number.isNaN(date.getTime()) ? null : date;
};

const getEnd = (interview) => {
    const start = parseUtcDateTime(interview.scheduledStart);

    if (!start) return null;

    const suppliedEnd = parseUtcDateTime(interview.scheduledEnd);

    if (suppliedEnd && suppliedEnd > start) {
        return suppliedEnd;
    }

    return new Date(
        start.getTime() +
        (Number(interview.durationMinutes) || 60) * 60000
    );
};

const formatLabel = value =>
    String(value || "Interview")
        .replaceAll("_", " ")
        .replace(/\b\w/g, character => character.toUpperCase());

const formatTime = (interview) => {
    const start = parseUtcDateTime(interview.scheduledStart);
    const end = getEnd(interview);

    if (!start) return "Time unavailable";

    const date = start.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    });

    const from = start.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    });

    const to = end?.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    });

    return `${date} · ${from}${to ? ` – ${to}` : ""} UTC`;
};

function SalesInterviewResultModal({
    students = EMPTY_STUDENTS,
    onSuccess,
    mode = "SALES",
    refreshKey = 0
}) {
    const [pendingInterviews, setPendingInterviews] = useState([]);
    const [rows, setRows] = useState({});
    const [savingIds, setSavingIds] = useState([]);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    // Added by Shweta - 2026-10-24
    // Pending offer confirmation state (Sales only).
    const [pendingOffers, setPendingOffers] = useState([]);
    const [offerDates, setOfferDates] = useState({});
    const [offerSavingId, setOfferSavingId] = useState(null);
    const [offersLoading, setOffersLoading] = useState(false);
    const [offersError, setOffersError] = useState("");
    const [offerRowErrors, setOfferRowErrors] = useState({});
    const [offerSuccess, setOfferSuccess] = useState("");

    // Added by Shweta - 2026-10-31
    // Date input minimum/maximum reference is the UTC calendar date.
    const todayUtc = () => new Date().toISOString().slice(0, 10);

    // Added by Shweta - 2026-10-24
    const orderedOutcomeOptions = STANDARD_OUTCOMES;

    const loadPendingFeedback = useCallback(async () => {
        const isCoordinator = mode === "INTERVIEW_COORDINATOR";

        if (!isCoordinator && !students.length) {
            setPendingInterviews([]);
            setLoading(false);
            setLoadError("");
            return;
        }

        setLoading(true);
        setLoadError("");

        try {
            // Interview Coordinator has a dedicated pending-feedback API.
            if (isCoordinator) {
                const response = await getCoordinatorPendingFeedback();

                const uniquePending = [
                    ...new Map(
                        getInterviews(response).map(interview => [
                            interview.interviewId,
                            interview
                        ])
                    ).values()
                ].sort((a, b) => {
                    const endA = getEnd(a)?.getTime() ?? 0;
                    const endB = getEnd(b)?.getTime() ?? 0;
                    return endA - endB;
                });

                setPendingInterviews(uniquePending);

                setRows(current => {
                    const next = {};

                    uniquePending.forEach(interview => {
                        next[interview.interviewId] =
                            current[interview.interviewId] || {
                                outcome: "",
                                feedback: ""
                            };
                    });

                    return next;
                });

                return;
            }

            // Existing Sales employee flow - preserve its 48-hour rule.
            const results = await Promise.all(
                students.map(async student => {
                    try {
                        const response = await getStudentInterviewHistory(
                            student.studentPersonId
                        );

                        return getInterviews(response).map(interview => ({
                            ...interview,
                            studentName:
                                interview.studentName || student.studentName
                        }));
                    } catch (error) {
                        console.error(
                            "Unable to load interview history:",
                            student.studentPersonId,
                            error
                        );
                        return null;
                    }
                })
            );

            const successful = results.filter(result => result !== null);

            if (!successful.length) {
                setLoadError("Unable to load feedback. Please retry.");
                setPendingInterviews([]);
                return;
            }

            const allInterviews = successful.flat();

            const now = Date.now();

            const pending = allInterviews.filter(interview => {
                const result = String(interview.result || "PENDING")
                    .toUpperCase();
                const status = String(interview.status || "").toUpperCase();
                const end = getEnd(interview);

                return (
                    result === "PENDING" &&
                    !["CANCELLED", "NO_SHOW"].includes(status) &&
                    end &&
                    !Number.isNaN(end.getTime()) &&
                    now >= end.getTime() + 48 * 60 * 60 * 1000
                );
            });

            const uniquePending = [
                ...new Map(
                    pending.map(interview => [
                        interview.interviewId,
                        interview
                    ])
                ).values()
            ].sort((a, b) => getEnd(a) - getEnd(b));

            setPendingInterviews(uniquePending);

            setRows(current => {
                const next = {};

                uniquePending.forEach(interview => {
                    next[interview.interviewId] =
                        current[interview.interviewId] || {
                            outcome: "",
                            feedback: ""
                        };
                });

                return next;
            });
        } catch (error) {
            console.error("Unable to load pending feedback:", error);
            setPendingInterviews([]);
            setLoadError(
                error?.response?.data?.message ||
                "Unable to load feedback. Please retry."
            );
        } finally {
            setLoading(false);
        }
    }, [students, mode]);

    useEffect(() => {
        loadPendingFeedback();
    }, [loadPendingFeedback, refreshKey]);

    // Added by Shweta - 2026-10-24
    // Fetch SELECTED interviews awaiting offer confirmation.
    const loadPendingOffers = useCallback(async () => {
        if (mode === "INTERVIEW_COORDINATOR") {
            setPendingOffers([]);
            setOffersError("");
            return;
        }

        setOffersLoading(true);
        setOffersError("");

        try {
            const response = await getPendingSalesOfferConfirmations();
            const offers = getInterviews(response);

            setPendingOffers(
                [...new Map(
                    offers.map(interview => [
                        interview.interviewId,
                        interview
                    ])
                ).values()]
            );
        } catch (error) {
            console.error("Unable to load pending offers:", error);

            setOffersError(
                error?.response?.data?.message ||
                "Unable to load pending offer confirmations."
            );
        } finally {
            setOffersLoading(false);
        }
    }, [mode]);

    useEffect(() => {
        loadPendingOffers();
    }, [loadPendingOffers, refreshKey]);

    const updateRow = (id, field, value) => {
        setRows(current => ({
            ...current,
            [id]: {
                outcome: "",
                feedback: "",
                ...current[id],
                [field]: value
            }
        }));

        setErrors(current => ({ ...current, [id]: "" }));
    };

    const submitFeedback = async interview => {
        const id = interview.interviewId;
        const row = rows[id] || {};
        const isCoordinator = mode === "INTERVIEW_COORDINATOR";

        const outcome = row.outcome || "";

        if (!isCoordinator) {
            const validOutcome = STANDARD_OUTCOMES.some(
                option => option.value === outcome
            );

            if (!validOutcome) {
                setErrors(current => ({
                    ...current,
                    [id]: "Please select a valid interview outcome."
                }));
                return;
            }
        }

        const feedback = (row.feedback || "").trim();

        if (isCoordinator && !feedback) {
            setErrors(current => ({
                ...current,
                [id]: "Please enter feedback before submitting."
            }));
            return;
        }

        try {
            setSavingIds(current => [...current, id]);
            setErrors(current => ({ ...current, [id]: "" }));

            if (isCoordinator) {
                await updateCoordinatorInterviewFeedback(
                    id,
                    { feedback }
                );
            } else {
                await updateSchedulerInterviewFeedback(id, {
                    outcome,
                    feedback
                });
            }

            setPendingInterviews(current =>
                current.filter(item => item.interviewId !== id)
            );

            setRows(current => {
                const next = { ...current };
                delete next[id];
                return next;
            });

            if (!isCoordinator && outcome === "SELECTED") {
                await loadPendingOffers();
            }

            await onSuccess?.();

        } catch (error) {
            console.error("Unable to submit interview feedback:", error);

            setErrors(current => ({
                ...current,
                [id]:
                    error?.response?.data?.message ||
                    "Submission failed. Please try again."
            }));
        } finally {
            setSavingIds(current =>
                current.filter(item => item !== id)
            );
        }
    };

    // Added by Shweta - 2026-10-24
    // Confirm offer without changing the existing feedback submission flow.
    const submitOfferConfirmation = async interview => {
        const id = interview.interviewId;
        const offerDate = offerDates[id];

        setOfferSuccess("");

        if (!offerDate) {
            setOfferRowErrors(current => ({
                ...current,
                [id]: "Please select the offer received date."
            }));
            return;
        }

        if (offerDate > todayUtc()) {
            setOfferRowErrors(current => ({
                ...current,
                [id]: "Offer date cannot be in the future."
            }));
            return;
        }

        try {
            setOfferSavingId(id);

            setOfferRowErrors(current => ({
                ...current,
                [id]: ""
            }));

            await confirmSalesInterviewOffer(id, offerDate);

            // Remove only the confirmed offer.
            setPendingOffers(current =>
                current.filter(item => item.interviewId !== id)
            );

            setOfferDates(current => {
                const next = { ...current };
                delete next[id];
                return next;
            });

            setOfferSuccess(
                "Offer confirmed successfully. Sales assignment closed."
            );

            try {
                await onSuccess?.();
            } catch (refreshError) {
                console.error(
                    "Offer confirmed, but dashboard refresh failed:",
                    refreshError
                );
            }
        } catch (error) {
            console.error("Offer confirmation failed:", error);

            setOfferRowErrors(current => ({
                ...current,
                [id]:
                    error?.response?.data?.message ||
                    "Unable to confirm offer. Please try again."
            }));
        } finally {
            setOfferSavingId(null);
        }
    };

    // Added by Shweta - 2026-10-24
    // Do not hide pending offers just because active student list is empty.
    if (
        mode !== "INTERVIEW_COORDINATOR" &&
        !students.length &&
        !pendingOffers.length &&
        !offersLoading &&
        !offersError &&
        !offerSuccess
    ) {
        return null;
    }

    // Added by Shweta - 2026-10-24
    // Keep component visible if either feedback or offer confirmation is pending.
    // Added by Shweta - 2026-11-17
    // Keep the coordinator dashboard visible even when no feedback is pending.
    if (
        mode !== "INTERVIEW_COORDINATOR" &&
        !loading &&
        !loadError &&
        !pendingInterviews.length &&
        !offersLoading &&
        !offersError &&
        !pendingOffers.length &&
        !offerSuccess
    ) {
        return null;
    }

    return (
        <section className="ivo sales-inline-feedback">
            <div className="ivo-head">
                <div>
                    <h2>
                        {mode === "INTERVIEW_COORDINATOR"
                            ? "Pending Interview Feedback"
                            : pendingInterviews.length
                            ? "Interview feedback pending"
                            : "Pending Offer Confirmations"}
                    </h2>

                    {mode !== "INTERVIEW_COORDINATOR" && (
                        <p>
                            {pendingInterviews.length
                                ? "Review completed interviews and submit candidate feedback."
                                : "Confirm received offers and close completed Sales assignments."}
                        </p>
                    )}
                </div>

                {!loading && !loadError && (
                    <span className="ivo-pill">
                        {pendingInterviews.length} pending
                    </span>
                )}
            </div>

            {loading && (
                <p className="sif-state">Loading pending feedback…</p>
            )}

            {!loading && loadError && (
                <div className="sif-state sif-error" role="alert">
                    {loadError}
                    <button
                        type="button"
                        className="sif-retry"
                        onClick={loadPendingFeedback}
                    >
                        Retry
                    </button>
                </div>
            )}

            {!loading && !loadError && (
                <div className="sif-list">
                    {pendingInterviews.map(interview => {
                        const id = interview.interviewId;
                        const row = rows[id] || {};
                        const saving = savingIds.includes(id);

                        return (
                            <article className="sif-row" key={id}>
                                <div className="sif-info">
                                    <strong>
                                        {interview.studentName || "Candidate"}
                                    </strong>
                                    <span>
                                        {interview.clientName ||
                                            interview.clientCompanyName ||
                                            "Company not specified"}
                                    </span>
                                    <small>
                                        {formatLabel(interview.roundType)}
                                        {" · "}
                                        {formatTime(interview)}
                                    </small>
                                </div>

                                <div
                                    className={`sif-controls ${
                                        mode === "INTERVIEW_COORDINATOR" ? "sif-interview-coordinator-controls" : ""
                                    }`}
                                >
                                    {mode !== "INTERVIEW_COORDINATOR" && (
                                        <>
                                            <select
                                                aria-label={`Outcome for ${interview.studentName || "candidate"}`}
                                                value={row.outcome || ""}
                                                disabled={saving}
                                                required
                                                onChange={event =>
                                                    updateRow(id, "outcome", event.target.value)
                                                }
                                            >
                                                <option value="">Select outcome</option>

                                                {orderedOutcomeOptions.map(option => (
                                                    <option
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </select>

                                            {/* Added by Shweta - 2026-10-24 */}
                                            {row.outcome && OUTCOME_DESCRIPTIONS[row.outcome] && (
                                                <div className="sif-outcome-hint">
                                                    {OUTCOME_DESCRIPTIONS[row.outcome]}
                                                </div>
                                            )}
                                        </>
                                    )}

                                    {mode === "INTERVIEW_COORDINATOR" ? (
                                        <textarea
                                            maxLength={10000}
                                            rows={4}
                                            placeholder="Enter interview feedback (required)"
                                            aria-label="Required Interview Coordinator interview feedback"
                                            value={row.feedback || ""}
                                            disabled={saving}
                                            required
                                            onChange={event =>
                                                updateRow(id, "feedback", event.target.value)
                                            }
                                        />
                                    ) : (
                                        <input
                                            type="text"
                                            maxLength={10000}
                                            placeholder="Optional feedback…"
                                            aria-label="Optional interview feedback"
                                            value={row.feedback || ""}
                                            disabled={saving}
                                            onChange={event =>
                                                updateRow(id, "feedback", event.target.value)
                                            }
                                        />
                                    )}

                                    <button
                                        type="button"
                                        className="sif-submit"
                                        disabled={saving}
                                        onClick={() => submitFeedback(interview)}
                                    >
                                        {saving ? "Saving…" : "Submit"}
                                    </button>
                                </div>

                                {errors[id] && (
                                    <p className="sif-row-error" role="alert">
                                        {errors[id]}
                                    </p>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Added by Shweta - 2026-10-24 */}
            {/* Offer confirmation is available only for Sales employees. */}
            {mode !== "INTERVIEW_COORDINATOR" && (
                <div className="sif-offer-section">

                    {(offersLoading ||
                        offersError ||
                        pendingOffers.length > 0 ||
                        offerSuccess) && (
                        <div className="sif-offer-heading">
                            <h3>Pending Offer Confirmations</h3>
                            <p>
                                Confirm received offers to close the
                                candidate's active Sales assignment.
                            </p>
                        </div>
                    )}

                    {offersLoading && (
                        <p className="sif-state">
                            Loading pending offers...
                        </p>
                    )}

                    {!offersLoading && offersError && (
                        <div className="sif-state sif-error" role="alert">
                            {offersError}

                            <button
                                type="button"
                                className="sif-retry"
                                onClick={loadPendingOffers}
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {offerSuccess && (
                        <p className="sif-offer-success" role="status">
                            {offerSuccess}
                        </p>
                    )}

                    {!offersLoading &&
                        !offersError &&
                        pendingOffers.map(interview => {
                            const id = interview.interviewId;
                            const saving = offerSavingId === id;

                            return (
                                <article
                                    className="sif-row sif-offer-row"
                                    key={`offer-${id}`}
                                >
                                    <div className="sif-info">
                                        <strong>
                                            {interview.studentName || "Candidate"}
                                        </strong>

                                        <span>
                                            {interview.clientName ||
                                                interview.clientCompanyName ||
                                                "Company not specified"}
                                        </span>

                                        <small>
                                            {formatLabel(interview.roundType)}
                                            {" · "}
                                            Offer Received
                                        </small>
                                    </div>

                                    <div className="sif-offer-controls">
                                        <label htmlFor={`offer-date-${id}`}>
                                            Offer Received Date
                                        </label>

                                        <input
                                            id={`offer-date-${id}`}
                                            type="date"
                                            value={offerDates[id] || ""}
                                            max={todayUtc()}
                                            disabled={saving}
                                            onChange={event => {
                                                setOfferDates(current => ({
                                                    ...current,
                                                    [id]: event.target.value
                                                }));

                                                setOfferRowErrors(current => ({
                                                    ...current,
                                                    [id]: ""
                                                }));
                                            }}
                                        />

                                        <button
                                            type="button"
                                            className="sif-submit"
                                            disabled={saving}
                                            onClick={() => submitOfferConfirmation(interview)}
                                        >
                                            {saving ? "Confirming..." : "Confirm Offer"}
                                        </button>
                                    </div>

                                    {offerRowErrors[id] && (
                                        <p className="sif-row-error" role="alert">
                                            {offerRowErrors[id]}</p>
                                    )}
                                </article>
                            );
                        })}
                </div>
            )}

            {/* Added by Shweta - 2026-11-17 */}
            {/* Coordinator empty state - outside Sales offer section */}
            {mode === "INTERVIEW_COORDINATOR" &&
                !loading &&
                !loadError &&
                pendingInterviews.length === 0 && (
                    <div className="ic-empty-state">
                        <div className="ic-empty-icon">
                            <span>✓</span>
                        </div>

                        <h3>No Pending Feedback</h3>

                        <p>
                            You have no interviews awaiting feedback.
                        </p>
                    </div>
                )}

        </section>
    );
}

export default SalesInterviewResultModal;