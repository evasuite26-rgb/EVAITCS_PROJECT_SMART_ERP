import {
    FiBell,
    FiFileText,
    FiClipboard,
    FiCalendar,
    FiClock,
    FiCheckCircle,
    FiUserPlus,
    FiPhoneCall,
    FiAlertTriangle,
    FiBriefcase
} from "react-icons/fi";

/**
 * Single source of truth for "what kind of notification is this?".
 * Used by the notification page AND the bell dropdown so both always
 * show the same colour / icon / label for the same notification.
 *
 *  tone        -> CSS modifier  (see styles/notificationTones.css)
 *  label       -> small chip text
 *  Icon        -> react-icons component
 *
 * Pipeline colours (lead -> enrollment):
 *  application (blue)  -> assessment (violet) -> meeting (teal)
 *  -> enrolled (green).  Reminders are amber, problems are red.
 */
const TONES = {
    application: { tone: "application", label: "New Application", Icon: FiFileText },
    assessment: { tone: "assessment", label: "Assessment", Icon: FiClipboard },
    meeting: { tone: "meeting", label: "Meeting", Icon: FiCalendar },
    reminder: { tone: "reminder", label: "Reminder", Icon: FiClock },
    enrolled: { tone: "enrolled", label: "Enrolled", Icon: FiCheckCircle },
    lead: { tone: "lead", label: "Lead", Icon: FiUserPlus },
    followup: { tone: "followup", label: "Follow-up", Icon: FiPhoneCall },
    alert: { tone: "alert", label: "Action Required", Icon: FiAlertTriangle },
    sales: { tone: "sales", label: "Sales", Icon: FiBriefcase },
    default: { tone: "default", label: "Update", Icon: FiBell }
};

const ALERT_TYPES = new Set([
    "FOLLOWUP_ESCALATED",
    "STUDENT_ABSENCE_ALERT",
    "COUNSELLOR_REASSIGNMENT_REQUIRED",
    "BATCH_SALES_HANDOVER_REQUIRED",
    "ASSESSMENT_REQUIRED"
]);

export const getNotificationTone = (notification) => {
    const type = String(
        notification?.notificationType ??
        notification?.notification_type ??
        notification?.type ??
        ""
    ).trim().toUpperCase();

    const title = String(notification?.title ?? "").toLowerCase();

    // A cancelled meeting is something the counsellor must act on again.
    if (title.includes("cancel") || title.includes("reschedule")) {
        return TONES.alert;
    }

    switch (type) {
        case "APPLICATION_SUBMITTED":
            return TONES.application;

        case "TECHNICAL_ASSESSMENT_COMPLETED":
            return TONES.assessment;

        case "MEETING_SCHEDULED":
            return TONES.meeting;

        case "MEETING_REMINDER":
        case "REMINDER":
        case "CALLBACK_REMINDER":
            return TONES.reminder;

        case "CANDIDATE_ENROLLED_COUNSELLOR":
        case "LEAD_CONVERTED":
        case "CONTRACT_SIGNED":
            return TONES.enrolled;

        case "LEAD_ASSIGNED":
        case "LEAD_REASSIGNED":
        case "STATUS_CHANGED":
            return TONES.lead;

        case "FOLLOWUP":
        case "FOLLOWUP_PENDING":
        case "CALLBACK_DUE":
            return TONES.followup;

        default:
            break;
    }

    if (ALERT_TYPES.has(type) || type.endsWith("_EXPIRED")
        || type === "SALES_PROFILE_PENDING_ESCALATION"
        || type === "SALES_FEEDBACK_PENDING"
        || type === "SALES_SLOT_RELEASE_REQUESTED") {
        return TONES.alert;
    }

    if (type.startsWith("SALES_")) {
        return TONES.sales;
    }

    return TONES.default;
};

export default getNotificationTone;
