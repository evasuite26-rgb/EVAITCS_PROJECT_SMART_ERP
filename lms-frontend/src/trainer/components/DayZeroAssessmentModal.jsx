import React, { useEffect, useState } from "react";
import trainerService from "../services/trainerService";
import screeningService from "../../student/services/screeningService";
import { useToast } from "../../shared/components/ToastContext";

const RATING_OPTIONS = [
    { value: "", label: "Select Rating" },
    { value: "POOR", label: "Poor" },
    { value: "FAIR", label: "Fair" },
    { value: "GOOD", label: "Good" },
    { value: "EXCELLENT", label: "Excellent" }
];

const ASSESSMENT_PARAMETERS = [
    { key: "COMMUNICATION", label: "Communication" },
    { key: "CONFIDENCE_COMPOSURE", label: "Confidence & Composure" },
    { key: "INTERACTION_ENGAGEMENT", label: "Interaction & Engagement" },
    { key: "STRUCTURED_THINKING", label: "Structured Thinking" },
    { key: "LISTENING_UNDERSTANDING", label: "Listening & Understanding" },
    { key: "PROFESSIONALISM_ATTITUDE", label: "Professionalism & Attitude" },
    { key: "ENTHUSIASM_INTEREST", label: "Enthusiasm / Interest" },
    { key: "HANDLING_I_DONT_KNOW", label: 'Handling "I Don\'t Know"' },
    { key: "PERSONALITY", label: "Personality" }
];

const TOTAL_QUESTIONS = ASSESSMENT_PARAMETERS.length + 1;
const MIN_FEEDBACK_LENGTH = 150;
const MAX_FEEDBACK_LENGTH = 1000;

const INITIAL_FORM = {
    ...Object.fromEntries(
        ASSESSMENT_PARAMETERS.map((parameter) => [parameter.key, ""])
    ),
    trainerFeedback: ""
};

const getRatingColor = (value) => {
    switch (value) {
        case "POOR":
            return "#dc2626";
        case "FAIR":
            return "#ea580c";
        case "GOOD":
            return "#2563eb";
        case "EXCELLENT":
            return "#16a34a";
        default:
            return "#64748b";
    }
};

const shuffleParameters = () => {
    const shuffled = [...ASSESSMENT_PARAMETERS];

    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const randomIndex = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[randomIndex]] = [
            shuffled[randomIndex],
            shuffled[i]
        ];
    }

    return shuffled;
};

function RatingRadioGroup({
                              value,
                              onChange,
                              disabled = false
                          }) {
    return (
        <div
            role="radiogroup"
            aria-label="Assessment rating"
            style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                flexWrap: "wrap"
            }}
        >
            {RATING_OPTIONS
                .filter((option) => option.value)
                .map((option) => {
                    const isSelected =
                        option.value === value;

                    const ratingColor =
                        getRatingColor(option.value);

                    return (
                        <label
                            key={option.value}
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                cursor: disabled
                                    ? "not-allowed"
                                    : "pointer",
                                fontSize: "13px",
                                fontWeight: isSelected
                                    ? "700"
                                    : "600",
                                color: ratingColor,
                                whiteSpace: "nowrap",
                                opacity:
                                    disabled && !isSelected
                                        ? 0.72
                                        : 1
                            }}
                        >
                            <input
                                type="radio"
                                name="assessment-rating"
                                value={option.value}
                                checked={isSelected}
                                onChange={() =>
                                    onChange(option.value)
                                }
                                disabled={disabled}
                                required={!disabled}
                                style={{
                                    width: "16px",
                                    height: "16px",
                                    margin: 0,
                                    accentColor: ratingColor,
                                    cursor: disabled
                                        ? "not-allowed"
                                        : "pointer"
                                }}
                            />

                            <span>{option.label}</span>
                        </label>
                    );
                })}
        </div>
    );
}

