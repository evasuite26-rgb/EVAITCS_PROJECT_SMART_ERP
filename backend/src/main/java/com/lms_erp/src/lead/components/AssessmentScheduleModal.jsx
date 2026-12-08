import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    FiArrowLeft,
    FiCalendar,
    FiClock
} from "react-icons/fi";
import { useToast } from "../../shared/components/ToastContext";
import PageTitle from "../../shared/components/PageTitle";
import { getBatchDetails } from "../../batch/services/batchService";
import meetingService from "../../shared/services/meetingService";
import "../styles/assessmentScheduling.css";

const ALLOWED_DAYS = new Set([0, 1, 2, 6]);
const MONDAY_TUESDAY_START = "08:00";
const MONDAY_TUESDAY_END = "10:00";

const createEmptySchedule = () => ({
    preferredDate: "",
    preferredTime: "",
    status: "NOT_SCHEDULED",
    saving: false
});

const getUtcWeekday = (dateValue) => {
    if (!dateValue) return null;

    const date = new Date(`${String(dateValue).slice(0, 10)}T00:00:00Z`);

    return Number.isNaN(date.getTime())
        ? null
        : date.getUTCDay();
};
function AssessmentSchedulingPage() {
    const { batchId } = useParams();
    const [searchParams] = useSearchParams();
    const assessmentWeek = Number(
        searchParams.get("assessmentWeek") || 1
    );

    const navigate = useNavigate();
    const { showToast } = useToast();

    const [batch, setBatch] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [selectedTrainerId, setSelectedTrainerId] = useState("");
    const [schedules, setSchedules] = useState({});
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);

                const [
                    batchResponse,
                    participantResponse,
                    meetingsResponse
                ] = await Promise.all([
                    getBatchDetails(batchId),

                    meetingService.getParticipants("ITA"),

                    // =====================================================
                    // NEW ADDED BY SRISHTI
                    // Load existing assessment meetings so counsellor
                    // can see SCHEDULED / ACCEPTED / REJECTED status
                    // along with the original date and time.
                    // =====================================================
                    meetingService.getMyMeetings()
                ]);

                const batchData = batchResponse?.data;

                setBatch(batchData);

                setParticipants(
                    participantResponse?.data || []
                );

                const initialSchedules = {};

                /*
                 * First create empty schedule for every student.
                 */
                (batchData?.students || []).forEach((student) => {

                    initialSchedules[student.personId] =
                        createEmptySchedule();

                });

                /*
                 * =====================================================
                 * NEW ADDED BY SRISHTI
                 *
                 * Restore already-created assessment meetings.
                 *
                 * This prevents date/time/status from disappearing
                 * after page refresh.
                 * =====================================================
                 */

                const existingMeetings =
                    Array.isArray(meetingsResponse?.data)
                        ? meetingsResponse.data
                        : [];

                const assessmentMeetings =
                    existingMeetings.filter(
                        (meeting) =>
                            meeting?.meetingType === "BATCH_ASSESSMENT"
                            &&
                            Number(meeting?.batchId) === Number(batchId)
                            &&
                            Number(meeting?.assessmentWeek) ===
                            Number(assessmentWeek)
                    );

                assessmentMeetings.forEach((meeting) => {

                    if (!meeting?.studentPersonId) {
                        return;
                    }

                    const scheduledAt =
                        meeting.scheduledAt;

                    let preferredDate = "";
                    let preferredTime = "";

                    if (scheduledAt) {

                        /*
                         * Backend LocalDateTime normally comes as:
                         *
                         * 2026-09-23T14:30:00
                         */

                        const dateTime =
                            String(scheduledAt);

                        if (dateTime.includes("T")) {

                            const [
                                datePart,
                                timePart
                            ] = dateTime.split("T");

                            preferredDate =
                                datePart || "";

                            preferredTime =
                                timePart
                                    ? timePart.substring(0, 5)
                                    : "";
                        }
                    }

                    initialSchedules[
                        meeting.studentPersonId
                        ] = {

                        preferredDate,

                        preferredTime,

                        /*
                         * =================================================
                         * IMPORTANT
                         * Preserve actual backend status:
                         *
                         * SCHEDULED
                         * ACCEPTED
                         * REJECTED
                         * =================================================
                         */
                        status:
                            meeting.status ||
                            "NOT_SCHEDULED",

                        saving: false,

                        /*
                         * Keep meeting id so frontend knows this is
                         * an existing request.
                         */
                        meetingId:
                        meeting.meetingId,

                        /*
                         * Keep trainer information.
                         */
                        participantPersonId:
                        meeting.participantPersonId,

                        participantName:
                        meeting.participantName
                    };
                });

                setSchedules(initialSchedules);

            } catch (error) {

                console.error(
                    "Failed to load assessment scheduling data:",
                    error
                );

                showToast(
                    "Unable to load assessment scheduling data.",
                    "error"
                );

            } finally {

                setLoading(false);

            }
        };

        loadData();

    }, [
        batchId,
        assessmentWeek,
        showToast
    ]);

    const students = useMemo(
        () => (
            Array.isArray(batch?.students)
                ? batch.students
                : []
        ),
        [batch]
    );

    const updateSchedule = (
        studentId,
        field,
        value
    ) => {
        setSchedules((previous) => ({
            ...previous,
            [studentId]: {
                ...(previous[studentId] ||
                    createEmptySchedule()),
                [field]: value
            }
        }));
    };

    const validateDate = (dateValue) => {
        if (!dateValue) return true;

      return ALLOWED_DAYS.has(getUtcWeekday(dateValue));
    };

    const validateTime = (
        dateValue,
        timeValue
    ) => {
        if (!dateValue || !timeValue) return true;

        const day = getUtcWeekday(dateValue);

        if (day !== 1 && day !== 2) {
            return true;
        }

        return (
            timeValue >= MONDAY_TUESDAY_START &&
            timeValue <= MONDAY_TUESDAY_END
        );
    };

    const handleDateChange = (
        studentId,
        value
    ) => {
        if (!validateDate(value)) {
            showToast(
                "Assessment can only be scheduled on Saturday, Sunday, Monday or Tuesday.",
                "error"
            );
            return;
        }

        updateSchedule(
            studentId,
            "preferredDate",
            value
        );
    };

    const handleTimeChange = (
        studentId,
        value
    ) => {
        const dateValue =
            schedules[studentId]?.preferredDate;

        if (!validateTime(
            dateValue,
            value
        )) {
            showToast(
                "Monday and Tuesday timings must be between 08:00 AM and 10:00 AM.",
                "error"
            );
            return;
        }

        updateSchedule(
            studentId,
            "preferredTime",
            value
        );
    };

    const handleSchedule = async (student) => {

        const schedule =
            schedules[student.personId];

        if (!schedule?.preferredDate) {

            showToast(
                `Select assessment date for ${student.studentName}.`,
                "error"
            );

            return;
        }

        if (!schedule?.preferredTime) {

            showToast(
                `Select assessment time for ${student.studentName}.`,
                "error"
            );

            return;
        }

        if (!selectedTrainerId) {

            showToast(
                "Select a trainer for this batch before scheduling students.",
                "error"
            );

            return;
        }

        if (
            !validateDate(
                schedule.preferredDate
            ) ||
            !validateTime(
                schedule.preferredDate,
                schedule.preferredTime
            )
        ) {

            showToast(
                `Invalid assessment slot for ${student.studentName}.`,
                "error"
            );

            return;
        }

        try {

            updateSchedule(
                student.personId,
                "saving",
                true
            );

            const scheduledAt =
                `${schedule.preferredDate}T${schedule.preferredTime}:00`;

            const request = {

                batchId: Number(batchId),

                assessmentWeek,

                studentPersonId:
                student.personId,

                meetingType:
                    "BATCH_ASSESSMENT",

                participantType:
                    "ITA",

                participantPersonId:
                    Number(selectedTrainerId),

                scheduledAt
            };

            const response =
                await meetingService.scheduleAssessment(
                    Number(batchId),
                    assessmentWeek,
                    request
                );

            /*
             * =========================================================
             * NEW ADDED BY SRISHTI
             *
             * Use backend response to preserve meeting information.
             * =========================================================
             */

            const savedMeeting =
                response?.data;

            updateSchedule(
                student.personId,
                "status",
                savedMeeting?.status || "SCHEDULED"
            );

            updateSchedule(
                student.personId,
                "meetingId",
                savedMeeting?.meetingId
            );

            updateSchedule(
                student.personId,
                "participantPersonId",
                savedMeeting?.participantPersonId
            );

            showToast(
                `Assessment request sent for ${student.studentName}.`,
                "success"
            );

        } catch (error) {

            console.error(
                "Failed to schedule assessment:",
                error
            );

            const message =
                error?.response?.data?.message ||
                "Failed to schedule assessment.";

            showToast(
                message,
                "error"
            );

        } finally {

            updateSchedule(
                student.personId,
                "saving",
                false
            );

        }
    };

    if (loading) {
        return (
            <div className="assessment-scheduling-page">
                <div className="assessment-page-card assessment-loading">
                    Loading assessment scheduling...
                </div>
            </div>
        );
    }

    if (!batch) {
        return (
            <div className="assessment-scheduling-page">
                <div className="assessment-page-card assessment-loading">
                    <h2>Batch Not Found</h2>

                    <button
                        type="button"
                        className="assessment-secondary-btn"
                        onClick={() => navigate(-1)}
                    >
                        <FiArrowLeft size={15} />
                        Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="assessment-scheduling-page">
            <div className="assessment-page-card">

                <div className="assessment-page-header">
                    <div>
                        <PageTitle
                            title="Assessment Scheduling"
                        />

                        <p className="assessment-page-subtitle">
                            Schedule assessment slots for Batch{" "}
                            {batch.batchCode || batch.batchId}
                            {" "}— Week {assessmentWeek}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="assessment-secondary-btn"
                        onClick={() => navigate(-1)}
                    >
                        <FiArrowLeft size={15} />
                        Back
                    </button>
                </div>

                <div className="assessment-batch-summary">
                    <div>
                        <span>Batch ID</span>
                        <strong>
                            {batch.batchId}
                        </strong>
                    </div>

                    <div>
                        <span>Batch Code</span>
                        <strong>
                            {batch.batchCode || "-"}
                        </strong>
                    </div>

                    <div>
                        <span>Batch Name</span>
                        <strong>
                            {batch.batchName || "-"}
                        </strong>
                    </div>

                    <div>
                        <span>Assessment Week</span>
                        <strong>
                            Week {assessmentWeek}
                        </strong>
                    </div>
                </div>

                <div className="assessment-trainer-selector">
                    <div>
                        <label htmlFor="assessment-trainer">Assessment Trainer</label>
                        <p>
                            Select one trainer. The selected trainer will receive the assessment request for all students in this batch.
                        </p>
                    </div>

                    <select
                        id="assessment-trainer"
                        value={selectedTrainerId}
                        onChange={(event) =>
                            setSelectedTrainerId(event.target.value)
                        }
                    >
                        <option value="">Select Trainer</option>
                        {participants.map((participant) => (
                            <option
                                key={participant.personId}
                                value={participant.personId}
                            >
                                {participant.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="assessment-rules-box">
                    <div>
                        <FiCalendar size={17} />
                        <span>
                            Allowed days: Saturday, Sunday,
                            Monday and Tuesday
                        </span>
                    </div>

                    <div>
                        <FiClock size={17} />
                        <span>
                            Monday & Tuesday: 08:00 AM – 10:00 AM
                        </span>
                    </div>

                    <div>
                        <FiClock size={17} />
                        <span>
                            Saturday & Sunday: preferred time
                        </span>
                    </div>
                </div>

                <div className="assessment-student-section">
                    <div className="assessment-section-title-row">
                        <div>
                            <h2>
                                Batch Students
                            </h2>

                            <p>
                                Select the trainer once, then schedule each student's date and time separately.
                            </p>
                        </div>

                        <span className="assessment-count-chip">
                            {students.length} Students
                        </span>
                    </div>

                    {students.length === 0 ? (
                        <div className="assessment-empty-students">
                            No students are assigned to this batch.
                        </div>
                    ) : (
                        <div className="assessment-table-wrapper">
                            <table className="assessment-student-table">
                                <thead>
                                <tr>
                                    <th>Student Name</th>
                                    <th>Date</th>
                                    <th>Time</th>
                                    <th>Action</th>
                                </tr>
                                </thead>
                                <tbody>
                                {students.map((student) => {
                                    const schedule =
                                        schedules[student.personId] ||
                                        createEmptySchedule();

                                    const status = schedule.status || "NOT_SCHEDULED";
                                    const isPending = status === "SCHEDULED";
                                    const isAccepted = status === "ACCEPTED";
                                    const isRejected = status === "REJECTED";

                                    return (
                                        <tr key={student.personId}>
                                            <td className="assessment-student-name">
                                                {student.studentName || "N/A"}
                                            </td>

                                            <td>
                                                <input
                                                    type="date"
                                                    value={schedule.preferredDate || ""}
                                                    min={new Date().toISOString().slice(0, 10)}
                                                    disabled={
                                                        isPending ||
                                                        isAccepted ||
                                                        schedule.saving
                                                    }
                                                    onChange={(event) =>
                                                        handleDateChange(
                                                            student.personId,
                                                            event.target.value
                                                        )
                                                    }
                                                />
                                            </td>

                                            <td>
                                                <input
                                                    type="time"
                                                    value={schedule.preferredTime || ""}
                                                    min={
                                                        schedule.preferredDate &&
                                                        [1, 2].includes(
                                                           getUtcWeekday(schedule.preferredDate)
                                                        )
                                                            ? MONDAY_TUESDAY_START
                                                            : undefined
                                                    }
                                                    max={
                                                        schedule.preferredDate &&
                                                        [1, 2].includes(
                                                          getUtcWeekday(schedule.preferredDate)
                                                        )
                                                            ? MONDAY_TUESDAY_END
                                                            : undefined
                                                    }
                                                    disabled={
                                                        isPending ||
                                                        isAccepted ||
                                                        schedule.saving
                                                    }
                                                    onChange={(event) =>
                                                        handleTimeChange(
                                                            student.personId,
                                                            event.target.value
                                                        )
                                                    }
                                                />
                                            </td>

                                            <td>
                                                {isPending && (
                                                    <span className="assessment-status-chip scheduled">
                                Pending
                            </span>
                                                )}

                                                {isAccepted && (
                                                    <span className="assessment-status-chip accepted">
                                Accepted
                            </span>
                                                )}

                                                {isRejected && (
                                                    <button
                                                        type="button"
                                                        className="assessment-primary-btn"
                                                        disabled={schedule.saving}
                                                        onClick={() =>
                                                            handleSchedule(student)
                                                        }
                                                    >
                                                        {schedule.saving
                                                            ? "Rescheduling..."
                                                            : "Reschedule"}
                                                    </button>
                                                )}

                                                {status === "NOT_SCHEDULED" && (
                                                    <button
                                                        type="button"
                                                        className="assessment-primary-btn"
                                                        disabled={schedule.saving}
                                                        onClick={() =>
                                                            handleSchedule(student)
                                                        }
                                                    >
                                                        {schedule.saving
                                                            ? "Scheduling..."
                                                            : "Schedule"}
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="assessment-page-footer">
                    <button
                        type="button"
                        className="assessment-secondary-btn"
                        onClick={() => navigate(-1)}
                    >
                        Cancel
                    </button>
                </div>

            </div>
        </div>
    );
}

export default AssessmentSchedulingPage;