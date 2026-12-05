import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/CounselorApplicationDetails.css";
import { FiCalendar, FiChevronDown } from "react-icons/fi";
import { parseUtcDateTime } from "../../shared/utils/formatDate";
import screeningService from "../../student/services/screeningService";
/* ---------- Small reusable UI pieces (defined outside the page component) ---------- */

function Field({ label, value, children }) {
    const content = children ?? value;
    return (
        <div className="field">
            <span className="field-label">{label}</span>
            <span className="field-value">
                {content === undefined || content === null || content === ""
                    ? "N/A"
                    : content}
            </span>
        </div>
    );
}

function Section({ id, title, meta, open, onToggle, children }) {
    return (
        <div className={`acc-section ${open ? "is-open" : ""}`}>
            <button
                type="button"
                className="acc-header"
                onClick={() => onToggle(id)}
                aria-expanded={open}
                aria-controls={`acc-body-${id}`}
            >
                <span className="acc-title">{title}</span>
                {meta !== undefined && meta !== null && meta !== "" && (
                    <span className="acc-meta">{meta}</span>
                )}
                <FiChevronDown className="acc-chevron" size={18} />
            </button>

            {open && (
                <div className="acc-body" id={`acc-body-${id}`}>
                    {children}
                </div>
            )}
        </div>
    );
}

const joinParts = (parts, separator = ", ") =>
    parts
        .map((part) => (part === undefined || part === null ? "" : String(part).trim()))
        .filter(Boolean)
        .join(separator);

const SECTION_KEYS = [
    "personal",
    "contact",
    "address",
    "education",
    "experience",
    "emergency",
    "documents",
    "assessment"
];