export default function DayZeroAssessmentModal({
                                                   student,
                                                   onClose,
                                                   onSaved,
                                                   mode = "DAY_ZERO",
                                                   meetingId = null,
                                                   mandatory = false,
                                                   viewOnly = false
                                               }) {
    const { showToast } = useToast();

    const isCommunicationMode =
        mode === "COMMUNICATION";

    const [form, setForm] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [viewMode, setViewMode] = useState(viewOnly);
    const [assessmentOrder, setAssessmentOrder] =
        useState([]);
    const [currentStep, setCurrentStep] =
        useState(0);

    useEffect(() => {
        if (!student && !meetingId) {
            return;
        }

        setAssessmentOrder(
            isCommunicationMode
                ? [...ASSESSMENT_PARAMETERS]
                : shuffleParameters()
        );

        setCurrentStep(0);
        setForm({ ...INITIAL_FORM });
        setViewMode(viewOnly);
    }, [
        student,
        meetingId,
        isCommunicationMode,
        viewOnly
    ]);

    useEffect(() => {
        if (!student && !meetingId) {
            return;
        }

        let mounted = true;

        const loadAssessment = async () => {
            setLoading(true);

            try {
                let response;

                if (isCommunicationMode) {
                    if (meetingId) {
                        response =
                            await screeningService.getCommunicationAssessment(
                                meetingId
                            );
                    } else if (student?.personId) {
                        response =
                            await screeningService.getCounsellorCommunicationAssessment(
                                student.personId
                            );
                    } else {
                        throw new Error(
                            "Student or meeting information is required."
                        );
                    }

                    if (!mounted) {
                        return;
                    }

                    const data = response;
                    const ratings =
                        data?.ratings || {};

                    const communicationForm = {
                        ...INITIAL_FORM,
                        COMMUNICATION:
                            ratings.COMMUNICATION || "",
                        CONFIDENCE_COMPOSURE:
                            ratings.CONFIDENCE_COMPOSURE || "",
                        INTERACTION_ENGAGEMENT:
                            ratings.INTERACTION_ENGAGEMENT || "",
                        STRUCTURED_THINKING:
                            ratings.STRUCTURED_THINKING || "",
                        LISTENING_UNDERSTANDING:
                            ratings.LISTENING_UNDERSTANDING || "",
                        PROFESSIONALISM_ATTITUDE:
                            ratings.PROFESSIONALISM_ATTITUDE || "",
                        ENTHUSIASM_INTEREST:
                            ratings.ENTHUSIASM_INTEREST || "",
                        HANDLING_I_DONT_KNOW:
                            ratings.HANDLING_I_DONT_KNOW || "",
                        PERSONALITY:
                            ratings.PERSONALITY || "",
                        trainerFeedback:
                            data?.feedback || ""
                    };

                    setForm(communicationForm);

                    setViewMode(
                        viewOnly ||
                        Boolean(data?.completed)
                    );

                    setCurrentStep(0);

                    return;
                }

                if (!student?.studentBatchId) {
                    return;
                }

                response =
                    await trainerService.getDayZeroAssessment(
                        student.studentBatchId
                    );

                if (!mounted) {
                    return;
                }

                if (response?.data) {
                    const data = response.data;

                    const savedRatings = data.ratings || {};
                    const restoredForm = { ...INITIAL_FORM, trainerFeedback: data.trainerFeedback || "" };
                    ASSESSMENT_PARAMETERS.forEach((parameter) => {
                        restoredForm[parameter.key] = savedRatings[parameter.key] || "";
                    });
                    setForm(restoredForm);

                    setViewMode(true);
                    setCurrentStep(0);
                } else {
                    setForm({
                        ...INITIAL_FORM
                    });

                    setViewMode(viewOnly);
                }
            } catch (error) {
                if (
                    error?.response?.status === 404
                ) {
                    if (mounted) {
                        setForm({
                            ...INITIAL_FORM
                        });

                        setViewMode(viewOnly);
                    }
                } else {
                    console.error(
                        "Failed to load assessment:",
                        error
                    );

                    if (mounted) {
                        showToast(
                            isCommunicationMode
                                ? "We couldn't load the communication assessment. Please try again."
                                : "We couldn't load the Day Zero assessment. Please try again.",
                            "error"
                        );
                    }
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadAssessment();

        return () => {
            mounted = false;
        };
    }, [
        student,
        meetingId,
        isCommunicationMode,
        showToast,
        viewOnly
    ]);

    const handleRatingChange = (
        field,
        value
    ) => {
        setForm((previous) => ({
            ...previous,
            [field]: value
        }));
    };

    const currentParameter =
        assessmentOrder[currentStep];

    const isFeedbackStep =
        currentStep === assessmentOrder.length;

    const feedbackLength =
        form.trainerFeedback?.length || 0;

    const handleNext = () => {
        if (!currentParameter) {
            return;
        }

        if (!form[currentParameter.key]) {
            showToast(
                `Please select a rating for ${currentParameter.label} before continuing.`,
                "error"
            );

            return;
        }

        setCurrentStep(
            (previous) => previous + 1
        );
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(
                (previous) =>
                    previous - 1
            );
        }
    };

    const handleFeedbackChange = (event) => {
        const value = event.target.value;

        if (value.length > MAX_FEEDBACK_LENGTH) {
            return;
        }

        setForm((previous) => ({
            ...previous,
            trainerFeedback: value
        }));
    };

    const handleSave = async () => {
        const missingParameter =
            ASSESSMENT_PARAMETERS.find(
                (parameter) =>
                    !form[parameter.key]
            );

        if (missingParameter) {
            showToast(
                `Please complete the ${missingParameter.label} assessment before submitting.`,
                "error"
            );

            return;
        }

        if (
            !isCommunicationMode &&
            !student?.studentBatchId
        ) {
            showToast(
                "We couldn't identify the selected student. Please close the window and try again.",
                "error"
            );

            return;
        }

        if (
            isCommunicationMode &&
            !meetingId &&
            !student?.personId
        ) {
            showToast(
                "Student or meeting information is missing. Please close the window and try again.",
                "error"
            );

            return;
        }

        const trimmedFeedback =
            form.trainerFeedback.trim();

        if (
            trimmedFeedback.length <
            MIN_FEEDBACK_LENGTH
        ) {
            showToast(
                `Feedback must contain at least ${MIN_FEEDBACK_LENGTH} characters.`,
                "error"
            );

            return;
        }

        if (
            trimmedFeedback.length >
            MAX_FEEDBACK_LENGTH
        ) {
            showToast(
                `Feedback cannot exceed ${MAX_FEEDBACK_LENGTH} characters.`,
                "error"
            );

            return;
        }

        setSaving(true);

        try {
            if (isCommunicationMode) {
                const ratings = {
                    COMMUNICATION:
                    form.COMMUNICATION,
                    CONFIDENCE_COMPOSURE:
                    form.CONFIDENCE_COMPOSURE,
                    INTERACTION_ENGAGEMENT:
                    form.INTERACTION_ENGAGEMENT,
                    STRUCTURED_THINKING:
                    form.STRUCTURED_THINKING,
                    LISTENING_UNDERSTANDING:
                    form.LISTENING_UNDERSTANDING,
                    PROFESSIONALISM_ATTITUDE:
                    form.PROFESSIONALISM_ATTITUDE,
                    ENTHUSIASM_INTEREST:
                    form.ENTHUSIASM_INTEREST,
                    HANDLING_I_DONT_KNOW:
                    form.HANDLING_I_DONT_KNOW,
                    PERSONALITY:
                    form.PERSONALITY
                };

                const payload = {
                    ratings,
                    feedback:
                    trimmedFeedback
                };

                if (meetingId) {
                    await screeningService.submitCommunicationAssessment(
                        meetingId,
                        payload
                    );
                } else if (student?.personId) {
                    await screeningService.submitCounsellorCommunicationAssessment(
                        student.personId,
                        payload
                    );
                } else {
                    throw new Error(
                        "Student or meeting information is required."
                    );
                }

                showToast(
                    "Communication assessment has been submitted successfully.",
                    "success"
                );
            } else {
                const ratings = {};
                ASSESSMENT_PARAMETERS.forEach((parameter) => {
                    ratings[parameter.key] = form[parameter.key];
                });
                const payload = {
                    studentBatchId: student.studentBatchId,
                    ratings,
                    trainerFeedback: trimmedFeedback
                };

                await trainerService.saveDayZeroAssessment(
                    payload
                );

                showToast(
                    "Day Zero assessment has been saved successfully.",
                    "success"
                );
            }

            if (onSaved) {
                await onSaved();
            }

            onClose();
        } catch (error) {
            console.error(
                "Failed to save assessment:",
                error
            );

            const message =
                error?.response?.data?.message ||
                (
                    isCommunicationMode
                        ? "We couldn't save the communication assessment. Please try again."
                        : "We couldn't save the Day Zero assessment. Please try again."
                );

            showToast(
                message,
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    if (!student && !meetingId) {
        return null;
    }

    const assessmentTitle =
        isCommunicationMode
            ? "Communication Assessment"
            : "Day Zero Assessment";

    const assessmentDescription =
        isCommunicationMode
            ? "Record the student's communication and interaction assessment."
            : "Record the student's first trainer interaction assessment.";

    return (
        <div
            className="day-zero-modal-overlay"
            onMouseDown={(event) => {
                if (
                    !mandatory &&
                    event.target ===
                    event.currentTarget &&
                    !saving
                ) {
                    onClose();
                }
            }}
        >
            <div
                className="day-zero-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="day-zero-modal-title"
                style={{
                    width: "620px",
                    maxWidth: "85vw",
                    height: "86vh",
                    maxHeight: "86vh",
                    boxSizing: "border-box",
                    overflow: "hidden"
                }}
            >
                <div
                    className="day-zero-modal-header"
                    style={{
                        padding:
                            "16px 24px 13px"
                    }}
                >
                    <div>
                        <h2
                            id="day-zero-modal-title"
                            style={{
                                margin: 0,
                                fontSize: "20px",
                                lineHeight: "1.3"
                            }}
                        >
                            {assessmentTitle}
                        </h2>

                        <p
                            style={{
                                margin:
                                    "4px 0 0",
                                fontSize: "12px"
                            }}
                        >
                            {assessmentDescription}
                        </p>
                    </div>

                    {!mandatory && (
                        <button
                            type="button"
                            className="day-zero-modal-close"
                            onClick={onClose}
                            disabled={saving}
                            aria-label="Close"
                        >
                            ×
                        </button>
                    )}
                </div>

                <div
                    className="day-zero-modal-body"
                    style={{
                        overflowY: "auto",
                        padding:
                            "14px 24px 18px",
                        boxSizing: "border-box"
                    }}
                >
                    {loading ? (
                        <div className="day-zero-loading">
                            Loading assessment...
                        </div>
                    ) : (
                        <>
                            {student && (
                                <div
                                    className="day-zero-field"
                                    style={{
                                        marginBottom:
                                            "14px"
                                    }}
                                >
                                    <label
                                        style={{
                                            display:
                                                "block",
                                            fontSize:
                                                "13px",
                                            fontWeight:
                                                "700",
                                            color:
                                                "#334155",
                                            marginBottom:
                                                "6px"
                                        }}
                                    >
                                        Student
                                    </label>

                                    <div
                                        className="day-zero-readonly-field"
                                        style={{
                                            backgroundColor:
                                                "#f8fafc",
                                            border:
                                                "1px solid #dbe3ef",
                                            borderRadius:
                                                "8px",
                                            padding:
                                                "9px 12px",
                                            color:
                                                "#334155",
                                            fontWeight:
                                                "600",
                                            fontSize:
                                                "14px"
                                        }}
                                    >
                                        {student.studentName ||
                                            "N/A"}
                                    </div>
                                </div>
                            )}

                            <div
                                style={{
                                    marginTop:
                                        "6px",
                                    marginBottom:
                                        "20px",
                                    paddingBottom:
                                        "8px",
                                    borderBottom:
                                        "1px solid #e2e8f0"
                                }}
                            >
                                <h3
                                    style={{
                                        margin: 0,
                                        fontSize:
                                            "15px",
                                        fontWeight:
                                            "700",
                                        color:
                                            "#1e293b"
                                    }}
                                >
                                    {isCommunicationMode
                                        ? "Communication Assessment"
                                        : "Technical Assessment"}
                                </h3>
                            </div>

                            {!viewMode &&
                                assessmentOrder.length >
                                0 &&
                                currentParameter && (
                                    <>
                                        <div
                                            style={{
                                                display:
                                                    "flex",
                                                justifyContent:
                                                    "space-between",
                                                alignItems:
                                                    "center",
                                                marginBottom:
                                                    "18px"
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    fontWeight:
                                                        "600",
                                                    color:
                                                        "#64748b"
                                                }}
                                            >
                                                Question{" "}
                                                {currentStep +
                                                    1}{" "}
                                                of{" "}
                                                {TOTAL_QUESTIONS}
                                            </span>

                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    color:
                                                        "#94a3b8"
                                                }}
                                            >
                                                Assess the student carefully
                                            </span>
                                        </div>

                                        <div
                                            className="day-zero-field"
                                            style={{
                                                display:
                                                    "flex",
                                                flexDirection:
                                                    "row",
                                                alignItems:
                                                    "center",
                                                justifyContent:
                                                    "center",
                                                gap:
                                                    "18px",
                                                minHeight:
                                                    "90px",
                                                padding:
                                                    "18px 10px"
                                            }}
                                        >
                                            <label
                                                style={{
                                                    margin: 0,
                                                    fontWeight:
                                                        "700",
                                                    fontSize:
                                                        "15px",
                                                    color:
                                                        "#334155",
                                                    textAlign:
                                                        "right"
                                                }}
                                            >
                                                {
                                                    currentParameter.label
                                                }


                                            </label>

                                            <RatingRadioGroup
                                                value={
                                                    form[
                                                        currentParameter
                                                            .key
                                                        ]
                                                }
                                                onChange={(
                                                    value
                                                ) =>
                                                    handleRatingChange(
                                                        currentParameter.key,
                                                        value
                                                    )
                                                }
                                                disabled={
                                                    saving
                                                }
                                            />
                                        </div>
                                    </>
                                )}

                            {!viewMode &&
                                isFeedbackStep && (
                                    <div
                                        style={{
                                            display:
                                                "flex",
                                            flexDirection:
                                                "column",
                                            gap:
                                                "12px"
                                        }}
                                    >
                                        <div
                                            style={{
                                                display:
                                                    "flex",
                                                justifyContent:
                                                    "space-between",
                                                alignItems:
                                                    "center",
                                                marginBottom:
                                                    "8px"
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    fontWeight:
                                                        "600",
                                                    color:
                                                        "#64748b"
                                                }}
                                            >
                                                Question 10 of 10
                                            </span>

                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    color:
                                                        "#94a3b8"
                                                }}
                                            >
                                                Final feedback
                                            </span>
                                        </div>

                                        <div
                                            className="day-zero-field"
                                            style={{
                                                padding:
                                                    "16px"
                                            }}
                                        >
                                            <label
                                                htmlFor="assessment-feedback"
                                                style={{
                                                    display:
                                                        "block",
                                                    fontSize:
                                                        "15px",
                                                    fontWeight:
                                                        "700",
                                                    color:
                                                        "#334155",
                                                    marginBottom:
                                                        "8px"
                                                }}
                                            >
                                                {isCommunicationMode
                                                    ? "Feedback"
                                                    : "Trainer Feedback"}


                                            </label>

                                            <textarea
                                                id="assessment-feedback"
                                                value={
                                                    form.trainerFeedback
                                                }
                                                onChange={
                                                    handleFeedbackChange
                                                }
                                                placeholder={
                                                    isCommunicationMode
                                                        ? "Enter your observations about the student's communication, behaviour and overall interaction..."
                                                        : "Enter your observations about the student's first interaction..."
                                                }
                                                rows={5}
                                                maxLength={
                                                    MAX_FEEDBACK_LENGTH
                                                }
                                                disabled={
                                                    saving
                                                }
                                                style={{
                                                    width:
                                                        "100%",
                                                    height:
                                                        "110px",
                                                    minHeight:
                                                        "110px",
                                                    maxHeight:
                                                        "110px",
                                                    padding:
                                                        "10px 12px",
                                                    borderRadius:
                                                        "8px",
                                                    border:
                                                        "1px solid #cbd5e1",
                                                    resize:
                                                        "none",
                                                    overflowY:
                                                        "auto",
                                                    fontSize:
                                                        "13px",
                                                    lineHeight:
                                                        "1.45",
                                                    boxSizing:
                                                        "border-box",
                                                    outline:
                                                        "none",
                                                    fontFamily:
                                                        "inherit",
                                                    backgroundColor:
                                                        "#ffffff",
                                                    color:
                                                        "#334155"
                                                }}
                                            />

                                            <div
                                                style={{
                                                    display:
                                                        "flex",
                                                    justifyContent:
                                                        "space-between",
                                                    alignItems:
                                                        "center",
                                                    marginTop:
                                                        "6px",
                                                    fontSize:
                                                        "11px"
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        color:
                                                            feedbackLength <
                                                            MIN_FEEDBACK_LENGTH
                                                                ? "#dc2626"
                                                                : "#16a34a"
                                                    }}
                                                >
                                                    Minimum{" "}
                                                    {MIN_FEEDBACK_LENGTH}{" "}
                                                    characters
                                                </span>

                                                <span
                                                    style={{
                                                        color:
                                                            "#64748b",
                                                        fontWeight:
                                                            "600"
                                                    }}
                                                >
                                                    {feedbackLength} /{" "}
                                                    {MAX_FEEDBACK_LENGTH}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                            {viewMode &&
                                !isFeedbackStep &&
                                currentParameter && (
                                    <>
                                        <div
                                            style={{
                                                display:
                                                    "flex",
                                                justifyContent:
                                                    "space-between",
                                                alignItems:
                                                    "center",
                                                marginBottom:
                                                    "18px"
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    fontWeight:
                                                        "600",
                                                    color:
                                                        "#64748b"
                                                }}
                                            >
                                                Question{" "}
                                                {currentStep +
                                                    1}{" "}
                                                of{" "}
                                                {TOTAL_QUESTIONS}
                                            </span>

                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    color:
                                                        "#94a3b8"
                                                }}
                                            >
                                                Assessment result
                                            </span>
                                        </div>

                                        <div
                                            style={{
                                                display:
                                                    "flex",
                                                flexDirection:
                                                    "row",
                                                alignItems:
                                                    "center",
                                                justifyContent:
                                                    "center",
                                                gap:
                                                    "18px",
                                                minHeight:
                                                    "90px",
                                                padding:
                                                    "18px 10px",
                                                marginBottom:
                                                    "18px"
                                            }}
                                        >
                                            <label
                                                style={{
                                                    margin: 0,
                                                    fontWeight:
                                                        "700",
                                                    fontSize:
                                                        "15px",
                                                    color:
                                                        "#334155",
                                                    textAlign:
                                                        "right"
                                                }}
                                            >
                                                {
                                                    currentParameter.label
                                                }
                                            </label>

                                            <RatingRadioGroup
                                                value={
                                                    form[
                                                        currentParameter
                                                            .key
                                                        ]
                                                }
                                                onChange={() => {}}
                                                disabled
                                            />
                                        </div>
                                    </>
                                )}

                            {viewMode &&
                                isFeedbackStep && (
                                    <div
                                        style={{
                                            display:
                                                "flex",
                                            flexDirection:
                                                "column",
                                            gap:
                                                "12px"
                                        }}
                                    >
                                        <div
                                            style={{
                                                display:
                                                    "flex",
                                                justifyContent:
                                                    "space-between",
                                                alignItems:
                                                    "center",
                                                marginBottom:
                                                    "8px"
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    fontWeight:
                                                        "600",
                                                    color:
                                                        "#64748b"
                                                }}
                                            >
                                                Question 10 of 10
                                            </span>

                                            <span
                                                style={{
                                                    fontSize:
                                                        "12px",
                                                    color:
                                                        "#94a3b8"
                                                }}
                                            >
                                                Final feedback
                                            </span>
                                        </div>

                                        <div
                                            className="day-zero-field"
                                            style={{
                                                padding:
                                                    "16px"
                                            }}
                                        >
                                            <label
                                                style={{
                                                    display:
                                                        "block",
                                                    fontSize:
                                                        "15px",
                                                    fontWeight:
                                                        "700",
                                                    color:
                                                        "#334155",
                                                    marginBottom:
                                                        "8px"
                                                }}
                                            >
                                                {isCommunicationMode
                                                    ? "Feedback"
                                                    : "Trainer Feedback"}
                                            </label>

                                            <div
                                                style={{
                                                    width:
                                                        "100%",
                                                    marginTop:"-10px",
                                                    height:
                                                        "110px",
                                                    minHeight:
                                                        "110px",
                                                    maxHeight:
                                                        "110px",
                                                    padding:
                                                        "10px 12px",
                                                    borderRadius:
                                                        "8px",
                                                    border:
                                                        "1px solid #dbe3ef",
                                                    boxSizing:
                                                        "border-box",
                                                    backgroundColor:
                                                        "#f8fafc",
                                                    color:
                                                        "#334155",
                                                    fontSize:
                                                        "13px",
                                                    lineHeight:
                                                        "1.45",
                                                    whiteSpace:
                                                        "pre-wrap",
                                                    overflowY:
                                                        "auto",
                                                    overflowX:
                                                        "hidden"
                                                }}
                                            >
                                                {form.trainerFeedback ||
                                                    "No feedback provided."}
                                            </div>

                                            <div
                                                style={{
                                                    display:
                                                        "flex",
                                                    justifyContent:
                                                        "flex-end",
                                                    marginTop:
                                                        "6px",
                                                    fontSize:
                                                        "11px",
                                                    color:
                                                        "#64748b",
                                                    fontWeight:
                                                        "600"
                                                }}
                                            >
                                                {feedbackLength} /{" "}
                                                {MAX_FEEDBACK_LENGTH}
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                marginTop:
                                                    "2px",
                                                padding:
                                                    "9px 12px",
                                                borderRadius:
                                                    "7px",
                                                backgroundColor:
                                                    "#eff6ff",
                                                border:
                                                    "1px solid #bfdbfe",
                                                color:
                                                    "#1e40af",
                                                fontSize:
                                                    "12px"
                                            }}
                                        >
                                            This{" "}
                                            {isCommunicationMode
                                                ? "communication assessment"
                                                : "Day Zero assessment"}{" "}
                                            has already been submitted for this student.
                                        </div>
                                    </div>
                                )}
                        </>
                    )}
                </div>

                <div
                    className="day-zero-modal-footer"
                    style={{
                        padding:
                            "12px 24px 16px",
                        display:
                            "flex",
                        justifyContent:
                            "flex-end",
                        gap:
                            "12px"
                    }}
                >
                    {!mandatory && (
                        <button
                            type="button"
                            className="day-zero-btn day-zero-btn-secondary"
                            onClick={onClose}
                            disabled={saving}
                        >
                            {viewMode
                                ? "Close"
                                : "Cancel"}
                        </button>
                    )}

                    {!viewMode &&
                        !loading &&
                        assessmentOrder.length >
                        0 && (
                            <div
                                style={{
                                    display:
                                        "flex",
                                    gap:
                                        "8px"
                                }}
                            >
                                {currentStep >
                                    0 && (
                                        <button
                                            type="button"
                                            className="day-zero-btn day-zero-btn-secondary"
                                            onClick={
                                                handleBack
                                            }
                                            disabled={
                                                saving
                                            }
                                        >
                                            ← Back
                                        </button>
                                    )}

                                {!isFeedbackStep ? (
                                    <button
                                        type="button"
                                        className="day-zero-btn day-zero-btn-primary"
                                        onClick={
                                            handleNext
                                        }
                                        disabled={
                                            saving
                                        }
                                    >
                                        Next →
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="day-zero-btn day-zero-btn-primary"
                                        onClick={
                                            handleSave
                                        }
                                        disabled={
                                            saving ||
                                            feedbackLength <
                                            MIN_FEEDBACK_LENGTH
                                        }
                                    >
                                        {saving
                                            ? "Saving..."
                                            : "Submit Assessment"}
                                    </button>
                                )}
                            </div>
                        )}

                    {viewMode && (
                        <div
                            style={{
                                display:
                                    "flex",
                                gap:
                                    "8px"
                            }}
                        >
                            {currentStep >
                                0 && (
                                    <button
                                        type="button"
                                        className="day-zero-btn day-zero-btn-secondary"
                                        onClick={
                                            handleBack
                                        }
                                    >
                                        ← Back
                                    </button>
                                )}

                            {currentStep <
                                assessmentOrder.length && (
                                    <button
                                        type="button"
                                        className="day-zero-btn day-zero-btn-primary"
                                        onClick={() =>
                                            setCurrentStep(
                                                (previous) =>
                                                    previous +
                                                    1
                                            )
                                        }
                                    >
                                        Next →
                                    </button>
                                )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}