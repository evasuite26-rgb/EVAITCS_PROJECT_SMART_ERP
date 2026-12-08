
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { parseUtcDateTime } from "../../shared/utils/formatDate";
import screeningService from "../services/screeningService";
import DayZeroAssessmentModal from "../../trainer/components/DayZeroAssessmentModal";
import "../styles/TechnicalAssessmentPage.css";
import { isCounsellorRole } from "../../shared/utils/constants";

const AREA_ORDER = [
    { id: "FRONTEND", label: "React" },
    { id: "JAVA", label: "Java" },
    { id: "SPRING", label: "Spring" },
    { id: "AWS", label: "AWS" }
];

const RATING_OPTIONS = [
    { value: "EXCELLENT", label: "Yes", tone: "yes" },
    { value: "POOR", label: "No", tone: "no" }
];

const ASSESSMENT_DURATION_SECONDS = 30 * 60;

const formatTime = (seconds) => {
    const safeSeconds = Math.max(seconds, 0);
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
        remainingSeconds
    ).padStart(2, "0")}`;
};

const formatDifficulty = (difficulty) => {
    if (!difficulty) return "";
    return difficulty.charAt(0) + difficulty.slice(1).toLowerCase();
};

const formatResult = (result) => {
    if (result === null || result === undefined || result === "") return "";

    return String(result)
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const countYesAnswers = (assessment) =>
    (assessment?.questionReviews || []).filter(
        (item) => item.rating === "EXCELLENT" || item.rating === "GOOD"
    ).length;

const areaLabel = (area) => {
    const labels = {
        FRONTEND: "React",
        JAVA: "Java",
        SPRING: "Spring",
        AWS: "AWS"
    };

    return labels[area] || formatResult(area);
};

const communicationLabel = (key) => {
    const labels = {
        COMMUNICATION: "Communication",
        CONFIDENCE_COMPOSURE: "Confidence & Composure",
        INTERACTION_ENGAGEMENT: "Interaction & Engagement",
        STRUCTURED_THINKING: "Structured Thinking",
        LISTENING_UNDERSTANDING: "Listening & Understanding",
        PROFESSIONALISM_ATTITUDE: "Professionalism & Attitude",
        ENTHUSIASM_INTEREST: "Enthusiasm / Interest",
        HANDLING_I_DONT_KNOW: "Handling I Don't Know",
        PERSONALITY: "Personality"
    };

    return labels[key] || formatResult(key);
};

export default function TechnicalAssessmentPage() {
    const role = localStorage.getItem("role") || "";

    const isReviewMode = isCounsellorRole(role) || role === "ADMIN";

    const { meetingId } = useParams();
    const navigate = useNavigate();

    const [assessment, setAssessment] = useState(null);
    const [meeting, setMeeting] = useState(null);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [selectedRating, setSelectedRating] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [remainingSeconds, setRemainingSeconds] = useState(
        ASSESSMENT_DURATION_SECONDS
    );
    const [answeredQuestions, setAnsweredQuestions] = useState(0);
    const [totalQuestions, setTotalQuestions] = useState(0);
    const [completed, setCompleted] = useState(false);
    const [communicationModalOpen, setCommunicationModalOpen] = useState(false);
    const [expandedCommunication, setExpandedCommunication] = useState(null);

    const loadAssessment = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            let response;

            if (isReviewMode) {
                response = await screeningService.getTechnicalAssessment(meetingId);
            } else {
                const meetingResponse = await screeningService.getMeeting(meetingId);
                setMeeting(meetingResponse);

                if (!meetingResponse?.startedAt) {
                    throw new Error("Meeting has not been started yet.");
                }

                response = await screeningService.startTechnicalScreening(meetingId);
            }

            if (!response) {
                throw new Error("Technical assessment response is empty.");
            }

            setAssessment(response);
            setCurrentQuestion(response.currentQuestion || null);
            setAnsweredQuestions(Number(response.answeredQuestions || 0));
            setTotalQuestions(Number(response.totalQuestions || 0));

            const assessmentCompleted = response.status === "COMPLETED";
            setCompleted(assessmentCompleted);

            // Reopen pending communication assessment after refresh.
            if (
                assessmentCompleted &&
                (role === "TRAINER" || role === "PROJECT_COORDINATOR") &&
                !response?.trainerCommunicationAssessment?.completed
            ) {
                setCommunicationModalOpen(true);
            } else {
                setCommunicationModalOpen(false);
            }
        } catch (err) {
            console.error("Technical Assessment Load Error:", err);

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load the technical assessment."
            );
        } finally {
            setLoading(false);
        }
    }, [meetingId, isReviewMode, role]);

    useEffect(() => {
        loadAssessment();
    }, [loadAssessment]);

    useEffect(() => {
        if (isReviewMode || completed || !meeting?.startedAt) {
            return undefined;
        }

        const calculateRemainingTime = () => {
            const startedAt = parseUtcDateTime(meeting.startedAt)?.getTime();

            if (startedAt == null) {
                setRemainingSeconds(0);
                return 0;
            }

            const deadline =
                startedAt + ASSESSMENT_DURATION_SECONDS * 1000;

            const remaining = Math.max(
                Math.ceil((deadline - Date.now()) / 1000),
                0
            );

            setRemainingSeconds(remaining);
            return remaining;
        };

        const initialRemaining = calculateRemainingTime();

        if (initialRemaining <= 0) return undefined;

        const timer = window.setInterval(() => {
            const remaining = calculateRemainingTime();

            if (remaining <= 0) {
                window.clearInterval(timer);
            }
        }, 1000);

        return () => window.clearInterval(timer);
    }, [meeting?.startedAt, completed, isReviewMode]);

    const handleRatingSelect = (rating) => {
        if (saving || submitting || completed || remainingSeconds <= 0) {
            return;
        }

        setSelectedRating(rating);
        setError("");
    };

    const handleSaveAndNext = async () => {
        if (!currentQuestion) return;

        if (!selectedRating) {
            setError("Please select Yes or No before continuing.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            const response = await screeningService.saveTechnicalRating(
                meetingId,
                currentQuestion.questionOrder,
                selectedRating
            );

            setAssessment(response);
            setAnsweredQuestions(response?.answeredQuestions || 0);
            setTotalQuestions(response?.totalQuestions || 0);
            setCurrentQuestion(response?.currentQuestion || null);
            setSelectedRating("");

            if (response?.status === "COMPLETED") {
                setCompleted(true);
            }
        } catch (err) {
            console.error("Technical Rating Error:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to save the rating."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleSubmitAssessment = async () => {
        if (submitting || completed) return;

        try {
            setSubmitting(true);
            setError("");

            const response =
                await screeningService.submitTechnicalScreening(meetingId);

            setAssessment(response);
            setCurrentQuestion(null);
            setAnsweredQuestions(response?.answeredQuestions || 0);
            setTotalQuestions(response?.totalQuestions || 0);

            const assessmentCompleted = response?.status === "COMPLETED";
            setCompleted(assessmentCompleted);

            if (
                assessmentCompleted &&
                (role === "TRAINER" || role === "PROJECT_COORDINATOR") &&
                !response?.trainerCommunicationAssessment?.completed
            ) {
                setCommunicationModalOpen(true);
            }
        } catch (err) {
            console.error("Technical Assessment Submit Error:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to submit the technical assessment."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleBackToMeetings = () => {
        if (role === "PROJECT_COORDINATOR") {
            navigate("/project-coordinator/my-meetings");
            return;
        }

        if (isCounsellorRole(role)) {
            navigate("/COUNSELLOR/my-meetings");
            return;
        }

        if (role === "ADMIN") {
            navigate("/admin/my-meetings");
            return;
        }

        navigate("/trainer/my-meetings");
    };

    const currentArea = currentQuestion?.area || "";
    const currentDifficulty = currentQuestion?.difficulty || "";

    const currentAreaIndex = AREA_ORDER.findIndex(
        (area) => area.id === currentArea
    );

    const allAreasCompleted = assessment?.allAreasCompleted === true;
    const timerLow = remainingSeconds <= 180;

    // Communication assessment review panel.
    const renderCommunicationAssessment = (
        assessmentData,
        title,
        subtitle
    ) => {
        const isExpanded = expandedCommunication === title;
        const isCompleted = assessmentData?.completed === true;

        const ratings = assessmentData?.ratings || {};
        const ratingEntries = Object.entries(ratings);

        return (
            <div className="communication-review-panel">
                <button
                    type="button"
                    className={`communication-review-panel-header ${
                        isExpanded ? "expanded" : ""
                    }`}
                    onClick={() =>
                        setExpandedCommunication(isExpanded ? null : title)
                    }
                >
                    <div className="communication-review-panel-heading">
                        <div className="communication-review-icon">
                            {String(title || "").charAt(0)}
                        </div>

                        <div>
                            <strong>{title}</strong>
                            <span>{subtitle}</span>
                        </div>
                    </div>

                    <div className="communication-review-panel-right">
                        <span
                            className={
                                isCompleted
                                    ? "communication-completed-badge"
                                    : "communication-pending-badge"
                            }
                        >
                            {isCompleted ? "Completed" : "Pending"}
                        </span>

                        <span
                            className={`communication-expand-icon ${
                                isExpanded ? "expanded" : ""
                            }`}
                        >
                            ▾
                        </span>
                    </div>
                </button>

                {isExpanded && (
                    <div className="communication-review-panel-body">
                        {isCompleted ? (
                            <>
                                <div className="communication-review-grid">
                                    {ratingEntries.map(([key, value]) => (
                                        <div
                                            className="communication-review-item"
                                            key={key}
                                        >
                                            <span>
                                                {communicationLabel(key)}
                                            </span>

                                            <strong>
                                                {formatResult(value)}
                                            </strong>
                                        </div>
                                    ))}
                                </div>

                                <div className="communication-review-feedback">
                                    <div className="communication-feedback-label">
                                        FEEDBACK
                                    </div>

                                    <p>
                                        {assessmentData?.feedback ||
                                            "No feedback provided."}
                                    </p>
                                </div>
                            </>
                        ) : (
                            <div className="communication-pending-message">
                                <strong>
                                    Communication assessment not submitted yet.
                                </strong>

                                <p>
                                    This section will display the ratings and
                                    feedback after the assigned reviewer
                                    submits the assessment.
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    // Technical assessment review mode.
    const renderReviewMode = () => {
        if (!assessment) return null;

        // Added by Srishti Nigam | 04-Dec-2026 - role-wise communication feedback (PC own, Counsellor own, Team Lead / Admin both).
        const isPc = role === "PROJECT_COORDINATOR";
        const isCounsellorOnly = role === "COUNSELLOR";
        const seesAllCommunication =
            role === "COUNSELLOR_TEAM_LEAD" ||
            role === "ADMIN" ||
            role === "MANAGEMENT" ||
            role === "SUPER_ADMIN";

        const showPcCommunication = isPc || seesAllCommunication;
        const showCounsellorCommunication =
            isCounsellorOnly || seesAllCommunication;

        return (
            <div className="technical-assessment-page">
                <div className="technical-review-container">
                    <div className="technical-review-header">
                        <div>
                            <div className="technical-review-eyebrow">
                                TECHNICAL ASSESSMENT
                            </div>

                            <h1>Technical Assessment Result</h1>

                            <p>
                                Completed technical assessment available for
                                review.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="technical-review-back-button"
                            // Added by Srishti Nigam | 08-Dec-2026 - Back goes to the exact page / remark modal the user came from;
                            // if the page was opened directly (no history), fall back to My Meetings.
                            onClick={() =>
                                window.history.state?.idx > 0
                                    ? navigate(-1)
                                    : handleBackToMeetings()
                            }
                        >
                            Back
                        </button>
                    </div>

                    <div className="technical-review-summary">
                        <div className="technical-review-summary-card">
                            <span>Assessment Status</span>

                            <strong className="status-completed">
                                {formatResult(assessment.status)}
                            </strong>
                        </div>

                        <div className="technical-review-summary-card">
                            <span>Overall Result</span>

                            <strong
                                className={`result-word result-${String(
                                    assessment.result || ""
                                ).toLowerCase()}`}
                            >
                                {formatResult(assessment.result) || "-"}
                            </strong>
                        </div>

                        <div className="technical-review-summary-card">
                            <span>Average Rating</span>

                            <strong
                                className={`result-word result-${String(
                                    assessment.result || ""
                                ).toLowerCase()}`}
                            >
                                {formatResult(assessment.result) || "-"}
                            </strong>
                        </div>
                    </div>

                    {/* Project Coordinator: Area-wise result */}
                    {role === "PROJECT_COORDINATOR" && (
                        <section className="technical-review-section">
                            <div className="technical-review-section-header">
                                <div>
                                    <span>AREA-WISE RESULT</span>
                                    <h2>Technical Performance by Area</h2>
                                </div>
                            </div>

                            <div className="technical-area-result-table">
                                <div className="technical-area-result-row technical-area-result-header">
                                    <div>AREA</div>
                                    <div>LEVEL</div>
                                    <div>PERFORMANCE</div>
                                </div>

                                {(assessment.areaResults || []).map((area) => {
                                    const level = formatDifficulty(
                                        area.levelReached
                                    );

                                    const result = formatResult(area.result);

                                    return (
                                        <div
                                            className="technical-area-result-row"
                                            key={area.area}
                                        >
                                            <div className="technical-area-result-name">
                                                {areaLabel(area.area)}
                                            </div>

                                            <div>
                                                {level ? (
                                                    <span
                                                        className={`technical-level-pill level-${String(
                                                            area.levelReached || ""
                                                        ).toLowerCase()}`}
                                                    >
                                                        {level}
                                                    </span>
                                                ) : (
                                                    <span className="technical-level-pill level-none">
                                                        —
                                                    </span>
                                                )}
                                            </div>

                                            <div className="technical-area-performance">
                                                <span
                                                    className={`technical-performance-pill performance-${String(
                                                        area.result || ""
                                                    ).toLowerCase()}`}
                                                >
                                                    {result || "—"}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* Communication assessments (role-wise visibility)
                        PC -> own only | Counsellor -> own only | Team Lead / Admin -> both */}
                    {(showPcCommunication || showCounsellorCommunication) && (
                        <section className="technical-review-section">
                            <div className="technical-review-section-header">
                                <div>
                                    <span>COMMUNICATION & BEHAVIOUR</span>
                                    <h2>Communication Assessments</h2>
                                </div>
                            </div>

                            <div className="communication-review-panels">
                                {showPcCommunication &&
                                    assessment.trainerCommunicationAssessment &&
                                    renderCommunicationAssessment(
                                        assessment.trainerCommunicationAssessment,
                                        "Project Coordinator Communication Assessment"
                                    )}

                                {showCounsellorCommunication &&
                                    assessment.counsellorCommunicationAssessment &&
                                    renderCommunicationAssessment(
                                        assessment.counsellorCommunicationAssessment,
                                        "Counsellor Communication Assessment"
                                    )}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        );
    };

    // Completed assessment and pending trainer communication modal.
    if (
        completed &&
        (role === "TRAINER" || role === "PROJECT_COORDINATOR")
    ) {
        return (
            <>
                {renderReviewMode()}

                {communicationModalOpen && (
                    <DayZeroAssessmentModal
                        mode="COMMUNICATION"
                        mandatory
                        meetingId={meetingId}
                        student={{
                            personId: assessment?.personId,
                            studentName: assessment?.studentName
                        }}
                        onClose={() => {
                            if (
                                assessment?.trainerCommunicationAssessment
                                    ?.completed
                            ) {
                                setCommunicationModalOpen(false);
                            }
                        }}
                        onSaved={async () => {
                            await loadAssessment();
                            setCommunicationModalOpen(false);
                        }}
                    />
                )}
            </>
        );
    }

    if (loading) {
        return (
            <div className="assessment-loading-card">
                <div className="assessment-spinner" />
                <h2>Loading technical assessment...</h2>
            </div>
        );
    }

    if (error) {
        return (
            <div className="assessment-error-card">
                <div className="assessment-error-icon">!</div>

                <h2>Unable to load assessment</h2>

                <p>{error}</p>

                <button
                    type="button"
                    className="assessment-primary-btn"
                    onClick={loadAssessment}
                >
                    Try Again
                </button>
            </div>
        );
    }

    if (isReviewMode) {
        return renderReviewMode();
    }

    return (
        <div className="technical-assessment-page">
            <div className="technical-assessment-container">
                <section className="assessment-heading">
                    <div>
                        <button
                            type="button"
                            className="assessment-back-button"
                            onClick={handleBackToMeetings}
                        >
                            ← Back
                        </button>

                        <div className="assessment-eyebrow">
                            TECHNICAL SCREEN
                        </div>

                        <h1>Adaptive Technical Assessment</h1>
                    </div>
                </section>

                {error && (
                    <div className="assessment-inline-error">
                        <span>!</span>
                        {error}
                    </div>
                )}

                {!completed && (
                    <>
                        <section className="technical-area-rail">
                            {AREA_ORDER.map((area, index) => {
                                const active = currentArea === area.id;
                                const completedArea =
                                    currentAreaIndex > index;
                                const upcomingArea =
                                    currentAreaIndex < index;

                                return (
                                    <div
                                        key={area.id}
                                        className={`technical-area-card ${
                                            active
                                                ? "active"
                                                : completedArea
                                                    ? "completed"
                                                    : upcomingArea
                                                        ? "upcoming"
                                                        : ""
                                        }`}
                                    >
                                        <div className="technical-area-title">
                                            {area.label}
                                        </div>

                                        <div
                                            className={`technical-area-status ${
                                                active
                                                    ? "current"
                                                    : completedArea
                                                        ? "completed-status"
                                                        : ""
                                            }`}
                                        >
                                            {active
                                                ? "Current area"
                                                : completedArea
                                                    ? "Completed"
                                                    : "Upcoming"}
                                        </div>
                                    </div>
                                );
                            })}
                        </section>

                        {currentQuestion ? (
                            <section className="question-card">
                                <div className="question-meta">
                                    <div className="question-tags">
                                        <span className="question-number">
                                            Question{" "}
                                            {currentQuestion.questionOrder}
                                        </span>

                                        <span className="question-area-tag">
                                            {currentQuestion.area}
                                        </span>

                                        <span
                                            className={`question-difficulty-tag difficulty-${String(
                                                currentDifficulty
                                            ).toLowerCase()}`}
                                        >
                                            {formatDifficulty(
                                                currentDifficulty
                                            )}
                                        </span>
                                    </div>

                                    <div className="question-meta-right">
                                        <div
                                            className={`compact-assessment-timer ${
                                                timerLow ? "timer-low" : ""
                                            }`}
                                        >
                                            <span className="compact-timer-dot" />
                                            <span>
                                                {formatTime(remainingSeconds)}
                                            </span>
                                            <small>LEFT</small>
                                        </div>

                                        <span className="question-thread">
                                            {currentQuestion.thread}
                                        </span>
                                    </div>
                                </div>

                                <div className="question-content">
                                    <div className="question-label">
                                        TECHNICAL QUESTION
                                    </div>

                                    <h2>
                                        {currentQuestion.questionText}
                                    </h2>
                                </div>

                                <div className="rating-section">
                                    <div className="rating-heading">
                                        <div>
                                            <h3>
                                                Did the candidate answer
                                                correctly?
                                            </h3>

                                            <p>
                                                Select Yes if the answer was
                                                correct, otherwise select No.
                                            </p>
                                        </div>

                                        <span className="rating-required">
                                            Required
                                        </span>
                                    </div>

                                    <div className="rating-options">
                                        {RATING_OPTIONS.map((option) => {
                                            const selected =
                                                selectedRating ===
                                                option.value;

                                            return (
                                                <label
                                                    key={option.value}
                                                    className={`rating-option rating-option-${option.tone} ${
                                                        selected
                                                            ? "selected"
                                                            : ""
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="technical-rating"
                                                        value={option.value}
                                                        checked={selected}
                                                        onChange={() =>
                                                            handleRatingSelect(
                                                                option.value
                                                            )
                                                        }
                                                        disabled={
                                                            saving ||
                                                            submitting ||
                                                            remainingSeconds <= 0
                                                        }
                                                    />

                                                    <span className="rating-check">
                                                        {selected ? "✓" : ""}
                                                    </span>

                                                    <span className="rating-option-content">
                                                        <span className="rating-option-title">
                                                            {option.label}
                                                        </span>
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>

                                    <div className="question-footer">
                                        <span className="selection-hint">
                                            {selectedRating
                                                ? `Selected: ${
                                                    RATING_OPTIONS.find(
                                                        (item) =>
                                                            item.value ===
                                                            selectedRating
                                                    )?.label
                                                }`
                                                : "Select Yes or No to continue"}
                                        </span>

                                        <button
                                            type="button"
                                            className="save-next-button"
                                            onClick={handleSaveAndNext}
                                            disabled={
                                                !selectedRating ||
                                                saving ||
                                                submitting ||
                                                remainingSeconds <= 0
                                            }
                                        >
                                            {saving
                                                ? "Saving..."
                                                : "Save & Next"}

                                            {!saving && <span>→</span>}
                                        </button>
                                    </div>
                                </div>
                            </section>
                        ) : allAreasCompleted ? (
                            <section className="assessment-submit-card">
                                <div className="result-heading">
                                    <div className="assessment-eyebrow">
                                        ALL AREAS COMPLETED
                                    </div>

                                    <h2>
                                        Technical Assessment Ready to Submit
                                    </h2>

                                    <p>
                                        Frontend, Java, Spring and AWS have all
                                        been completed. Review the assessment
                                        summary and submit the final technical
                                        assessment.
                                    </p>
                                </div>

                                <div className="result-stat-grid">
                                    <div className="result-stat">
                                        <span>Questions</span>
                                        <strong>{totalQuestions}</strong>
                                    </div>

                                    <div className="result-stat">
                                        <span>Rated</span>
                                        <strong>{answeredQuestions}</strong>
                                    </div>

                                    <div className="result-stat">
                                        <span>Yes Answers</span>
                                        <strong>
                                            {countYesAnswers(assessment)}
                                        </strong>
                                    </div>
                                </div>

                                <div className="result-status">
                                    <span>Current Result</span>

                                    <strong>
                                        {formatResult(assessment?.result) ||
                                            "Pending submission"}
                                    </strong>
                                </div>

                                <div className="result-actions">
                                    <button
                                        type="button"
                                        className="save-next-button"
                                        onClick={handleSubmitAssessment}
                                        disabled={
                                            submitting ||
                                            remainingSeconds <= 0
                                        }
                                    >
                                        {submitting
                                            ? "Submitting..."
                                            : "Submit Assessment"}

                                        {!submitting && <span>→</span>}
                                    </button>
                                </div>
                            </section>
                        ) : (
                            <section className="question-card empty-question-card">
                                <div className="empty-question-icon">
                                    ✓
                                </div>

                                <h2>Preparing the next question</h2>

                                <p>
                                    The next technical question will be
                                    selected automatically based on the
                                    candidate's rating.
                                </p>
                            </section>
                        )}
                    </>
                )}

                {completed && (
                    <section className="assessment-result-card">
                        <div className="result-success-icon">✓</div>

                        <div className="result-heading">
                            <div className="assessment-eyebrow">
                                ASSESSMENT COMPLETED
                            </div>

                            <h2>Technical Assessment Completed</h2>

                            <p>
                                Frontend, Java, Spring and AWS technical
                                screening has been completed successfully.
                            </p>
                        </div>

                        <div className="result-stat-grid">
                            <div className="result-stat">
                                <span>Questions</span>

                                <strong>
                                    {assessment?.totalQuestions ??
                                        totalQuestions}
                                </strong>
                            </div>

                            <div className="result-stat">
                                <span>Rated</span>

                                <strong>
                                    {assessment?.answeredQuestions ??
                                        answeredQuestions}
                                </strong>
                            </div>

                            <div className="result-stat">
                                <span>Yes Answers</span>

                                <strong>
                                    {countYesAnswers(assessment)}
                                </strong>
                            </div>
                        </div>

                        <div className="result-status">
                            <span>Overall Result</span>

                            <strong>
                                {formatResult(assessment?.result)}
                            </strong>
                        </div>

                        <div className="result-actions">
                            <button
                                type="button"
                                className="assessment-secondary-btn"
                                onClick={handleBackToMeetings}
                            >
                                Back to My Meetings
                            </button>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