export default function CounselorApplicationDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { showToast } = useToast();
    const [app, setApp] = useState(null);

    // Added by Srishti Nigam | 04-Dec-2026 - state for remark status.
    // Remark workflow: Counsellor remark must be accepted by Admin / Team Lead before scheduling.
    const [remarkInfo, setRemarkInfo] = useState(null);
    const [remarkChecked, setRemarkChecked] = useState(false);
    const [remarkCheckFailed, setRemarkCheckFailed] = useState(false);

    const [participantType, setParticipantType] = useState("");
    const [participants, setParticipants] = useState([]);
    const [participantPersonId, setParticipantPersonId] = useState("");

    const [scheduledAt, setScheduledAt] = useState("");
    const [meetingMode, setMeetingMode] = useState("");

    const [meetingLoading, setMeetingLoading] = useState(false);
    const [participantLoading, setParticipantLoading] = useState(false);

    const [meetingMessage, setMeetingMessage] = useState("");
    const [meetingError, setMeetingError] = useState("");

    // UI only: which accordion sections are open (Personal open by default)
    const [openSections, setOpenSections] = useState({ personal: true });

    const toggleSection = (key) =>
        setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

    const expandAll = () =>
        setOpenSections(
            SECTION_KEYS.reduce((acc, key) => ({ ...acc, [key]: true }), {})
        );

    const collapseAll = () => setOpenSections({});

    const loadApplication = async () => {
        try {
            const response = await api.get(
                `/api/counselor/application/${id}`
            );

            setApp(response.data);

            setParticipantType("");
            setParticipants([]);
            setParticipantPersonId("");
            setScheduledAt("");
            setMeetingMode("");
        } catch (error) {
            console.error(
                "Counselor Application Error:",
                error
            );
        }
    };

    useEffect(() => {
        loadApplication();
    }, [id]);

    const formatPhoneNumber = (phoneStr) => {
        if (!phoneStr) return "";

        const cleaned = String(phoneStr).replace(/\D/g, "");

        const match = cleaned.match(
            /^(\d{3})(\d{3})(\d{4})$/
        );

        if (match) {
            return `${match[1]}-${match[2]}-${match[3]}`;
        }

        return phoneStr;
    };

    const formatApplicationNumber = (personId) => {
        if (!personId) return "N/A";
        return `APP${personId}`;
    };

    const formatEnrollmentNumber = (personId) => {
        if (!personId) return "N/A";
        return `ENR${personId}`;
    };

    const loadParticipants = async (type) => {
        if (!type) {
            setParticipants([]);
            setParticipantPersonId("");
            return;
        }

        try {
            setParticipantLoading(true);
            setMeetingError("");

            const response = await api.get(
                "/api/meetings/participants",
                {
                    params: {
                        type
                    }
                }
            );

            const data = Array.isArray(response.data)
                ? response.data
                : [];

            setParticipants(data);
            setParticipantPersonId("");
        } catch (error) {
            console.error(
                "Meeting Participants Error:",
                error
            );

            setParticipants([]);
            setParticipantPersonId("");
            setMeetingError(
                "Unable to load meeting participants."
            );
        } finally {
            setParticipantLoading(false);
        }
    };

    const handleParticipantTypeChange = async (event) => {
        const type = event.target.value;

        setParticipantType(type);
        setParticipantPersonId("");
        setMeetingMessage("");
        setMeetingError("");

        await loadParticipants(type);
    };


    useEffect(() => {
        const meetingId = app?.technicalMeetingId;
        if (!(app?.technicalAssessmentCompleted === true && meetingId)) {
            setRemarkChecked(true);
            return;
        }
        setRemarkChecked(false);
        screeningService
            .getTechnicalRemark(meetingId)
            .then((info) => {
                setRemarkInfo(info);
                setRemarkCheckFailed(false);
            })
            .catch(() => setRemarkCheckFailed(true))
            .finally(() => setRemarkChecked(true));
    }, [app?.technicalAssessmentCompleted, app?.technicalMeetingId]);

    const handleScheduleMeeting = async () => {
        setMeetingMessage("");
        setMeetingError("");

        if (!participantType) {
            showToast(
                "Please select participant type.",
                "error",
                "Participant Required"
            );
            return;
        }

        if (!participantPersonId) {
            showToast(
                "Please select a participant.",
                "error",
                "Participant Required"
            );
            return;
        }

        if (!scheduledAt) {
            showToast(
                "Please select meeting date and time.",
                "error",
                "Date & Time Required"
            );
            return;
        }

        // Added by Shweta - Prevent past meeting scheduling - 2026-10-23
     // Added by Shweta - 2026-11-02
const selectedDateTime = parseUtcDateTime(scheduledAt);

if (
    !selectedDateTime ||
    selectedDateTime.getTime() <= Date.now()
) {
    showToast(
        "Meeting date and time cannot be in the past. Please select the current or a future date and time.",
        "error",
        "Invalid Meeting Date & Time"
    );
    return;
}
        if (!meetingMode) {
            showToast(
                "Please select meeting mode.",
                "error",
                "Meeting Mode Required"
            );
            return;
        }

        try {
            setMeetingLoading(true);

            await api.post("/api/meetings", {
                studentPersonId: app.personId,
                participantType,
                participantPersonId: Number(participantPersonId),
                scheduledAt,
                meetingMode
            });

            showToast(
                "Meeting scheduled successfully.",
                "success",
                "Meeting Scheduled"
            );

            setParticipantType("");
            setParticipants([]);
            setParticipantPersonId("");
            setScheduledAt("");
            setMeetingMode("");

            await loadApplication();
        } catch (error) {
            console.error("Schedule Meeting Error:", error);

            const message =
                error?.response?.data?.message ||
                error?.response?.data?.error ||
                "Unable to schedule meeting. Please try again.";

            showToast(
                message,
                "error",
                "Meeting Scheduling Failed"
            );
        } finally {
            setMeetingLoading(false);
        }
    };


    const handleViewDocument = async (document) => {
        const documentPath =
            document?.fileUrl ||
            (document?.personDocumentId
                ? `/api/person-documents/${document.personDocumentId}/file`
                : null);

        if (!documentPath) {
            alert("Document not available.");
            return;
        }

        try {
            const response = await api.get(
                documentPath,
                {
                    responseType: "blob"
                }
            );

            const blob = new Blob(
                [response.data],
                {
                    type:
                        response.headers[
                            "content-type"
                            ] ||
                        document.contentType ||
                        "application/octet-stream"
                }
            );

            const blobUrl =
                window.URL.createObjectURL(blob);

            window.open(
                blobUrl,
                "_blank",
                "noopener,noreferrer"
            );

            setTimeout(() => {
                window.URL.revokeObjectURL(blobUrl);
            }, 10000);
        } catch (error) {
            console.error(
                "Document View Error:",
                error
            );

            alert("Unable to open document.");
        }
    };

    if (!app) {
        return (
            <div className="loading-container">
                Loading Application...
            </div>
        );
    }

    const technicalAssessmentCompleted =
        app?.technicalAssessmentCompleted === true;

    const technicalMeetingId =
        app?.technicalMeetingId || null;

    const technicalMeetingStatus =
        app?.technicalMeetingStatus || null;

    const finalReviewMeetingId =
        app?.finalReviewMeetingId || null;

    const finalReviewMeetingStatus =
        app?.finalReviewMeetingStatus || null;

    const technicalMeetingActive =
        Boolean(technicalMeetingId) &&
        ["SCHEDULED", "IN_PROGRESS"].includes(
            technicalMeetingStatus
        );

    const finalReviewMeetingActive =
        Boolean(finalReviewMeetingId) &&
        ["SCHEDULED", "IN_PROGRESS"].includes(
            finalReviewMeetingStatus
        );

    // Added by Shweta - Keep ITA and Admin available as participant types
    const canScheduleTechnicalMeeting = true;
    const canScheduleAdminMeeting = true;

    // Added by Srishti Nigam | 04-Dec-2026 - hide scheduling section until remark is accepted.
    // Scheduling stays hidden while the remark form is not completed / not accepted.
    const remarkGateApplies =
        technicalAssessmentCompleted &&
        Boolean(technicalMeetingId) &&
        !finalReviewMeetingActive &&
        !remarkCheckFailed;

    const remarkStatus = remarkInfo?.submitted
        ? (remarkInfo.approvalStatus || "PENDING")
        : "NOT_SUBMITTED";

    const remarkBlocksScheduling =
        remarkGateApplies &&
        (!remarkChecked || remarkStatus !== "APPROVED");

    const canScheduleMeeting =
        !technicalMeetingActive &&
        !finalReviewMeetingActive &&
        !remarkBlocksScheduling;

    const isEnrolled =
        app?.applicationStage?.toUpperCase() ===
        "ENROLLED";

    const displayNumber = isEnrolled
        ? formatEnrollmentNumber(app?.personId)
        : formatApplicationNumber(app?.personId);

    const displayNumberLabel = isEnrolled
        ? "Enrollment Number"
        : "Application Number";

    const addresses = Array.isArray(app.addresses)
        ? app.addresses
        : [];

    const visas = Array.isArray(app.visas)
        ? app.visas
        : [];

    const educations = Array.isArray(app.educations)
        ? app.educations
        : [];

    const experiences = Array.isArray(app.experiences)
        ? app.experiences
        : [];

    const emergencyContacts = Array.isArray(
        app.emergencyContacts
    )
        ? app.emergencyContacts
        : [];

    const documents = Array.isArray(app.documents)
        ? app.documents
        : [];

    const fullName =
        `${app.firstName || ""} ${
            app.middleName && app.middleName !== "-"
                ? app.middleName + " "
                : ""
        }${app.lastName || ""}`.trim() || "N/A";

    const renderPhone = (countryCode, phone) =>
        phone ? (
            <span className="phone-line">
                {countryCode && (
                    <span className="country-badge">{countryCode}</span>
                )}
                <span>{formatPhoneNumber(phone)}</span>
            </span>
        ) : null;

    const visaTypes = joinParts(visas.map((visa) => visa?.visaType));
    // Added by Shweta - Local Meeting DateTime Validation - 2026-10-23
 const getUtcDateTimeMin = () => {
    return new Date().toISOString().slice(0, 16);
};
    const initials =
        `${(app.firstName || "").charAt(0)}${(app.lastName || "").charAt(0)}`.toUpperCase() ||
        "?";

    const stageKey = String(app.applicationStage || "")
        .toLowerCase()
        .replace(/[^a-z]/g, "");

    return (
        <div className="admin-list-container">
            <div className="back-btn-wrapper">
                <button
                    className="back-link-btn"
                    onClick={() => window.history.back()}
                >
                    &larr; Back To My Students
                </button>
            </div>

            <div className="admin-details-container">
                <div className="page-header">
                    <h2 className="admin-detail-title" >
                        Student Application Details
                    </h2 >

                    <div className="acc-toolbar">
                        {/* Added by Srishti Nigam - 26 Nov 2026 - when ADMIN was selected for the final review, the Team Lead
                            can open the Full Registration Application and enroll
                            (student / employee), same as Admin. */}
                        {localStorage.getItem("role") === "COUNSELLOR_TEAM_LEAD" &&
                            Boolean(finalReviewMeetingId) &&
                            app.applicationStage?.toUpperCase() !== "ENROLLED" && (
                                <button
                                    type="button"
                                    className="acc-toolbar-btn"
                                    onClick={() =>
                                        navigate(`/COUNSELLOR/full-application/${id}`)
                                    }
                                >
                                    Open Full Registration &amp; Enroll
                                </button>
                            )}
                        <button
                            type="button"
                            className="acc-toolbar-btn"
                            onClick={expandAll}
                        >
                            Expand all
                        </button>
                        <button
                            type="button"
                            className="acc-toolbar-btn"
                            onClick={collapseAll}
                        >
                            Collapse all
                        </button>
                    </div>
                </div>

                {/* Added by Srishti Nigam | 04-Dec-2026 - remark status banner with Add Remark button. */}
                {/* Remark workflow status: shown instead of scheduling until the remark is accepted */}
                {app.applicationStage?.toUpperCase() === "SUBMITTED" &&
                    remarkGateApplies &&
                    remarkChecked &&
                    remarkStatus !== "APPROVED" && (
                        <div className="meeting-already-scheduled">
                            <div className="meeting-already-scheduled-content">
                                <div>
                                    <h4>
                                        {remarkStatus === "NOT_SUBMITTED" && "Remark form not completed yet"}
                                        {remarkStatus === "PENDING" && "Remark sent - waiting for Admin / Team Lead approval"}
                                        {remarkStatus === "REJECTED" && "Remark rejected - meeting cannot be scheduled"}
                                    </h4>
                                    <p>
                                        {remarkStatus === "NOT_SUBMITTED" && "Please fill the remark form. Meeting scheduling will open after it is accepted."}
                                        {remarkStatus === "PENDING" && "You will get a notification once it is accepted."}
                                        {remarkStatus === "REJECTED" && (remarkInfo?.reviewNote || "Please contact Admin / Team Lead.")}
                                    </p>
                                </div>
                            </div>
                            {remarkStatus === "NOT_SUBMITTED" && (
                                <button
                                    type="button"
                                    className="schedule-meeting-btn"
                                    onClick={() =>
                                        navigate(`/COUNSELLOR/my-meetings?status=COMPLETED&remarkStudent=${id}`)
                                    }
                                >
                                    Add Remark
                                </button>
                            )}
                        </div>
                    )}

                {/* ---------------- Schedule meeting (logic unchanged) ---------------- */}
                {app.applicationStage?.toUpperCase() ===
                    "SUBMITTED" &&
                    canScheduleMeeting && (
                        <div className="meeting-schedule-section">
                            <div className="meeting-schedule-header">
                                <div>
                                    <h3>
                                        Schedule Meeting
                                    </h3>
                                </div>
                            </div>

                            <div className="meeting-schedule-form">
                                <div className="meeting-form-field">
                                    <label htmlFor="meetingParticipantType">
                                        Meeting With
                                    </label>

                                    <select
                                        id="meetingParticipantType"
                                        value={participantType}
                                        onChange={
                                            handleParticipantTypeChange
                                        }
                                        disabled={
                                            meetingLoading ||
                                            participantLoading
                                        }
                                    >
                                        <option value="">
                                            -- Select Type --
                                        </option>

                                        {/* Added by Srishti Nigam - 2-12-26 - ITA option is shown as Project Coordinator. */}
                                        {canScheduleTechnicalMeeting && (
                                            <option value="ITA">
                                                Project Coordinator
                                            </option>
                                        )}

                                        {canScheduleAdminMeeting && (
                                            <option value="ADMIN">
                                                Admin
                                            </option>
                                        )}
                                    </select>
                                </div>

                                <div className="meeting-form-field">
                                    <label htmlFor="meetingParticipant">
                                        Select{" "}
                                        {/* Added by Srishti Nigam - 2-12-26 - Label shows Project Coordinator instead of ITA. */}
                                        {participantType === "ITA"
                                            ? "Project Coordinator"
                                            : participantType === "ADMIN"
                                                ? "Admin"
                                                : "Participant"}
                                    </label>

                                    <select
                                        id="meetingParticipant"
                                        value={
                                            participantPersonId
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setParticipantPersonId(
                                                event.target
                                                    .value
                                            )
                                        }
                                        disabled={
                                            !participantType ||
                                            meetingLoading ||
                                            participantLoading
                                        }
                                    >
                                        {/* Added by Srishti Nigam - 2-12-26 - Placeholder shows Project Coordinator instead of ITA. */}
                                        <option value="">
                                            {!participantType
                                                ? "-- Select Participant Type First --"
                                                : participantLoading
                                                    ? "Loading..."
                                                    : `Select ${
                                                        participantType ===
                                                        "ITA"
                                                            ? "Project Coordinator"
                                                            : "Admin"
                                                    }`}
                                        </option>

                                        {participants
                                            .filter((participant) => {
                                                // Hide Super Admin only from this meeting participant dropdown.
                                                const name = String(participant?.name || "").trim().toLowerCase();
                                                return name !== "super administrator" && name !== "super admin" && name !== "super_admin";
                                            })
                                            .map(
                                                (
                                                    participant
                                                ) => (
                                                    <option
                                                        key={
                                                            participant.personId
                                                        }
                                                        value={
                                                            participant.personId
                                                        }
                                                    >
                                                        {
                                                            participant.name
                                                        }
                                                    </option>
                                                )
                                            )}
                                    </select>
                                </div>

                                <div className="meeting-form-field">
                                    <label htmlFor="meetingScheduledAt">
                                        Date & Time
                                    </label>

                                    <input
                                        id="meetingScheduledAt"
                                        type="datetime-local"
                                        value={scheduledAt}
                                        min={getUtcDateTimeMin()}
                                        onChange={(
                                            event
                                        ) =>
                                            setScheduledAt(
                                                event.target
                                                    .value
                                            )
                                        }
                                        disabled={
                                            meetingLoading
                                        }
                                    />
                                </div>

                                <div className="meeting-form-field">
                                    <label htmlFor="meetingMode">
                                        Meeting Mode
                                    </label>

                                    <select
                                        id="meetingMode"
                                        value={meetingMode}
                                        onChange={(
                                            event
                                        ) =>
                                            setMeetingMode(
                                                event.target
                                                    .value
                                            )
                                        }
                                        disabled={
                                            meetingLoading
                                        }
                                    >
                                        <option value="">
                                            -- Select Meeting Mode --
                                        </option>

                                        <option value="IN_PERSON">
                                            In Person
                                        </option>

                                        <option value="TEAMS">
                                            Microsoft Teams
                                        </option>
                                    </select>
                                </div>

                                <div className="meeting-form-action">
                                    <button
                                        type="button"
                                        className="schedule-meeting-btn"
                                        onClick={
                                            handleScheduleMeeting
                                        }
                                        disabled={
                                            meetingLoading ||
                                            participantLoading
                                        }
                                    >
                                        {meetingLoading
                                            ? "Scheduling..."
                                            : "Schedule Meeting"}
                                    </button>
                                </div>
                            </div>

                            {meetingMessage && (
                                <div className="meeting-success-message">
                                    {meetingMessage}
                                </div>
                            )}

                            {meetingError && (
                                <div className="meeting-error-message">
                                    {meetingError}
                                </div>
                            )}
                        </div>
                    )}

                {app.applicationStage?.toUpperCase() ===
                    "SUBMITTED" &&
                    (technicalMeetingActive ||
                        finalReviewMeetingActive) && (
                        <div className="meeting-already-scheduled">
                            <div className="meeting-already-scheduled-content">
                                <div className="meeting-already-scheduled-icon">
                                    <FiCalendar size={18} />
                                </div>

                                <div>
                                    <h3>
                                        Meeting Already Scheduled
                                    </h3>

                                    <p>
                                        A meeting has already
                                        been scheduled for this
                                        student.
                                    </p>
                                </div>
                            </div>

                            <span className="meeting-status-badge">
                                {finalReviewMeetingActive
                                    ? finalReviewMeetingStatus
                                    : technicalMeetingStatus}
                            </span>
                        </div>
                    )}

                {app.status === "RECHECK_REQUIRED" &&
                    app.recheckReason && (
                        <div className="recheck-alert-box">
                            <h3 className="recheck-alert-title">
                                Action Required
                            </h3>

                            <p className="recheck-alert-text">
                                This application has been
                                returned by Admin for
                                correction.
                            </p>

                            <div className="recheck-reason-container">
                                <strong className="recheck-reason-label">
                                    Reason:
                                </strong>

                                <pre className="recheck-reason-content">
                                    {app.recheckReason}
                                </pre>
                            </div>

                            <p className="recheck-alert-footer">
                                Please coordinate with the
                                student and ensure corrections
                                are submitted before
                                resubmission.
                            </p>
                        </div>
                    )}

                {/* ---------------- Student summary banner ---------------- */}

                {/* ---------------- Student summary banner ---------------- */}
                <div className="student-banner">


                    <div className="student-banner-main">


                        <h3 className="student-banner-name">
                            {fullName}
                        </h3>
                    </div>

                    <div className="student-banner-meta">
                        <div className="banner-meta-item">
            <span className="banner-meta-label">
                {displayNumberLabel}
            </span>

                            <span className="banner-meta-value">
                {displayNumber}
            </span>
                        </div>

                        <div className="banner-meta-item">
            <span className="banner-meta-label">
                Application Stage
            </span>

                            <span
                                className={`stage-pill stage-${stageKey || "default"}`}
                            >
                {app.applicationStage || "N/A"}
            </span>
                        </div>
                    </div>
                </div>

                {/* ---------------- Collapsible sections ---------------- */}
                <div className="acc-list">
                    <Section
                        id="personal"
                        title="Personal Information"
                        open={!!openSections.personal}
                        onToggle={toggleSection}
                    >
                        <div className="field-grid">
                            <Field label="First Name" value={app.firstName} />
                            <Field label="Middle Name" value={app.middleName} />
                            <Field label="Last Name" value={app.lastName} />
                            <Field label="Gender" value={app.gender} />
                            <Field label="Nationality" value={app.nationality} />
                            <Field label="Birth Year" value={app.birthYear} />
                            <Field label="Visa Type" value={visaTypes} />
                        </div>
                    </Section>

                    <Section
                        id="contact"
                        title="Contact Information"

                        open={!!openSections.contact}
                        onToggle={toggleSection}
                    >
                        <div className="field-grid">
                            <Field label="Primary Phone">
                                {renderPhone(app.phoneCountryCode, app.phone)}
                            </Field>
                            <Field label="Alternate Phone">
                                {renderPhone(
                                    app.alternateCountryCode,
                                    app.alternatePhone
                                )}
                            </Field>
                            <Field label="Primary Email" value={app.email} />
                            <Field
                                label="Alternate Email"
                                value={app.alternateEmail}
                            />
                        </div>
                    </Section>

                    <Section
                        id="address"
                        title="Address Information"

                        open={!!openSections.address}
                        onToggle={toggleSection}
                    >
                        {addresses.length > 0 ? (
                            <div className="record-list">
                                {addresses.map((address, index) => (
                                    <div
                                        className="record-row"
                                        key={address.addressId || `address-${index}`}
                                    >
                                        <span className="record-tag">
                                            {address.addressTypeName ||
                                                address.addressTypeId ||
                                                "Address"}
                                        </span>
                                        <span className="record-text">
                                            {joinParts([
                                                address.addressLine1,
                                                address.addressLine2,
                                                address.city,
                                                address.state,
                                                address.country,
                                                address.zipCode
                                            ]) || "N/A"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="no-records-box">
                                No Address Records Found
                            </div>
                        )}
                    </Section>

                    <Section
                        id="education"
                        title="Education Details"

                        open={!!openSections.education}
                        onToggle={toggleSection}
                    >
                        {educations.length > 0 ? (
                            <div className="record-list">
                                {educations.map((edu, index) => {
                                    const displayDegree =
                                        edu.degreeName ||
                                        edu.degreeId ||
                                        edu.qualification ||
                                        "N/A";

                                    return (
                                        <div className="field-grid record-card" key={index}>
                                            <Field label="Degree" value={displayDegree} />
                                            <Field label="Institute Name" value={edu.instituteName} />
                                            <Field label="Field Of Study" value={edu.fieldOfStudy} />
                                            <Field label="Passing Year" value={edu.passingYear} />
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="no-records-box">
                                No Education Records Found
                            </div>
                        )}
                    </Section>

                    {experiences.length > 0 && (
                        <Section
                            id="experience"
                            title="Work Experience"

                            open={!!openSections.experience}
                            onToggle={toggleSection}
                        >
                            {experiences.length > 0 ? (
                                <div className="record-list">
                                    {experiences.map((exp, index) => (
                                        <div className="field-grid record-card" key={index}>
                                            <Field label="Company Name" value={exp.companyName} />
                                            <Field label="Job Title" value={exp.designation} />
                                            <Field label="Start Date" value={exp.startDate} />
                                            <Field label="End Date" value={exp.endDate || "Present"} />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="no-records-box">
                                    No Work Experience Records Found
                                </div>
                            )}
                        </Section>
                    )}

                    <Section
                        id="emergency"
                        title="Emergency Contact Information"

                        open={!!openSections.emergency}
                        onToggle={toggleSection}
                    >
                        {emergencyContacts.length > 0 ? (
                            <div className="record-list">
                                {emergencyContacts.map((contact, index) => (
                                    <div
                                        className="record-card"
                                        key={contact.emergencyContactId || `emergency-${index}`}
                                    >
                                        <div className="field-grid">
                                            <Field label="Contact Name" value={contact.contactName} />
                                            <Field label="Relationship" value={contact.relationship} />
                                            <Field
                                                label="Phone Number"
                                                value={
                                                    contact.phoneNumber
                                                        ? formatPhoneNumber(contact.phoneNumber)
                                                        : ""
                                                }
                                            />
                                        </div>
                                        <div className="field-grid single">
                                            <Field
                                                label="Address"
                                                value={joinParts([
                                                    contact.addressLine1,
                                                    contact.addressLine2,
                                                    contact.city,
                                                    contact.state,
                                                    contact.country,
                                                    contact.zipcode
                                                ])}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="no-records-box">
                                No Emergency Contact Records Found
                            </div>
                        )}
                    </Section>

                    <Section
                        id="documents"
                        title="Uploaded Documents"

                        open={!!openSections.documents}
                        onToggle={toggleSection}
                    >
                        {documents.length > 0 ? (
                            <div className="doc-list">
                                {documents.map((document, index) => (
                                    <div
                                        className="doc-row"
                                        key={document.personDocumentId || `document-${index}`}
                                    >
                                        <div className="doc-info">
                                            <span className="doc-type">
                                                {document.documentType || `Document ${index + 1}`}
                                            </span>
                                            <span className="doc-name">
                                                {document.fileName || "N/A"}
                                            </span>
                                        </div>

                                        {document.fileUrl || document.personDocumentId ? (
                                            <button
                                                type="button"
                                                className="doc-link"
                                                onClick={() => handleViewDocument(document)}
                                            >
                                                Open Document
                                            </button>
                                        ) : (
                                            <span className="doc-not-uploaded">
                                                File Not Available
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="no-records-box">
                                No Documents Uploaded
                            </div>
                        )}
                    </Section>

                    {technicalAssessmentCompleted && (
                        <Section
                            id="assessment"
                            title="Assessment & Review"

                            open={!!openSections.assessment}
                            onToggle={toggleSection}
                        >
                            <div className="assessment-grid">
                                <div className="assessment-card">
                                    <span className="field-label">Technical Assessment</span>

                                    <span className="field-value">Completed</span>

                                    {technicalMeetingId && (
                                        <button
                                            type="button"
                                            className="doc-link link-btn"
                                            onClick={() =>
                                                navigate(
                                                    `/COUNSELLOR/meetings/${technicalMeetingId}/technical-assessment`
                                                )
                                            }
                                        >
                                            View Technical Assessment
                                        </button>
                                    )}
                                </div>
                            </div>
                        </Section>
                    )}
                </div>
            </div>

        </div>
    );
}