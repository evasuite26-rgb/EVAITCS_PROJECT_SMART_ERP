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


/*
 * ============================================================
 * ASSESSMENT SCHEDULING RULES
 * ============================================================
 *
 * Allowed days:
 *
 * Sunday   = 0
 * Monday   = 1
 * Saturday = 6
 *
 * Monday:
 * 08:00 AM - 10:00 AM
 *
 * Saturday & Sunday:
 * Any preferred time
 */

const ALLOWED_DAYS = new Set([
    0, // Sunday
    1, // Monday
    6  // Saturday
]);

const MONDAY_START = "08:00";
const MONDAY_END = "10:00";


const getUtcWeekday = (dateValue) => {
    if (!dateValue) return null;

    const date = new Date(`${String(dateValue).slice(0, 10)}T00:00:00Z`);

    return Number.isNaN(date.getTime())
        ? null
        : date.getUTCDay();
};
const createEmptySchedule = () => ({
    preferredDate: "",
    preferredTime: "",
    status: "NOT_SCHEDULED",
    saving: false
});


function AssessmentSchedulingPage() {

    const { batchId } = useParams();

    const [searchParams] =
        useSearchParams();

    const assessmentWeekParam =
        searchParams.get("assessmentWeek");

    const assessmentWeek =
        Number(assessmentWeekParam);

    const navigate =
        useNavigate();

    const { showToast } =
        useToast();


    const [batch, setBatch] =
        useState(null);

    /*
     * Only External Trainers are used
     * for batch assessments.
     */
    const [participants, setParticipants] =
        useState([]);

    /*
     * External Trainer selected by
     * the counsellor.
     */
    const [selectedTrainerId, setSelectedTrainerId] =
        useState("");

    /*
     * Student-wise assessment schedules.
     */
    const [schedules, setSchedules] =
        useState({});

    const [loading, setLoading] =
        useState(true);

    /*
     * Leave-exception authorization. Only an explicit 403 blocks the
     * page; any other failure leaves the existing behaviour untouched
     * (the backend enforces the rule on every scheduling call anyway).
     */
    const [accessDenied, setAccessDenied] =
        useState(null);

    useEffect(() => {

        if (!batchId || !assessmentWeek) {
            return;
        }

        let cancelled = false;

        meetingService
            .getAssessmentAccess(batchId, assessmentWeek)
            .then(() => {
                if (!cancelled) setAccessDenied(null);
            })
            .catch((error) => {
                if (cancelled) return;

                if (error?.response?.status === 403) {
                    setAccessDenied(
                        error?.response?.data?.detail ||
                        error?.response?.data?.message ||
                        "You are not authorized to schedule this assessment."
                    );
                }
            });

        return () => {
            cancelled = true;
        };

    }, [batchId, assessmentWeek]);


    // ============================================================
    // LOAD DATA
    // ============================================================

    useEffect(() => {

        const loadData = async () => {

            try {

                setLoading(true);


                const [
                    batchResponse,
                    participantResponse,
                    meetingsResponse
                ] = await Promise.all([

                    getBatchDetails(
                        batchId
                    ),

                    /*
                     * Only External Trainers.
                     */
                    meetingService.getParticipants(
                        "EXTERNAL_TRAINER"
                    ),

                    /*
                     * Existing meetings are loaded so
                     * SCHEDULED / ACCEPTED / REJECTED
                     * survives page refresh.
                     */
                    meetingService.getMyMeetings()

                ]);


                const batchData =
                    batchResponse?.data;


                setBatch(
                    batchData
                );


                setParticipants(
                    Array.isArray(
                        participantResponse?.data
                    )
                        ? participantResponse.data
                        : []
                );


                const initialSchedules = {};


                /*
                 * Create empty schedule for
                 * every student.
                 */
                (
                    batchData?.students || []
                ).forEach(
                    (student) => {

                        initialSchedules[
                            student.personId
                            ] =
                            createEmptySchedule();

                    }
                );


                /*
                 * Restore existing
                 * assessment meetings.
                 */
                const existingMeetings =
                    Array.isArray(
                        meetingsResponse?.data
                    )
                        ? meetingsResponse.data
                        : [];


                const assessmentMeetings =
                    existingMeetings.filter(
                        (meeting) =>

                            meeting?.meetingType ===
                            "BATCH_ASSESSMENT"

                            &&

                            Number(
                                meeting?.batchId
                            ) ===
                            Number(batchId)

                            &&

                            Number(
                                meeting?.assessmentWeek
                            ) ===
                            Number(
                                assessmentWeek
                            )
                    );


                assessmentMeetings.forEach(
                    (meeting) => {

                        if (
                            !meeting?.studentPersonId
                        ) {
                            return;
                        }


                        const scheduledAt =
                            meeting.scheduledAt;


                        let preferredDate =
                            "";

                        let preferredTime =
                            "";


                        if (
                            scheduledAt
                        ) {

                            const dateTime =
                                String(
                                    scheduledAt
                                );


                            if (
                                dateTime.includes(
                                    "T"
                                )
                            ) {

                                const [
                                    datePart,
                                    timePart
                                ] =
                                    dateTime.split(
                                        "T"
                                    );


                                preferredDate =
                                    datePart || "";


                                preferredTime =
                                    timePart
                                        ? timePart.substring(
                                            0,
                                            5
                                        )
                                        : "";

                            }

                        }


                        initialSchedules[
                            meeting.studentPersonId
                            ] = {

                            preferredDate,

                            preferredTime,

                            status:
                                meeting.status ||
                                "NOT_SCHEDULED",

                            saving: false,

                            meetingId:
                            meeting.meetingId,

                            participantPersonId:
                            meeting.participantPersonId,

                            participantName:
                            meeting.participantName

                        };

                    }
                );


                setSchedules(
                    initialSchedules
                );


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

                setLoading(
                    false
                );

            }

        };


        loadData();

    }, [
        batchId,
        assessmentWeek,
        showToast
    ]);


    // ============================================================
    // STUDENTS
    // ============================================================

    const students =
        useMemo(
            () => (
                Array.isArray(
                    batch?.students
                )
                    ? batch.students
                    : []
            ),
            [batch]
        );


    // ============================================================
    // UPDATE SCHEDULE
    // ============================================================

    const updateSchedule = (
        studentId,
        field,
        value
    ) => {

        setSchedules(
            (previous) => ({

                ...previous,

                [studentId]: {

                    ...(
                        previous[
                            studentId
                            ] ||
                        createEmptySchedule()
                    ),

                    [field]:
                    value

                }

            })
        );

    };


    // ============================================================
    // DATE VALIDATION
    // ============================================================

    const validateDate = (
        dateValue
    ) => {

        if (!dateValue) {
            return true;
        }

        const day = getUtcWeekday(dateValue);

        // Week 11 and 12 assessments take place only on Saturday/Sunday.
        if (assessmentWeek === 11 || assessmentWeek === 12) {
            return day === 0 || day === 6;
        }

        // Keep the existing weekday rules for Weeks 3, 5, 7 and 9.
        return ALLOWED_DAYS.has(day);
    };


    // ============================================================
    // TIME VALIDATION
    // ============================================================

    const validateTime = (
        dateValue,
        timeValue
    ) => {

        if (
            !dateValue ||
            !timeValue
        ) {
            return true;
        }


       const day = getUtcWeekday(dateValue);

        // Week 11 and 12: any selected time on Saturday or Sunday.
        if (assessmentWeek === 11 || assessmentWeek === 12) {
            return day === 0 || day === 6;
        }

        /*
         * Sunday
         */
        if (day === 0) {
            return true;
        }

        /*
         * Saturday
         */
        if (day === 6) {
            return true;
        }


        /*
         * Monday:
         * 08:00 AM - 10:00 AM
         */
        if (
            day === 1
        ) {

            return (
                timeValue >=
                MONDAY_START

                &&

                timeValue <=
                MONDAY_END
            );

        }


        /*
         * Tuesday-Friday
         * are not allowed.
         */
        return false;

    };


    // ============================================================
    // DATE CHANGE
    // ============================================================

    const handleDateChange = (
        studentId,
        value
    ) => {

        if (
            !validateDate(
                value
            )
        ) {

            showToast(
                "Week 11 and 12 assessments can only be scheduled on Saturday or Sunday. Earlier assessments follow their existing allowed days.",
                "error"
            );

            return;

        }


        /*
         * If changing an existing date,
         * validate existing time again.
         */
        const existingTime =
            schedules[
                studentId
                ]?.preferredTime;


        if (
            existingTime &&
            !validateTime(
                value,
                existingTime
            )
        ) {

            updateSchedule(
                studentId,
                "preferredTime",
                ""
            );

        }


        updateSchedule(
            studentId,
            "preferredDate",
            value
        );

    };


    // ============================================================
    // TIME CHANGE
    // ============================================================

    const handleTimeChange = (
        studentId,
        value
    ) => {

        const dateValue =
            schedules[
                studentId
                ]?.preferredDate;


        if (
            !validateTime(
                dateValue,
                value
            )
        ) {

            showToast(
                "Monday assessment timings must be between 08:00 AM and 10:00 AM.",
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


    // ============================================================
    // SCHEDULE ASSESSMENT
    // ============================================================

    const handleSchedule = async (
        student
    ) => {

        const schedule =
            schedules[
                student.personId
                ];


        // --------------------------------------------------------
        // DATE REQUIRED
        // --------------------------------------------------------

        if (
            !schedule?.preferredDate
        ) {

            showToast(
                `Select assessment date for ${student.studentName}.`,
                "error"
            );

            return;

        }


        // --------------------------------------------------------
        // TIME REQUIRED
        // --------------------------------------------------------

        if (
            !schedule?.preferredTime
        ) {

            showToast(
                `Select assessment time for ${student.studentName}.`,
                "error"
            );

            return;

        }


        // --------------------------------------------------------
        // EXTERNAL TRAINER REQUIRED
        // --------------------------------------------------------

        if (
            !selectedTrainerId
        ) {

            showToast(
                "Select an external trainer for this assessment before scheduling.",
                "error"
            );

            return;

        }


        // --------------------------------------------------------
        // VALIDATE DATE / TIME
        // --------------------------------------------------------

        if (
            !validateDate(
                schedule.preferredDate
            )

            ||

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


            const externalTrainerPersonId =
                Number(
                    selectedTrainerId
                );


            if (
                !externalTrainerPersonId
            ) {

                showToast(
                    "Please select a valid external trainer.",
                    "error"
                );

                return;

            }


            // ----------------------------------------------------
            // REQUEST
            // ----------------------------------------------------

            const request = {

                batchId:
                    Number(
                        batchId
                    ),

                assessmentWeek,

                studentPersonId:
                student.personId,

                participantType:
                    "EXTERNAL_TRAINER",

                participantPersonId:
                externalTrainerPersonId,

                meetingType:
                    "BATCH_ASSESSMENT",

                meetingMode:
                    "TEAMS",

                scheduledAt

            };


            console.log(
                "Assessment scheduling request:",
                request
            );


            // ----------------------------------------------------
            // BACKEND
            // ----------------------------------------------------

            const response =
                await meetingService.scheduleAssessment(
                    Number(batchId),
                    assessmentWeek,
                    request
                );


            const savedMeeting =
                response?.data;


            // ----------------------------------------------------
            // UPDATE STATUS
            // ----------------------------------------------------

            updateSchedule(
                student.personId,
                "status",
                savedMeeting?.status ||
                "SCHEDULED"
            );


            updateSchedule(
                student.personId,
                "meetingId",
                savedMeeting?.meetingId
            );


            updateSchedule(
                student.personId,
                "participantPersonId",
                savedMeeting?.participantPersonId ||
                externalTrainerPersonId
            );


            updateSchedule(
                student.personId,
                "participantName",
                savedMeeting?.participantName
            );


            showToast(
                `Assessment request sent to the external trainer for ${student.studentName}.`,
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


    // ============================================================
    // LOADING
    // ============================================================

    if (
        loading
    ) {

        return (

            <div className="assessment-scheduling-page">

                <PageTitle
                    title="Schedule Assessment"
                />

                <div className="assessment-loading">

                    Loading assessment scheduling...

                </div>

            </div>

        );

    }


    // ============================================================
    // NOT AUTHORIZED FOR THIS ASSESSMENT TRIGGER
    // ============================================================

    if (
        accessDenied
    ) {

        return (

            <div className="assessment-scheduling-page">

                <PageTitle
                    title="Schedule Assessment"
                />

                <div className="assessment-empty-state">

                    {accessDenied}

                </div>

            </div>

        );

    }


    // ============================================================
    // INVALID BATCH
    // ============================================================

    if (
        !batch
    ) {

        return (

            <div className="assessment-scheduling-page">

                <PageTitle
                    title="Schedule Assessment"
                />

                <div className="assessment-empty-state">

                    Batch not found.

                </div>

            </div>

        );

    }


    // ============================================================
    // UI
    // ============================================================

    return (

        <div className="assessment-scheduling-page">

            <div className="assessment-scheduling-container">


                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="assessment-page-header">

                    <button
                        type="button"
                        className="assessment-back-btn"
                        onClick={() =>
                            navigate(-1)
                        }
                    >

                        <FiArrowLeft
                            size={18}
                        />

                        Back

                    </button>


                    <div>

                        <PageTitle
                            title="Schedule Assessment"
                        />

                        <p className="assessment-page-subtitle">

                            Schedule assessment meetings
                            for Batch{" "}

                            <strong>
                                {
                                    batch.batchName ||
                                    batch.batchCode ||
                                    batchId
                                }
                            </strong>

                        </p>

                    </div>

                </div>


                {/* =================================================
                    BATCH INFORMATION
                ================================================= */}

                <div className="assessment-info-card">

                    <div className="assessment-info-item">

                        <span className="assessment-info-label">
                            Batch
                        </span>

                        <strong>
                            {
                                batch.batchName ||
                                batch.batchCode ||
                                "N/A"
                            }
                        </strong>

                    </div>


                    <div className="assessment-info-item">

                        <span className="assessment-info-label">
                            Program
                        </span>

                        <strong>
                            {
                                batch.programName ||
                                "N/A"
                            }
                        </strong>

                    </div>


                    <div className="assessment-info-item">

                        <span className="assessment-info-label">
                            Assessment
                        </span>

                        <strong>
                            Week{" "}
                            {assessmentWeek || "N/A"}
                        </strong>

                    </div>

                </div>


                {/* =================================================
                    EXTERNAL TRAINER
                ================================================= */}

                <div className="assessment-trainer-section">

                    <div className="assessment-section-title-row">

                        <div>

                            <h2>
                                External Trainer
                            </h2>

                            <p>
                                Select the external trainer
                                who will conduct this assessment.
                            </p>

                        </div>

                    </div>


                    <div className="assessment-trainer-field">

                        <label>
                            External Trainer
                        </label>

                        <select
                            value={
                                selectedTrainerId
                            }
                            onChange={(event) =>
                                setSelectedTrainerId(
                                    event.target.value
                                )
                            }
                        >

                            <option value="">
                                Select External Trainer
                            </option>


                            {participants.map(
                                (participant) => (

                                    <option
                                        key={
                                            participant.personId
                                        }
                                        value={
                                            participant.personId
                                        }
                                    >

                                        {
                                            participant.name ||
                                            participant.personName ||
                                            "External Trainer"
                                        }

                                    </option>

                                )
                            )}

                        </select>

                    </div>

                </div>


                {/* =================================================
                    RULES
                ================================================= */}

                <div className="assessment-rules-box">

                    <div>

                        <FiCalendar
                            size={17}
                        />

                        <span>

                            Allowed days:
                            Saturday, Sunday and Monday

                        </span>

                    </div>


                    <div>

                        <FiClock
                            size={17}
                        />

                        <span>

                            Monday:
                            08:00 AM – 10:00 AM

                        </span>

                    </div>


                    <div>

                        <FiClock
                            size={17}
                        />

                        <span>

                            Saturday & Sunday:
                            Any preferred time

                        </span>

                    </div>

                </div>


                {/* =================================================
                    STUDENTS
                ================================================= */}

                <div className="assessment-student-section">

                    <div className="assessment-section-title-row">

                        <div>

                            <h2>
                                Batch Students
                            </h2>


                            <p>

                                Select the external trainer
                                once, then schedule each
                                student's date and time
                                separately.

                            </p>

                        </div>


                        <span className="assessment-count-chip">

                            {students.length}

                            {" "}

                            Student
                            {
                                students.length !== 1
                                    ? "s"
                                    : ""
                            }

                        </span>

                    </div>


                    {students.length === 0 ? (

                        <div className="assessment-empty-students">

                            No students are assigned
                            to this batch.

                        </div>

                    ) : (

                        <div className="assessment-table-wrapper">

                            <table className="assessment-student-table">

                                <thead>

                                <tr>

                                    <th>
                                        Student Name
                                    </th>

                                    <th>
                                        Date
                                    </th>

                                    <th>
                                        Time
                                    </th>

                                    <th>
                                        Action
                                    </th>

                                </tr>

                                </thead>


                                <tbody>

                                {students.map(
                                    (student) => {

                                        const schedule =
                                            schedules[
                                                student.personId
                                                ] ||
                                            createEmptySchedule();

                                        const rawStatus =
                                            schedule.status;

                                        const normalizedStatus =
                                            typeof rawStatus === "string"
                                                ? rawStatus
                                                    .trim()
                                                    .toUpperCase()
                                                    .split(".")
                                                    .pop()
                                                : rawStatus?.name
                                                    ?.trim()
                                                    ?.toUpperCase();

                                        const status =
                                            normalizedStatus ||
                                            "NOT_SCHEDULED";

                                        const isPending =
                                            status === "SCHEDULED";

                                        const isAccepted =
                                            status === "ACCEPTED";

                                        const isRejected =
                                            status === "REJECTED";

                                        const isNotScheduled =
                                            status === "NOT_SCHEDULED";


                                        return (

                                            <tr
                                                key={
                                                    student.personId
                                                }
                                            >

                                                {/* STUDENT */}

                                                <td className="assessment-student-name">

                                                    {
                                                        student.studentName ||
                                                        "N/A"
                                                    }

                                                </td>


                                                {/* DATE */}

                                                <td>

                                                    <input
                                                        type="date"

                                                        value={
                                                            schedule.preferredDate ||
                                                            ""
                                                        }

                                                        min={
                                                            new Date()
                                                                .toISOString()
                                                                .slice(
                                                                    0,
                                                                    10
                                                                )
                                                        }

                                                        disabled={
                                                            isPending ||
                                                            isAccepted ||
                                                            schedule.saving
                                                        }

                                                        onChange={(
                                                            event
                                                        ) =>
                                                            handleDateChange(
                                                                student.personId,
                                                                event.target.value
                                                            )
                                                        }

                                                    />

                                                </td>


                                                {/* TIME */}

                                                <td>

                                                    <input
                                                        type="time"

                                                        value={
                                                            schedule.preferredTime ||
                                                            ""
                                                        }

                                                        min={
                                                            schedule.preferredDate &&
                                                           getUtcWeekday(schedule.preferredDate) === 1
                                                                ? MONDAY_START
                                                                : undefined
                                                        }

                                                        max={
                                                            schedule.preferredDate &&
                                                           getUtcWeekday(schedule.preferredDate) === 1
                                                                ? MONDAY_END
                                                                : undefined
                                                        }

                                                        disabled={
                                                            isPending ||
                                                            isAccepted ||
                                                            schedule.saving
                                                        }

                                                        onChange={(
                                                            event
                                                        ) =>
                                                            handleTimeChange(
                                                                student.personId,
                                                                event.target.value
                                                            )
                                                        }

                                                    />

                                                </td>


                                                {/* ACTION */}

                                                {/* ACTION */}

                                                <td className="assessment-action-cell">

                                                    {isPending && (
                                                        <span className="assessment-action-status scheduled">
            Scheduled
        </span>
                                                    )}

                                                    {isAccepted && (
                                                        <span className="assessment-action-status accepted">
            Accepted
        </span>
                                                    )}

                                                    {isRejected && (
                                                        <button
                                                            type="button"
                                                            className="assessment-action-button"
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

                                                    {isNotScheduled && (
                                                        <button
                                                            type="button"
                                                            className="assessment-action-button"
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

                                    }
                                )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </div>


                {/* =================================================
                    FOOTER
                ================================================= */}

                <div className="assessment-page-footer">

                    <button
                        type="button"
                        className="assessment-secondary-btn"
                        onClick={() =>
                            navigate(-1)
                        }
                    >

                        Cancel

                    </button>

                </div>

            </div>

        </div>

    );

}


export default AssessmentSchedulingPage;