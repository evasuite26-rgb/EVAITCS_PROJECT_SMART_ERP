import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FiCalendar, FiClock, FiUser } from "react-icons/fi";
import meetingService from "../../shared/services/meetingService";
import studentAssessmentService from "../../student/services/studentAssessmentService";
import { STUDENT_ASSESSMENT_STATUS, normalizeStudentAssessmentStatus } from "../../student/constants/studentAssessmentStatus";
import trainerService from "../../trainer/services/trainerService";

import {
    parseUtcDateTime,
    formatUtcDate,
    formatUtcDateTime
} from "../../shared/utils/formatDate";
import "../../shared/styles/sidebar.css";
import "../style/trainer-assessments.css";
import "../style/assessment-modal.css";

export default function TrainerAssessmentsPage() {
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [processingMeetingId, setProcessingMeetingId] = useState(null);
    const [actionMessage, setActionMessage] = useState("");
    const [currentTime, setCurrentTime] = useState(Date.now());
    const [startingMeetingId, setStartingMeetingId] = useState(null);
    const [activeAssessment, setActiveAssessment] = useState(null);
    const [assessmentTopics, setAssessmentTopics] = useState([]);
    const [assessmentValues, setAssessmentValues] = useState({});
    const [assessmentLoading, setAssessmentLoading] = useState(false);
    const [assessmentSaving, setAssessmentSaving] = useState(false);
    const [assessmentError, setAssessmentError] = useState("");

    // UI labels only.
    // Backend values remain:
    // FAIL, BEGINNER, INTERMEDIATE, ADVANCED
    const performanceLabels = {
        FAIL: "Poor",
        BEGINNER: "Beginner",
        INTERMEDIATE: "Intermediate",
        ADVANCED: "Advanced",
    };

    // Keep the assessment strictly as an in-screen modal.
    useEffect(() => {
        if (!activeAssessment) {
            return undefined;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [activeAssessment]);

    const handleAccept = async (meeting) => {
        if (!meeting?.meetingId) {
            return;
        }

        try {
            setProcessingMeetingId(meeting.meetingId);
            setError("");
            setActionMessage("");

            const response = await meetingService.respondToAssessment(
                meeting.meetingId,
                "ACCEPTED"
            );

            const acceptedMeeting = response?.data;

            setMeetings((previous) =>
                previous.map((item) =>
                    item.meetingId === meeting.meetingId
                        ? {
                            ...item,
                            ...(acceptedMeeting || {}),
                            status: "ACCEPTED",
                        }
                        : item
                )
            );

            setActionMessage(
                `Assessment request for ${
                    meeting.studentName || "student"
                } accepted.`
            );
        } catch (error) {
            console.error("Accept assessment error:", error);

            setActionMessage("");

            setError(
                error?.response?.data?.message ||
                "Unable to accept the assessment request."
            );
        } finally {
            setProcessingMeetingId(null);
        }
    };

    const handleOpenExistingAssessment = async (meeting) => {
        if (!meeting?.meetingId) {
            return;
        }

        const evaluatorPersonId = Number(
            localStorage.getItem("personId")
        );

        if (!evaluatorPersonId) {
            setError("External Trainer person id was not found.");
            return;
        }

        try {
            setStartingMeetingId(meeting.meetingId);
            setAssessmentLoading(true);
            setAssessmentError("");
            setError("");

            const assessment =
                await studentAssessmentService.startExternalTrainerAssessment(
                    meeting.meetingId,
                    evaluatorPersonId
                );

            await openStartedAssessment(
                meeting,
                assessment
            );
        } catch (err) {
            console.error(
                "Open existing assessment error:",
                err
            );

            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to open the assessment."
            );
        } finally {
            setStartingMeetingId(null);
            setAssessmentLoading(false);
        }
    };

    const handleReject = async (meeting) => {
        if (!meeting?.meetingId) {
            return;
        }

        try {
            setProcessingMeetingId(meeting.meetingId);
            setError("");
            setActionMessage("");

            await meetingService.respondToAssessment(
                meeting.meetingId,
                "REJECTED"
            );

            setMeetings((previous) =>
                previous.filter(
                    (item) => item.meetingId !== meeting.meetingId
                )
            );

            setActionMessage(
                `Assessment request for ${
                    meeting.studentName || "student"
                } rejected.`
            );
        } catch (error) {
            console.error("Reject assessment error:", error);

            setActionMessage("");

            setError(
                error?.response?.data?.message ||
                "Unable to reject the assessment request."
            );
        } finally {
            setProcessingMeetingId(null);
        }
    };

    const loadAssessments = async () => {
        try {
            setLoading(true);
            setError("");
            setActionMessage("");

            const meetingResponse =
                await meetingService.getAssignedAssessmentRequests();

            const data = Array.isArray(meetingResponse?.data)
                ? meetingResponse.data
                : [];

            const assessmentMeetings = data.filter(
                (meeting) =>
                    meeting?.meetingType === "BATCH_ASSESSMENT" &&
                    // Added by Srishti Nigam - 24 Nov 2026 - COMPLETED assessments are
                    // removed from this list (student row / whole batch card disappears).
                    (meeting?.status === "SCHEDULED" ||
                        meeting?.status === "ACCEPTED" ||
                        meeting?.status === "IN_PROGRESS")
            );

            setMeetings(assessmentMeetings);
        } catch (err) {
            console.error(
                "External Trainer assessments error:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Unable to load assessment requests."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAssessments();
    }, []);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);

        return () => window.clearInterval(timer);
    }, []);

    const getStartAllowed = (meeting) => {
        if (!meeting?.scheduledAt || meeting.status !== "ACCEPTED") {
            return false;
        }

        const scheduledTime =
            parseUtcDateTime(meeting.scheduledAt)?.getTime();

        if (scheduledTime == null) return false;

        return currentTime >= scheduledTime - 15 * 60 * 1000;
    };

    const getAssessmentWindow = (assessmentWeek) => {
        if (assessmentWeek === 3) {
            return { start: 1, end: 3 };
        }

        if (assessmentWeek === 5) {
            return { start: 4, end: 5 };
        }

        if (assessmentWeek === 7) {
            return { start: 6, end: 7 };
        }

        if (assessmentWeek === 9) {
            return { start: 8, end: 9 };
        }

        if (assessmentWeek === 11) {
            return { start: 1, end: 11 };
        }

        if (assessmentWeek === 12) {
            return { start: 1, end: 12 };
        }

        return { start: 1, end: assessmentWeek };
    };

    const openStartedAssessment = async (
        meeting,
        assessmentResponse
    ) => {
        const window = getAssessmentWindow(
            Number(meeting.assessmentWeek)
        );

        // Open assessment panel immediately
        setActiveAssessment({
            meeting,
            assessment: assessmentResponse,
        });

        setAssessmentLoading(true);
        setAssessmentError("");

        try {
            const curriculum =
                await trainerService.getBatchCurriculum(
                    meeting.batchId
                );

            const curriculumTopics = (curriculum?.weeks || [])
                .flatMap((week) =>
                    (week.topics || []).map((topic) => ({
                        ...topic,
                        weekNumber: week.weekNumber,
                    }))
                );

            let topics;

            if (
                normalizeStudentAssessmentStatus(assessmentResponse?.status) === STUDENT_ASSESSMENT_STATUS.COMPLETED &&
                Array.isArray(assessmentResponse?.topics)
            ) {
                const resultIds = new Set(
                    assessmentResponse.topics.map(
                        (result) => Number(result.curriculumTopicId)
                    )
                );

                topics = curriculumTopics.filter((topic) =>
                    resultIds.has(Number(topic.topicId))
                );
            } else if (
                Array.isArray(assessmentResponse?.eligibleTopicIds)
            ) {
                const eligibleIds = new Set(
                    assessmentResponse.eligibleTopicIds.map(Number)
                );

                topics = curriculumTopics.filter((topic) =>
                    eligibleIds.has(Number(topic.topicId))
                );
            } else {
                topics = curriculumTopics.filter(
                    (topic) =>
                        Number(topic.weekNumber) >= window.start &&
                        Number(topic.weekNumber) <= window.end &&
                        topic.completed
                );
            }

            const values = {};

            (assessmentResponse?.topics || []).forEach((result) => {
                values[result.curriculumTopicId] = {
                    performanceLevel:
                        result.performanceLevel || "",
                    comment: result.comment || "",
                };
            });

            topics.forEach((topic) => {
                if (!values[topic.topicId]) {
                    values[topic.topicId] = {
                        performanceLevel: "",
                        comment: "",
                    };
                }
            });

            setAssessmentTopics(topics);
            setAssessmentValues(values);
        } catch (err) {
            console.error(
                "Load assessment curriculum error:",
                err
            );

            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to load assessment topics."
            );
        } finally {
            setAssessmentLoading(false);
        }
    };

    const handleStartAssessment = async (meeting) => {
        if (!meeting?.meetingId || !getStartAllowed(meeting)) {
            return;
        }

        const evaluatorPersonId = Number(
            localStorage.getItem("personId")
        );

        if (!evaluatorPersonId) {
            setError("External Trainer person id was not found.");
            return;
        }

        try {
            setStartingMeetingId(meeting.meetingId);
            setAssessmentLoading(true);
            setAssessmentError("");
            setError("");
            setActionMessage("");

            const assessment =
                await studentAssessmentService.startExternalTrainerAssessment(
                    meeting.meetingId,
                    evaluatorPersonId
                );

            const updatedMeeting = {
                ...meeting,
                status: "IN_PROGRESS",
            };

            setMeetings((previous) =>
                previous.map((item) =>
                    item.meetingId === meeting.meetingId
                        ? updatedMeeting
                        : item
                )
            );

            await openStartedAssessment(
                updatedMeeting,
                assessment
            );
        } catch (err) {
            console.error("Start assessment error:", err);

            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to start this assessment."
            );
        } finally {
            setStartingMeetingId(null);
            setAssessmentLoading(false);
        }
    };

    const handleViewCompletedAssessment = async (meeting) => {
        try {
            setStartingMeetingId(meeting.meetingId);
            setAssessmentLoading(true);
            setAssessmentError("");

            const results = await studentAssessmentService.getVisibleAssessmentResults(
                meeting.studentPersonId,
                meeting.batchId,
                meeting.assessmentWeek
            );
            const completedResult = (Array.isArray(results) ? results : []).find(
                (result) =>
                    String(result?.evaluatorType || "").toUpperCase() === "EXTERNAL_TRAINER" &&
                    normalizeStudentAssessmentStatus(result?.status) === STUDENT_ASSESSMENT_STATUS.COMPLETED
            );
            if (!completedResult) {
                throw new Error("Completed assessment result was not found for this student and assessment week.");
            }
            await openStartedAssessment(meeting, completedResult);
        } catch (err) {
            console.error("View completed assessment error:", err);
            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message ||
                "Unable to load completed assessment result."
            );
        } finally {
            setStartingMeetingId(null);
            setAssessmentLoading(false);
        }
    };

    const updateAssessmentValue = (
        topicId,
        field,
        value
    ) => {
        setAssessmentValues((previous) => ({
            ...previous,
            [topicId]: {
                ...(previous[topicId] || {}),
                [field]: value,
            },
        }));
    };

    const handleSaveAssessment = async () => {
        if (!activeAssessment?.meeting) {
            return;
        }

        const missing = assessmentTopics.find((topic) => {
            const value = assessmentValues[topic.topicId];

            return (
                !value?.performanceLevel ||
                !value?.comment?.trim()
            );
        });

        if (missing) {
            setAssessmentError(
                `Please complete performance level and comment for ${
                    missing.topicName || "every topic"
                }.`
            );

            return;
        }

        try {
            setAssessmentSaving(true);
            setAssessmentError("");

            const meeting = activeAssessment.meeting;

            const response =
                await studentAssessmentService.saveAssessment({
                    batchId: meeting.batchId,
                    studentPersonId: meeting.studentPersonId,
                    assessmentWeek: meeting.assessmentWeek,
                    evaluatorType: "EXTERNAL_TRAINER",
                    topics: assessmentTopics.map((topic) => ({
                        curriculumTopicId: topic.topicId,
                        performanceLevel:
                        assessmentValues[topic.topicId]
                            .performanceLevel,
                        comment:
                            assessmentValues[topic.topicId]
                                .comment.trim(),
                    })),
                });

            setMeetings((previous) => {
                // Added by Srishti Nigam - 24 Nov 2026 - Assessment is done, so remove this
                // student's row. When the last student of a batch card is removed, the
                // whole batch card disappears automatically.
                return previous.filter(
                    (item) => item.meetingId !== meeting.meetingId
                );
            });

            setActiveAssessment(null);
            setAssessmentTopics([]);
            setAssessmentValues({});

            setActionMessage(
                `Assessment for ${
                    meeting.studentName || "student"
                } completed successfully.`
            );

            return response;
        } catch (err) {
            console.error("Save assessment error:", err);

            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to save the assessment."
            );
        } finally {
            setAssessmentSaving(false);
        }
    };

    const groupedAssessments = useMemo(() => {
        const groups = new Map();

        meetings.forEach((meeting) => {
            const key = `${meeting.batchId}-${meeting.assessmentWeek}`;

            if (!groups.has(key)) {
                groups.set(key, {
                    batchId: meeting.batchId,
                    batchName: meeting.batchName,
                    batchCode: meeting.batchCode,
                    assessmentWeek: meeting.assessmentWeek,
                    students: [],
                });
            }

            const existingGroup = groups.get(key);

            if (!existingGroup.batchName && meeting.batchName) {
                existingGroup.batchName = meeting.batchName;
            }

            if (!existingGroup.batchCode && meeting.batchCode) {
                existingGroup.batchCode = meeting.batchCode;
            }

            existingGroup.students.push(meeting);
        });

        return Array.from(groups.values());
    }, [meetings]);

    return (
        <div className="trainer-assessments-page">
            <div className="trainer-assessments-header">
                <div>
                    <h1>Assessments</h1>
                    <p>
                        View batch assessment requests assigned to you.
                    </p>
                </div>
            </div>

            {actionMessage && (
                <div className="trainer-assessments-success">
                    {actionMessage}
                </div>
            )}

            {!loading && error && (
                <div className="trainer-assessments-error">
                    {error}
                </div>
            )}

            {loading && (
                <div className="trainer-assessments-state">
                    Loading assessment requests...
                </div>
            )}

            {!loading &&
                !error &&
                groupedAssessments.length === 0 && (
                    <div className="trainer-assessments-empty">
                        <FiCalendar size={28} />
                        <h3>No assessment requests</h3>
                        <p>
                            Assessment requests assigned to you will appear
                            here.
                        </p>
                    </div>
                )}

            {!loading &&
                !error &&
                groupedAssessments.length > 0 && (
                    <div className="trainer-assessment-groups">
                        {groupedAssessments.map((group) => (
                            <section
                                className="trainer-assessment-card"
                                key={`${group.batchId}-${group.assessmentWeek}`}
                            >
                                <div className="trainer-assessment-card-header">
                                    <div>
                                        <h2>
                                            Batch:{" "}
                                            {group.batchName ||
                                                group.batchCode ||
                                                `Batch ${group.batchId ?? ""}`}
                                            <small>
                                                Batch ID:{" "}
                                                {group.batchId ?? "N/A"}
                                            </small>
                                        </h2>

                                        <span>
                                            Week {group.assessmentWeek ?? "N/A"}{" "}
                                            Assessment
                                        </span>
                                    </div>

                                    <span className="trainer-assessment-count">
                                        {group.students.length} Student
                                        {group.students.length !== 1
                                            ? "s"
                                            : ""}
                                    </span>
                                </div>

                                <div className="trainer-assessment-table-wrapper">
                                    <table className="trainer-assessment-table">
                                        <thead>
                                        <tr>
                                            <th>Student</th>
                                            <th>Date</th>
                                            <th>Time</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                        </thead>

                                        <tbody>
                                        {group.students.map((meeting) => {
                                            const isProcessing =
                                                processingMeetingId ===
                                                meeting.meetingId;

                                            const isPending =
                                                meeting.status ===
                                                "SCHEDULED";

                                            const isAccepted =
                                                meeting.status ===
                                                "ACCEPTED";

                                            const isCompleted =
                                                meeting.status ===
                                                "COMPLETED";

                                            return (
                                                <tr
                                                    key={
                                                        meeting.meetingId
                                                    }
                                                >
                                                    <td>
                                                        <div className="trainer-assessment-student">
                                                            <FiUser size={16} />
                                                            <span>
                                                                    {meeting.studentName ||
                                                                        "N/A"}
                                                                </span>
                                                        </div>
                                                    </td>

                                                    <td>
                                                        <div className="trainer-assessment-date">
                                                            <FiCalendar
                                                                size={15}
                                                            />
                                                            {formatDate(
                                                                meeting.scheduledAt
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td>
                                                        <div className="trainer-assessment-time">
                                                            <FiClock
                                                                size={15}
                                                            />
                                                            {formatTime(
                                                                meeting.scheduledAt
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td>
                                                            <span
                                                                className={`trainer-assessment-status ${
                                                                    isCompleted
                                                                        ? "completed"
                                                                        : isAccepted
                                                                            ? "accepted"
                                                                            : "pending"
                                                                }`}
                                                            >
                                                                {formatStatus(
                                                                    meeting.status
                                                                )}
                                                            </span>
                                                    </td>

                                                    <td>
                                                        <div className="trainer-assessment-actions">
                                                            {isPending && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        className="trainer-assessment-accept"
                                                                        disabled={
                                                                            isProcessing
                                                                        }
                                                                        onClick={() =>
                                                                            handleAccept(
                                                                                meeting
                                                                            )
                                                                        }
                                                                    >
                                                                        {isProcessing
                                                                            ? "Processing..."
                                                                            : "Accept"}
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="trainer-assessment-reject"
                                                                        disabled={
                                                                            isProcessing
                                                                        }
                                                                        onClick={() =>
                                                                            handleReject(
                                                                                meeting
                                                                            )
                                                                        }
                                                                    >
                                                                        {isProcessing
                                                                            ? "Processing..."
                                                                            : "Reject"}
                                                                    </button>
                                                                </>
                                                            )}

                                                            {isAccepted && (
                                                                <button
                                                                    type="button"
                                                                    className="trainer-assessment-start"
                                                                    disabled={
                                                                        isProcessing ||
                                                                        startingMeetingId ===
                                                                        meeting.meetingId ||
                                                                        !getStartAllowed(
                                                                            meeting
                                                                        )
                                                                    }
                                                                    title={
                                                                        getStartAllowed(
                                                                            meeting
                                                                        )
                                                                            ? "Start assessment"
                                                                            : "Assessment can be started 15 minutes before the scheduled time"
                                                                    }
                                                                    onClick={() =>
                                                                        handleStartAssessment(
                                                                            meeting
                                                                        )
                                                                    }
                                                                >
                                                                    {startingMeetingId ===
                                                                    meeting.meetingId
                                                                        ? "Starting..."
                                                                        : "Start Assessment"}
                                                                </button>
                                                            )}

                                                            {meeting.status ===
                                                                "IN_PROGRESS" && (
                                                                    <button
                                                                        type="button"
                                                                        className="trainer-assessment-start"
                                                                        disabled={
                                                                            startingMeetingId ===
                                                                            meeting.meetingId
                                                                        }
                                                                        onClick={() =>
                                                                            handleOpenExistingAssessment(
                                                                                meeting
                                                                            )
                                                                        }
                                                                    >
                                                                        {startingMeetingId ===
                                                                        meeting.meetingId
                                                                            ? "Opening..."
                                                                            : "Open Assessment"}
                                                                    </button>
                                                                )}

                                                            {isCompleted && (
                                                                <div className="trainer-assessment-completed-action">
                                                                    <span>Completed</span>
                                                                    <button
                                                                        type="button"
                                                                        className="trainer-assessment-start"
                                                                        disabled={startingMeetingId === meeting.meetingId}
                                                                        onClick={() => handleViewCompletedAssessment(meeting)}
                                                                    >
                                                                        {startingMeetingId === meeting.meetingId ? "Loading..." : "View Result"}
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        ))}
                    </div>
                )}



            {activeAssessment &&
                createPortal(
                    <div
                        className="trainer-student-assessment-modal-overlay"
                        role="dialog"
                        aria-modal="true"
                        onMouseDown={(event) => {
                            if (
                                event.target === event.currentTarget &&
                                !assessmentSaving
                            ) {
                                setActiveAssessment(null);
                            }
                        }}
                    >
                        <section className="trainer-student-assessment-panel">
                            <div className="trainer-student-assessment-header">
                                <div>
                                    <span className="assessment-panel-eyebrow">
                                        Student Assessment
                                    </span>

                                    <h2>
                                        {activeAssessment.meeting
                                                .studentName ||
                                            "Student"}
                                    </h2>

                                    <p>
                                        Week{" "}
                                        {
                                            activeAssessment.meeting
                                                .assessmentWeek
                                        }{" "}
                                        Assessment
                                    </p>
                                    {normalizeStudentAssessmentStatus(activeAssessment.assessment?.status) === STUDENT_ASSESSMENT_STATUS.COMPLETED && (
                                        <div className="assessment-result-summary">
                                            <strong>
                                                Assessment average: {activeAssessment.assessment?.assessmentAverage == null
                                                ? "—"
                                                : `${Number(activeAssessment.assessment.assessmentAverage).toFixed(2)} / 10`}
                                            </strong>
                                            <span data-level={String(activeAssessment.assessment?.assessmentPerformanceLevel || "").toLowerCase()}>
                                                Student performance: {activeAssessment.assessment?.assessmentPerformanceLevel || "—"}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    className="assessment-close-btn"
                                    disabled={assessmentSaving}
                                    onClick={() =>
                                        setActiveAssessment(null)
                                    }
                                >
                                    Close
                                </button>
                            </div>

                            {assessmentError && (
                                <div className="trainer-assessment-error-inline">
                                    {assessmentError}
                                </div>
                            )}

                            {assessmentLoading ? (
                                <div className="trainer-assessments-state">
                                    Loading assessment topics...
                                </div>
                            ) : (
                                <>
                                    <div className="student-assessment-topic-table-wrapper">
                                        <div className="student-assessment-topic-table">
                                            <div className="student-assessment-topic-row student-assessment-topic-header">
                                                <span>Topic</span>
                                                <span>Performance</span>
                                                <span>Comment</span>
                                            </div>

                                            {assessmentTopics.map(
                                                (topic) => {
                                                    const value =
                                                        assessmentValues[
                                                            topic.topicId
                                                            ] || {};

                                                    return (
                                                        <div
                                                            className="student-assessment-topic-row"
                                                            key={
                                                                topic.topicId
                                                            }
                                                        >
                                                            <div className="student-assessment-topic-name">
                                                                <strong>
                                                                    {
                                                                        topic.topicName
                                                                    }
                                                                </strong>

                                                                <small>
                                                                    Week{" "}
                                                                    {
                                                                        topic.weekNumber
                                                                    }
                                                                </small>
                                                            </div>

                                                            <div className="student-assessment-performance">
                                                                {[
                                                                    "FAIL",
                                                                    "BEGINNER",
                                                                    "INTERMEDIATE",
                                                                    "ADVANCED",
                                                                ].map(
                                                                    (
                                                                        level
                                                                    ) => (
                                                                        <label
                                                                            key={level}
                                                                            className={`performance-${level.toLowerCase()}`}
                                                                        >
                                                                            <input
                                                                                type="radio"
                                                                                name={`performance-${topic.topicId}`}
                                                                                value={
                                                                                    level
                                                                                }
                                                                                checked={
                                                                                    value.performanceLevel ===
                                                                                    level
                                                                                }
                                                                                disabled={
                                                                                    assessmentSaving ||
                                                                                    normalizeStudentAssessmentStatus(activeAssessment.assessment?.status) === STUDENT_ASSESSMENT_STATUS.COMPLETED
                                                                                }
                                                                                onChange={(
                                                                                    event
                                                                                ) =>
                                                                                    updateAssessmentValue(
                                                                                        topic.topicId,
                                                                                        "performanceLevel",
                                                                                        event
                                                                                            .target
                                                                                            .value
                                                                                    )
                                                                                }
                                                                            />

                                                                            <span>
                                                                                {
                                                                                    performanceLabels[
                                                                                        level
                                                                                        ]
                                                                                }
                                                                            </span>
                                                                        </label>
                                                                    )
                                                                )}
                                                            </div>

                                                            <label className="student-assessment-comment student-assessment-comment-field">
                                                                <span>Comment <b>*</b></span>
                                                                <textarea
                                                                    value={value.comment || ""}
                                                                    placeholder="Enter trainer comment"
                                                                    rows={3}
                                                                    required
                                                                    disabled={
                                                                        assessmentSaving ||
                                                                        normalizeStudentAssessmentStatus(activeAssessment.assessment?.status) === STUDENT_ASSESSMENT_STATUS.COMPLETED
                                                                    }
                                                                    onChange={(event) =>
                                                                        updateAssessmentValue(
                                                                            topic.topicId,
                                                                            "comment",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                />
                                                            </label>
                                                        </div>
                                                    );
                                                }
                                            )}
                                        </div>
                                    </div>

                                    {normalizeStudentAssessmentStatus(activeAssessment.assessment?.status) !== STUDENT_ASSESSMENT_STATUS.COMPLETED && (
                                        <div className="student-assessment-submit-row">
                                            <button
                                                type="button"
                                                className="student-assessment-submit"
                                                disabled={assessmentSaving || assessmentTopics.length === 0}
                                                onClick={handleSaveAssessment}
                                            >
                                                {assessmentSaving ? "Submitting..." : "Submit Assessment"}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    </div>,
                    document.body
                )}
        </div>
    );
}


const formatDate = (value) => {
    if (!value) return "N/A";
    return formatUtcDate(value);
};


const formatTime = (value) => {
    if (!value) return "N/A";

    return formatUtcDateTime(value, {
        day: undefined,
        month: undefined,
        year: undefined
    });
};

const formatStatus = (status) => {
    if (!status) {
        return "Pending";
    }

    return status
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
};