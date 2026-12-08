import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useToast } from "../../shared/components/ToastContext";
import PageTitle from "../../shared/components/PageTitle";
import ReminderCard from "../components/ReminderCard";
import {
    parseUtcDateTime,
    formatUtcDateTime,
    formatUtcDate
} from "../../shared/utils/formatDate";
import AssessmentScheduleModal
    from "../components/AssessmentScheduleModal";
import { getNotificationTone } from "../services/notificationTone";
import {
    FiCalendar,
    FiClock,
    FiBell,
    FiPhone
} from "react-icons/fi";

import {
    getNotificationPage,
    getMyNotifications,  //added by shweta
    markNotificationAsRead,
    getAbsenceIncident,
    submitAbsenceFollowUp
} from "../services/notificationService";

import {
    completeReminder
} from "../services/reminderService";

import {
    resetFollowupCycle,
    reassignCounsellor
} from "../services/adminFollowupService";

import employeeService from "../../employee/services/employeeService";
import AssessmentReassignmentSection
    from "../components/AssessmentReassignmentSection";

import "../styles/notification.css";
// Added by Shweta - Route Sales roles to Sales-specific notifications
import SalesNotifications from "../../sales/components/SalesNotifications";
import SalesLifecycleReviewModal
    from "../../sales/components/SalesLifecycleReviewModal";
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../../shared/utils/constants";


function NotificationsPage() {

    const navigate = useNavigate();

    const location = useLocation();

    const role = (
        localStorage.getItem("activeRole") ||
        localStorage.getItem("role") ||
        ""
    ).toUpperCase().trim();
    // Added by Shweta - Sales notification role handling
    const isSalesRole =
        role === "TEAMLEAD" ||
        role === "TEAMSALES";

    // Added by Shweta - 2026-11-28
    // Roles that should see only their own system notifications.
    const isPersonalNotificationsRole =
        role === "CANDIDATE_COORDINATOR" ||
        role === "PROJECT_COORDINATOR";

    // =====================================================
    // Added by Srishti Nigam | 04-Dec-2026 - Today's / Incomplete Followup cards: once the person has opened this
    // page from the bell, those cards are shown for that visit only and are hidden from the next visit.
    // The lead's followup itself is NOT deleted (only the card on this page is hidden). A rescheduled
    // followup has a new time, so it appears again. Set to false to switch this behaviour off.
    // =====================================================
    const HIDE_SEEN_FOLLOWUP_CARDS = true;

    const followupSeenStorageKey =
        `seenFollowupCards_${role}_${localStorage.getItem("personId") || ""}`;

    const readSeenFollowupKeys = () => {
        try {
            return new Set(
                JSON.parse(localStorage.getItem(followupSeenStorageKey) || "[]")
            );
        } catch (error) {
            return new Set();
        }
    };

    const getReminderCardKey = (reminder) =>
        `${reminder?.personId}_${reminder?.reminderTime ?? reminder?.nextFollowupAt ?? ""}`;

    // Snapshot taken when the page opens: cards seen in an earlier visit stay hidden for this whole visit.
    const seenFollowupKeysAtOpenRef = useRef(null);
    if (seenFollowupKeysAtOpenRef.current === null) {
        seenFollowupKeysAtOpenRef.current = readSeenFollowupKeys();
    }
    const openedFromBellRef = useRef(location.state?.fromBell === true);
    const followupCardsMarkedSeenRef = useRef(false);

    // =====================================================
    // STATE
    // =====================================================
    const { showToast } = useToast();
    const [todayReminders, setTodayReminders] =
        useState([]);

    const [pendingReminders, setPendingReminders] =
        useState([]);

    const [systemNotifications, setSystemNotifications] =
        useState([]);


    const [callbackNotifications, setCallbackNotifications] =
        useState([]);
    const [assessmentNotification, setAssessmentNotification] =
        useState(null);

    const [assessmentNotifications, setAssessmentNotifications] =
        useState([]);
    const [smsReplyNotifications, setSmsReplyNotifications] =
        useState([]);

    const [followupNotifications, setFollowupNotifications] =
        useState([]);

    const [escalatedNotifications, setEscalatedNotifications] =
        useState([]);

    const [escalatedCount, setEscalatedCount] =
        useState(0);

    const [loading, setLoading] =
        useState(true);

    // Sections stay collapsed until the person opens the one they need.
    const [openSections, setOpenSections] = useState({});
    const isSectionOpen = (key) => Boolean(openSections[key]);
    const toggleSection = (key) =>
        setOpenSections((previous) => ({
            ...previous,
            [key]: !previous[key]
        }));

    const [refreshing, setRefreshing] =
        useState(false);


// Added by Shweta - 2026-10-24
// Admin Sales lifecycle modal state.
    // Student absence follow-up (counsellor)
    const [absenceModal, setAbsenceModal] = useState(null);
    const [absenceForm, setAbsenceForm] = useState({
        contacted: "",
        followUpResult: "",
        counsellorRemarks: ""
    });
    const [absenceSubmitting, setAbsenceSubmitting] = useState(false);

    const [salesLifecycleModalAssignmentId, setSalesLifecycleModalAssignmentId] =
        useState(null);
    // =====================================================
    // COUNSELLORS
    // =====================================================

    const [counsellors, setCounsellors] =
        useState([]);

    const [loadingCounsellors, setLoadingCounsellors] =
        useState(false);


    // =====================================================
    // ASSIGNMENT
    // =====================================================

    const [assigningNotificationId, setAssigningNotificationId] =
        useState(null);

    const [selectedCounsellor, setSelectedCounsellor] =
        useState("");

    const [actionLoading, setActionLoading] =
        useState(false);


    // =====================================================
    // UNIQUE PERSON REMINDERS (FOLLOW-UP)
    // =====================================================

    const getUniquePersons = (reminders) => {

        const uniquePersons = new Map();

        reminders.forEach((reminder) => {

            const personId =
                reminder?.personId;

            if (!personId) {
                return;
            }

            if (!uniquePersons.has(personId)) {

                uniquePersons.set(
                    personId,
                    reminder
                );
            }
        });

        return Array.from(
            uniquePersons.values()
        );
    };


    // =====================================================
    // SYSTEM NOTIFICATION CLICK HANDLER (COUNSELLOR / COMMON)
    // =====================================================
    // =====================================================
    // STUDENT ABSENCE FOLLOW-UP (COUNSELLOR)
    // =====================================================
    const openAbsenceFollowUp = async (notification) => {
        if (!notification?.absenceIncidentId) {
            showToast("Absence details are missing.", "error");
            return;
        }

        try {
            const incident = await getAbsenceIncident(
                notification.absenceIncidentId
            );

            setAbsenceForm({
                contacted: "",
                followUpResult: "",
                counsellorRemarks: ""
            });
            setAbsenceModal(incident);

        } catch (error) {
            showToast(
                error?.response?.data?.message ||
                error?.response?.data?.detail ||
                "Unable to load absence details.",
                "error"
            );
        }
    };

    const handleSubmitAbsenceFollowUp = async () => {
        if (!absenceModal || absenceSubmitting) {
            return;
        }

        if (absenceForm.contacted === "") {
            showToast("Please select whether you contacted the student.", "error");
            return;
        }

        if (!absenceForm.followUpResult.trim()) {
            showToast("Please enter the follow-up result.", "error");
            return;
        }

        try {
            setAbsenceSubmitting(true);

            await submitAbsenceFollowUp(absenceModal.incidentId, {
                contacted: absenceForm.contacted === "YES",
                followUpResult: absenceForm.followUpResult.trim(),
                counsellorRemarks: absenceForm.counsellorRemarks.trim()
            });

            showToast("Follow-up updated. Admin has been notified.", "success");
            setAbsenceModal(null);

        } catch (error) {
            showToast(
                error?.response?.data?.message ||
                error?.response?.data?.detail ||
                "Unable to update follow-up.",
                "error"
            );
        } finally {
            setAbsenceSubmitting(false);
        }
    };

    // Added by Srishti Nigam | 04-Dec-2026 - remark workflow notifications vanish once the person has opened them
    // (bell / page click), whether or not the Add Remark / Review Remark / Schedule Meeting action was performed.
    const REMARK_NOTICE_TYPES = [
        "TECHNICAL_ASSESSMENT_COMPLETED",
        "TECHNICAL_REMARK_APPROVAL_REQUIRED",
        "TECHNICAL_REMARK_APPROVED",
        "TECHNICAL_REMARK_REJECTED"
    ];

    const removeRemarkNoticeFromList = (notification) => {
        setSystemNotifications((prev) =>
            prev.filter((item) => item.notificationId !== notification?.notificationId)
        );
    };

    const handleSystemNotification = async (notification) => {

        if (!notification) {
            return;
        }

        try {

            if (
                notification.notificationId &&
                notification.isRead !== true
            ) {
                await markNotificationAsRead(
                    notification.notificationId
                );
            }

            const notificationType = String(
                notification?.notificationType ||
                ""
            ).toUpperCase();

            if (REMARK_NOTICE_TYPES.includes(notificationType)) {
                // Added by Srishti Nigam | 04-Dec-2026 - remark notice is deleted on click, remove it from the page at once.
                removeRemarkNoticeFromList(notification);
            } else {
                setSystemNotifications((prev) =>
                    prev.map((item) =>
                        item.notificationId ===
                        notification.notificationId
                            ? {
                                ...item,
                                isRead: true
                            }
                            : item
                    )
                );
            }

            window.dispatchEvent(
                new Event("notification-read")
            );

            // Added by Srishti Nigam | 04-Dec-2026 - remark workflow notification click navigation (direct form open, notification vanish).
            // Remark workflow - Admin / Team Lead: open the remark of this student directly (Accept / Reject).
            if (notificationType === "TECHNICAL_REMARK_APPROVAL_REQUIRED") {
                const base = role === "ADMIN" ? "/admin/my-meetings" : "/COUNSELLOR/my-meetings";
                navigate(`${base}?status=COMPLETED&reviewStudent=${notification?.studentPersonId ?? ""}`);
                return;
            }

            // Remark workflow - Counsellor: technical assessment done -> open remark form directly.
            if (isCounsellorRole(role) && notificationType === "TECHNICAL_ASSESSMENT_COMPLETED") {
                navigate(`/COUNSELLOR/my-meetings?status=COMPLETED&remarkStudent=${notification?.studentPersonId ?? ""}`);
                return;
            }

            // Remark workflow - Counsellor: accepted / rejected. The notification is deleted by the
            // backend on click, so remove it from the list at once and open the application form.
            if (isCounsellorRole(role) && ["TECHNICAL_REMARK_APPROVED", "TECHNICAL_REMARK_REJECTED"].includes(notificationType)) {
                setSystemNotifications((prev) =>
                    prev.filter((item) => item.notificationId !== notification.notificationId)
                );
                if (notification?.studentPersonId) navigate(`/COUNSELLOR/application/${notification.studentPersonId}`);
                return;
            }

            if (
                // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
                isCounsellorRole(role) &&
                notificationType ===
                "MEETING_REMINDER"
            ) {
                navigate("/COUNSELLOR/my-meetings");
                return;
            }

        } catch (error) {

            console.error(
                "Failed to process notification:",
                error
            );
        }
    };

    // =====================================================
    // added by shweta TRAINER SPECIFIC NOTIFICATION HANDLER
    // =====================================================
    // Added by Srishti Nigam | 04-Dec-2026 - Admin / Team Lead: open the student's full application from the meeting notification.
    const handleOpenApplicationNotification = async (notification) => {
        if (!notification?.studentPersonId) return;

        try {
            if (notification.notificationId && notification.isRead !== true) {
                await markNotificationAsRead(notification.notificationId);
                window.dispatchEvent(new Event("notification-read"));
            }
        } catch (error) {
            console.error("Failed to mark notification read:", error);
        }

        navigate(
            role === "ADMIN"
                ? `/admin/applications/${notification.studentPersonId}`
                : `/COUNSELLOR/full-application/${notification.studentPersonId}`
        );
    };

    const handleViewMeetingNotification = async (
        notification
    ) => {

        if (!notification) {
            return;
        }

        try {

            if (
                notification.notificationId &&
                notification.isRead !== true
            ) {
                await markNotificationAsRead(
                    notification.notificationId
                );
            }

            setSystemNotifications((prev) =>
                prev.map((item) =>
                    item.notificationId ===
                    notification.notificationId
                        ? {
                            ...item,
                            isRead: true
                        }
                        : item
                )
            );


            window.dispatchEvent(
                new Event("notification-read")
            );

            if (role === "ADMIN") {
                navigate("/admin/my-meetings");
                return;
            }

            // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
            if (isCounsellorRole(role)) {
                navigate("/COUNSELLOR/my-meetings");
                return;
            }

            if (role === "TRAINER") {
                navigate("/trainer/my-meetings");
                return;
            }

        } catch (error) {

            console.error(
                "Failed to open meeting:",
                error
            );
        }
    };
// added by shweta

    const getNotificationType = (notification) =>
        String(
            notification?.notificationType ??
            notification?.notification_type ??
            notification?.type ??
            ""
        ).trim().toUpperCase();


    const isSalesNotification = (notification) => {

        const notificationType = String(
            notification?.notificationType ??
            notification?.notification_type ??
            notification?.type ??
            ""
        ).toUpperCase();

        return notificationType.startsWith("SALES_");
    };


    // =====================================================
    // COUNSELLOR MEETING SCHEDULE HANDLER (STUDENT APPLICATION)
    // =====================================================
    const handleScheduleMeeting = async (notification) => {
        try {
            if (
                notification?.notificationId &&
                notification?.isRead !== true
            ) {
                await markNotificationAsRead(
                    notification.notificationId
                );

                // Added by Srishti Nigam | 04-Dec-2026 - "Remark Approved" notice is deleted once opened, even if the meeting is not scheduled yet.
                if (REMARK_NOTICE_TYPES.includes(getNotificationType(notification))) {
                    removeRemarkNoticeFromList(notification);
                } else {
                    setSystemNotifications((prev) =>
                        prev.map((item) =>
                            item.notificationId ===
                            notification.notificationId
                                ? {
                                    ...item,
                                    isRead: true
                                }
                                : item
                        )
                    );
                }

                window.dispatchEvent(
                    new Event("notification-read")
                );
            }

            if (!notification?.studentPersonId) {
                console.error(
                    "Student person ID is missing from application notification."
                );
                return;
            }

            navigate(
                `/COUNSELLOR/application/${notification.studentPersonId}`
            );

        } catch (error) {
            console.error(
                "Failed to open Schedule Meeting:",
                error
            );
        }
    };


    // =====================================================
    // FOLLOW-UP NOTIFICATION CLICK
    // =====================================================

    const handleFollowupNotification = async (
        notification
    ) => {

        if (!notification) {
            return;
        }

        try {

            if (
                notification.notificationId &&
                notification.isRead !== true
            ) {

                await markNotificationAsRead(
                    notification.notificationId
                );
            }

            window.dispatchEvent(
                new Event("notification-read")
            );

            if (notification.followupId) {

                navigate(
                    `/leads/${notification.leadPersonId}/followups`
                );

                return;
            }

            if (notification.leadPersonId) {

                navigate(
                    `/leads/${notification.leadPersonId}`
                );
            }

        } catch (error) {

            console.error(
                "Failed to process follow-up notification:",
                error
            );
        }
    };


    // =====================================================
    // ADMIN ESCALATION HELPERS
    // =====================================================

    const getUniqueEscalations = (
        notifications
    ) => {

        const uniqueEscalations =
            new Map();

        notifications.forEach(
            (notification) => {

                const leadPersonId =
                    notification?.leadPersonId;

                if (!leadPersonId) {
                    return;
                }

                if (
                    !uniqueEscalations.has(
                        leadPersonId
                    )
                ) {

                    uniqueEscalations.set(
                        leadPersonId,
                        notification
                    );
                }
            }
        );

        return Array.from(
            uniqueEscalations.values()
        );
    };


    const getCounsellorName = (notification) => {

        if (notification?.counsellorName) {
            return notification.counsellorName;
        }

        if (notification?.employeeName) {
            return notification.employeeName;
        }

        if (notification?.consultantName) {
            return notification.consultantName;
        }

        const message = notification?.message || "";

        let match = message.match(
            /pending with (.+?) for more than 48 hours/i
        );

        if (match?.[1]) {
            return match[1].trim().replace(/[.,]+$/, "");
        }

        match = message.match(
            /assigned counsellor\s*:\s*(.+?)(?:\.|$)/i
        );

        if (match?.[1]) {
            return match[1].trim();
        }

        return "Unknown Counsellor";
    };


    const getScheduledTime = (
        notification
    ) => {

        return (
            notification?.nextFollowupAt ||
            notification?.callbackScheduledAt ||
            notification?.followupScheduledAt ||
            notification?.scheduledAt ||
            notification?.followUpScheduledAt ||
            null
        );
    };


    const getOverdueHours = (
        notification
    ) => {

        const scheduledAt =
            getScheduledTime(notification);

        if (!scheduledAt) {
            return null;
        }

        const scheduledTime = parseUtcDateTime(scheduledAt)?.getTime();

        if (scheduledTime == null) {
            return null;
        }

        if (
            Number.isNaN(
                scheduledTime
            )
        ) {
            return null;
        }

        const difference =
            Date.now() -
            scheduledTime;

        if (difference <= 0) {
            return 0;
        }

        return Math.floor(
            difference /
            (1000 * 60 * 60)
        );
    };


    // =====================================================
    // LOAD NOTIFICATIONS
    // =====================================================

    const loadNotifications = async (
        background = false
    ) => {

        try {

            if (!background) {

                setLoading(true);

            } else {

                setRefreshing(true);

            }

            // Added by Shweta - Sales roles use only their own Sales notifications
            if (isSalesRole) {

                const salesData =
                    await getMyNotifications();

                const salesNotifications =
                    Array.isArray(salesData?.notifications)
                        ? salesData.notifications
                        : Array.isArray(salesData?.content)
                            ? salesData.content
                            : Array.isArray(salesData)
                                ? salesData
                                : [];

                const filteredSalesNotifications =
                    salesNotifications.filter(
                        isSalesNotification
                    );

                setSystemNotifications(
                    filteredSalesNotifications
                );

                // Sales roles must never see counsellor follow-up data.
                setTodayReminders([]);
                setPendingReminders([]);
                setFollowupNotifications([]);
                setSmsReplyNotifications([]);
                setCallbackNotifications([]);
                setAssessmentNotifications([]);
                setEscalatedNotifications([]);
                setEscalatedCount(0);

                return;
            }

            // Added by Shweta - 2026-11-28
            // Project Coordinator and Candidate Coordinator see only
            // notifications belonging to their logged-in person.
            if (isPersonalNotificationsRole) {

                const coordinatorData = await getMyNotifications();

                const coordinatorNotifications =
                    Array.isArray(coordinatorData?.notifications)
                        ? coordinatorData.notifications
                        : Array.isArray(coordinatorData?.content)
                            ? coordinatorData.content
                            : Array.isArray(coordinatorData)
                                ? coordinatorData
                                : [];

                setSystemNotifications(coordinatorNotifications);

                // These roles do not use Lead/Counsellor notification sections.
                setTodayReminders([]);
                setPendingReminders([]);
                setFollowupNotifications([]);
                setSmsReplyNotifications([]);
                setCallbackNotifications([]);
                setAssessmentNotifications([]);
                setEscalatedNotifications([]);
                setEscalatedCount(0);

                return;
            }

            const data =
                await getNotificationPage();

            // =================================================
            // TODAY FOLLOW-UPS (COUNSELLOR / EMPLOYEE ONLY)
            // =================================================

            const rawToday =
                Array.isArray(data?.today)
                    ? data.today
                    : [];


            if (role !== "ADMIN" && role !== "TRAINER") {

                setTodayReminders(
                    getUniquePersons(
                        rawToday
                    ).filter((reminder) =>
                        !HIDE_SEEN_FOLLOWUP_CARDS ||
                        !seenFollowupKeysAtOpenRef.current.has(
                            getReminderCardKey(reminder)
                        )
                    )
                );

            } else {

                setTodayReminders([]);

            }


            // =================================================
            // PENDING FOLLOW-UPS (COUNSELLOR / EMPLOYEE ONLY)
            // =================================================

            const rawPending =
                Array.isArray(data?.pending)
                    ? data.pending
                    : [];


            if (role !== "ADMIN" && role !== "TRAINER") {

                setPendingReminders(
                    getUniquePersons(
                        rawPending
                    ).filter((reminder) =>
                        !HIDE_SEEN_FOLLOWUP_CARDS ||
                        !seenFollowupKeysAtOpenRef.current.has(
                            getReminderCardKey(reminder)
                        )
                    )
                );

                // Added by Srishti Nigam | 04-Dec-2026 - opened from the bell: remember these cards as seen (hidden from the next visit).
                if (
                    HIDE_SEEN_FOLLOWUP_CARDS &&
                    openedFromBellRef.current &&
                    !followupCardsMarkedSeenRef.current
                ) {
                    followupCardsMarkedSeenRef.current = true;

                    try {
                        const seenKeys = readSeenFollowupKeys();

                        [
                            ...getUniquePersons(rawToday),
                            ...getUniquePersons(rawPending)
                        ].forEach((reminder) =>
                            seenKeys.add(getReminderCardKey(reminder))
                        );

                        localStorage.setItem(
                            followupSeenStorageKey,
                            JSON.stringify(Array.from(seenKeys).slice(-500))
                        );
                    } catch (error) {
                        console.error("Failed to remember seen followup cards:", error);
                    }
                }

            } else {

                setPendingReminders([]);

            }


            // =================================================
            // SYSTEM & MEETING NOTIFICATIONS (TRAINER / COUNSELLOR / STUDENT)
            // =================================================

            const allNotifications = Array.isArray(data?.notifications)
                ? data.notifications
                : Array.isArray(data?.content)
                    ? data.content
                    : Array.isArray(data)
                        ? data
                        : [];


// Added by Shweta - 2026-10-24
// Show Sales lifecycle expiry notifications to Admin only.
// Preserve existing application and meeting notifications.
            const filteredSystemNotifications =
                allNotifications.filter((notification) => {

                    const notificationType = getNotificationType(notification);

                    const isCommonNotification = [
                        "APPLICATION_SUBMITTED",
                        "MEETING_SCHEDULED",
                        "MEETING_REMINDER",
                        "TECHNICAL_ASSESSMENT_COMPLETED",
                        "TECHNICAL_REMARK_APPROVAL_REQUIRED",
                        "TECHNICAL_REMARK_APPROVED",
                        "TECHNICAL_REMARK_REJECTED"
                    ].includes(notificationType);

                    const isAdminSalesLifecycleNotification =
                        role === "ADMIN" &&
                        [
                            "SALES_INITIAL_90_EXPIRED",
                            "SALES_RESHUFFLE_60_EXPIRED",
                            "SALES_ADMIN_150_EXPIRED"
                        ].includes(notificationType);

                    // Added by Srishti Nigam | 04-Dec-2026 - an already-seen remark workflow notification is never shown again.
                    const isSeenRemarkNotice =
                        [
                            "TECHNICAL_ASSESSMENT_COMPLETED",
                            "TECHNICAL_REMARK_APPROVAL_REQUIRED",
                            "TECHNICAL_REMARK_APPROVED",
                            "TECHNICAL_REMARK_REJECTED"
                        ].includes(notificationType) &&
                        notification?.isRead === true;

                    if (isSeenRemarkNotice) {
                        return false;
                    }

                    return (
                        isCommonNotification ||
                        isAdminSalesLifecycleNotification
                    );
                });

            const assessmentRequiredNotifications =
                allNotifications.filter((notification) => {

                    const notificationType =
                        String(
                            notification?.notificationType ??
                            notification?.notification_type ??
                            notification?.type ??
                            ""
                        ).toUpperCase();

                    return notificationType === "ASSESSMENT_REQUIRED";
                });

// Added by Srishti - 06 Oct 2026 - Assessment Required belongs to batch scheduling section
            // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
            if (isCounsellorRole(role)) {
                setAssessmentNotifications(
                    assessmentRequiredNotifications
                );} else {
                setAssessmentNotifications([]);
            }
            setSystemNotifications(
                filteredSystemNotifications
            );

            // =================================================
            // NORMAL FOLLOW-UP NOTIFICATIONS (COUNSELLOR)
            // =================================================

            if (role !== "ADMIN" && role !== "TRAINER") {

                const normalFollowupNotifications =
                    allNotifications.filter(
                        (notification) =>
                            notification?.notificationType ===
                            "FOLLOWUP" &&
                            notification?.actionResult !==
                            "SMS_REPLIED" &&
                            notification?.isRead !== true
                    );

                setFollowupNotifications(
                    normalFollowupNotifications
                );


                // =================================================
                // SMS REPLY FOLLOW-UP NOTIFICATIONS (COUNSELLOR)
                // =================================================

                const smsReplyReminders = [
                    ...rawToday,
                    ...rawPending
                ].filter(
                    (reminder) =>
                        reminder?.actionResult === "SMS_REPLIED" &&
                        reminder?.nextFollowupAt
                );

                const uniqueSmsReplies = [];

                const smsReplyKeys = new Set();

                smsReplyReminders.forEach((reminder) => {

                    const personId =
                        reminder?.personId;

                    const followupTime =
                        reminder?.nextFollowupAt;

                    const key =
                        `${personId}_${followupTime}`;

                    if (!smsReplyKeys.has(key)) {

                        smsReplyKeys.add(key);

                        uniqueSmsReplies.push({
                            ...reminder,

                            leadPersonId:
                            reminder?.personId,

                            notificationType:
                                "FOLLOWUP",

                            title:
                                "SMS Reply Received",

                            message:
                                "SMS reply received. Follow-up has been scheduled.",

                            isRead:
                                false,

                            createdAt:
                            reminder?.reminderTime
                        });
                    }
                });

                setSmsReplyNotifications(
                    uniqueSmsReplies
                );

            } else {

                setFollowupNotifications([]);

                setSmsReplyNotifications([]);

            }


            // =================================================
            // CALLBACK NOTIFICATIONS (COUNSELLOR)
            // =================================================

            if (role !== "ADMIN" && role !== "TRAINER") {

                const todayCallbacks =
                    rawToday
                        .filter(
                            (reminder) =>
                                reminder?.callbackScheduledAt &&
                                reminder?.actionResult === "CALLBACK_REQUESTED"
                        )
                        .map(
                            (reminder) => ({

                                notificationId:
                                    null,

                                notificationType:
                                    "CALLBACK_REMINDER",

                                title:
                                    "Callback Scheduled",

                                message:
                                    "Callback is scheduled.",

                                isRead:
                                    false,

                                createdAt:
                                    reminder?.reminderTime ||
                                    reminder?.callbackScheduledAt,

                                leadPersonId:
                                reminder?.personId,

                                followupScheduledAt:
                                reminder?.callbackScheduledAt,

                                callbackScheduledAt:
                                reminder?.callbackScheduledAt,

                                personId:
                                reminder?.personId,

                                firstName:
                                reminder?.firstName,

                                middleName:
                                reminder?.middleName,

                                lastName:
                                reminder?.lastName,

                                email:
                                reminder?.email,

                                phone:
                                reminder?.phone
                            })
                        );

                const notificationCallbacks =
                    allNotifications.filter(
                        (notification) =>
                            (
                                notification?.notificationType ===
                                "CALLBACK_REMINDER" ||

                                notification?.notificationType ===
                                "CALLBACK_DUE"
                            )
                            &&
                            notification?.isRead !== true
                    );

                const mergedCallbacks = [

                    ...todayCallbacks,

                    ...notificationCallbacks

                ];

                const uniqueCallbacks = [];

                const callbackKeys =
                    new Set();

                mergedCallbacks.forEach(
                    (callback) => {

                        const leadId =
                            callback?.leadPersonId ||
                            callback?.personId;

                        const callbackTime =
                            callback?.callbackScheduledAt ||
                            callback?.followupScheduledAt ||
                            "";

                        const notificationType =
                            callback?.notificationType ||
                            "";

                        const key =
                            `${leadId}_${callbackTime}_${notificationType}`;

                        if (
                            !callbackKeys.has(
                                key
                            )
                        ) {

                            callbackKeys.add(
                                key
                            );

                            uniqueCallbacks.push(
                                callback
                            );
                        }
                    }
                );

                setCallbackNotifications(
                    uniqueCallbacks
                );

            } else {

                setCallbackNotifications([]);

            }


            // =================================================
            // ADMIN 48-HOUR ESCALATIONS
            // =================================================

            if (role === "ADMIN") {
                const escalations =
                    allNotifications.filter(
                        (notification) =>
                            notification?.notificationType ===
                            "FOLLOWUP_ESCALATED"
                    );

                const uniqueEscalations =
                    getUniqueEscalations(escalations);

                setEscalatedNotifications(uniqueEscalations);
                setEscalatedCount(uniqueEscalations.length);


            } else {

                setEscalatedNotifications([]);

                setEscalatedCount(0);

            }

        } catch (error) {

            console.error(
                "Failed to load notifications:",
                error
            );

        } finally {

            setLoading(false);

            setRefreshing(false);

        }
    };



    // =====================================================
    // INITIAL LOAD + AUTO REFRESH
    // =====================================================

    useEffect(() => {

        // Sales roles are handled by <SalesNotifications /> (own loading + polling)
        if (isSalesRole) {
            return;
        }

        loadNotifications(false);



        const interval =
            setInterval(
                () => {

                    loadNotifications(true);

                },
                30000
            );

        return () =>
            clearInterval(interval);

    }, []);


// Added by Shweta - 2026-10-24
// Open Admin Sales lifecycle modal from notification bell navigation.

    useEffect(() => {
        if (role !== "ADMIN") return;

        const assignmentId =
            location.state?.lifecycleAssignmentId;

        if (!assignmentId) return;

        setSalesLifecycleModalAssignmentId(assignmentId);

        navigate(location.pathname, {
            replace: true,
            state: null
        });
    }, [
        role,
        location.state,
        location.pathname,
        navigate
    ]);



    // =====================================================
    // COMPLETE REMINDER (FOLLOW-UP)
    // =====================================================

    const handleComplete = async (
        reminderId
    ) => {

        if (!reminderId) {

            console.error(
                "Reminder ID is missing"
            );

            return;
        }

        try {

            await completeReminder(
                reminderId
            );

            await loadNotifications();

        } catch (error) {

            console.error(
                "Failed to complete reminder:",
                error
            );

            showToast(
                "Failed to complete reminder.",
                "error"
            );
        }
    };


    // =====================================================
    // VIEW LEAD (ADMIN / COUNSELLOR)
    // =====================================================

    const handleViewLead = (
        leadPersonId
    ) => {

        if (!leadPersonId) {

            console.error(
                "Lead person ID is missing"
            );

            return;
        }

        if (role === "ADMIN") {

            navigate(
                `/admin/lead/${leadPersonId}`
            );

        } else {

            navigate(
                `/COUNSELLOR/lead/${leadPersonId}`
            );

        }
    };


    // =====================================================
    // CALLBACK NOTIFICATION HANDLER (COUNSELLOR)
    // =====================================================

    const handleCallbackNotification = async (
        notification
    ) => {

        try {

            if (
                notification?.notificationId &&
                notification?.isRead !== true
            ) {

                await markNotificationAsRead(
                    notification.notificationId
                );
            }

            window.dispatchEvent(
                new Event("notification-read")
            );

            if (!notification?.leadPersonId) {

                console.error(
                    "Lead person ID is missing from callback notification."
                );

                return;
            }

            if (role === "ADMIN") {

                navigate(
                    `/admin/lead/${notification.leadPersonId}`
                );

            } else {

                navigate(
                    `/COUNSELLOR/lead/${notification.leadPersonId}`
                );

            }

        } catch (error) {

            console.error(
                "Failed to process callback notification:",
                error
            );
        }
    };

    // =====================================================
    // ASSESSMENT SCHEDULING
    // =====================================================
    const handleAssessmentSchedule = async (notification) => {
        if (!notification?.batchId) {
            showToast(
                "Batch ID is missing from the assessment notification.",
                "error"
            );
            return;
        }

        try {
            if (
                notification.notificationId &&
                notification.isRead !== true
            ) {
                await markNotificationAsRead(
                    notification.notificationId
                );
            }

            setAssessmentNotifications((previous) =>
                previous.map((item) =>
                    item.notificationId === notification.notificationId
                        ? { ...item, isRead: true }
                        : item
                )
            );

            window.dispatchEvent(
                new Event("notification-read")
            );

            const assessmentWeek =
                Number(notification?.assessmentWeek) ||
                Number(
                    notification?.message?.match(/Week\s+(\d+)/i)?.[1]
                );

            if (!assessmentWeek) {
                showToast(
                    "Assessment week is missing from the notification.",
                    "error"
                );
                return;
            }

            navigate(
                `/COUNSELLOR/assessment-scheduling/${notification.batchId}?assessmentWeek=${assessmentWeek}`
            );

        } catch (error) {
            console.error(
                "Failed to open assessment scheduling:",
                error
            );

            showToast(
                "Unable to open assessment scheduling.",
                "error"
            );
        }
    };


    // =====================================================
    // ADMIN ACTIONS: COUNSELLOR ASSIGNMENT & RESET
    // =====================================================

    const loadCounsellors = async () => {

        try {

            setLoadingCounsellors(true);

            const response =
                await employeeService.getCounsellors();

            const data =
                Array.isArray(
                    response?.data
                )
                    ? response.data
                    : [];

            setCounsellors(
                data
            );

        } catch (error) {

            console.error(
                "Failed to load counsellors:",
                error
            );

            setCounsellors([]);

            showToast(
                "Failed to load counsellors.",
                "error"
            );

        } finally {

            setLoadingCounsellors(false);

        }
    };

    // =====================================================
    // OPEN ASSIGN
    // =====================================================

    const handleOpenAssign = async (
        notification
    ) => {

        if (!notification?.notificationId) {

            showToast(
                "Notification ID is missing.",
                "error"
            );

            return;
        }

        if (
            assigningNotificationId ===
            notification.notificationId
        ) {

            setAssigningNotificationId(null);

            setSelectedCounsellor("");

            return;
        }

        setAssigningNotificationId(
            notification.notificationId
        );

        setSelectedCounsellor("");

        if (
            counsellors.length === 0
        ) {

            await loadCounsellors();

        }
    };

    // =====================================================
    // CLOSE ASSIGN
    // =====================================================


    const handleCloseAssign = () => {

        if (actionLoading) {
            return;
        }

        setAssigningNotificationId(null);

        setSelectedCounsellor("");

    };


    // =====================================================
    // RESET FOLLOW-UP
    // =====================================================


    const handleResetCycle = async (
        notification
    ) => {

        const personId =
            notification?.leadPersonId;

        if (!personId) {

            showToast(
                "Lead person ID is missing.",
                "error"
            );

            return;
        }

        const confirmed =
            window.confirm(
                "Reset the follow-up cycle for this lead?"
            );

        if (!confirmed) {
            return;
        }

        try {

            setActionLoading(true);

            await resetFollowupCycle(
                personId
            );

            setEscalatedNotifications(
                (previous) =>
                    previous.filter(
                        (item) =>
                            item?.leadPersonId !==
                            personId
                    )
            );

            setEscalatedCount(
                (previous) =>
                    Math.max(
                        0,
                        previous - 1
                    )
            );

            setAssigningNotificationId(null);

            setSelectedCounsellor("");

            await loadNotifications();

            showToast(
                "Follow-up cycle reset successfully.",
                "success"
            );

        } catch (error) {

            console.error(
                "Failed to reset follow-up cycle:",
                error
            );

            console.error(
                "SERVER RESPONSE:",
                error?.response?.data
            );


            showToast(
                error?.response?.data?.message ||
                error?.response?.data ||
                "Failed to reset follow-up cycle.",
                "error"
            );

        } finally {

            setActionLoading(false);

        }
    };

    // =====================================================
    // ASSIGN + RESET
    // =====================================================

    const handleAssignAndReset = async (
        notification
    ) => {

        const notificationId =
            notification?.notificationId;

        const leadPersonId =
            notification?.leadPersonId;

        if (!notificationId) {

            showToast(
                "Notification ID is missing.",
                "error"
            );

            return;
        }

        if (!leadPersonId) {

            showToast(
                "Lead person ID is missing.",
                "error"
            );

            return;
        }

        if (!selectedCounsellor) {

            showToast(
                "Please select a counsellor.",
                "error"
            );

            return;
        }

        const employeePersonId =
            Number(
                selectedCounsellor
            );

        if (
            Number.isNaN(
                employeePersonId
            )
        ) {

            showToast(
                "Invalid counsellor selected.",
                "error"
            );
            return;
        }

        try {

            setActionLoading(true);

            await reassignCounsellor(
                notificationId,
                employeePersonId
            );

            setEscalatedNotifications(
                (previous) =>
                    previous.filter(
                        (item) =>
                            item?.leadPersonId !==
                            leadPersonId
                    )
            );

            setEscalatedCount(
                (previous) =>
                    Math.max(
                        0,
                        previous - 1
                    )
            );

            setAssigningNotificationId(null);

            setSelectedCounsellor("");

            await loadNotifications();

            showToast(
                "Counsellor assigned and follow-up cycle reset successfully.",
                "success"
            );

        } catch (error) {

            console.error(
                "Failed to assign counsellor:",
                error
            );

            console.error(
                "SERVER RESPONSE:",
                error?.response?.data
            );

            showToast(
                error?.response?.data?.message ||
                error?.response?.data ||
                "Failed to assign counsellor.",
                "error"
            );

        } finally {

            setActionLoading(false);

        }
    };
// Added by Shweta - Handle actions opened from the notification bell
    useEffect(() => {
        const actionContext = location.state?.notificationAction;

        if (!actionContext?.actionKey || !actionContext?.notification) {
            return;
        }

        const notification = actionContext.notification;
        const actionKey = String(actionContext.actionKey)
            .trim()
            .toUpperCase();

        // Clear the navigation state to prevent repeated execution.
        navigate(location.pathname, {
            replace: true,
            state: null
        });

        switch (actionKey) {
            case "VIEW_MEETING":
                void handleViewMeetingNotification(notification);
                break;

            case "SCHEDULE_MEETING":
                void handleScheduleMeeting(notification);
                break;

            // Added by Srishti Nigam | 04-Dec-2026 - handle Add Remark / Review Remark actions from the bell.
            case "OPEN_APPLICATION":
                void handleOpenApplicationNotification(notification);
                break;

            case "REMARK_FORM":
            case "REVIEW_REMARK":
                void handleSystemNotification(notification);
                break;

            case "SCHEDULE_ASSESSMENT":
                void handleAssessmentSchedule(notification);
                break;

            case "VIEW_FOLLOWUP":
                void handleFollowupNotification(notification);
                break;

            case "VIEW_LEAD":
                handleViewLead(notification.leadPersonId);
                break;

            case "RESET_FOLLOWUP":
                void handleResetCycle(notification);
                break;

            case "ASSIGN_COUNSELLOR":
                void handleOpenAssign(notification);
                break;

            case "VIEW_CALLBACK":
                void handleCallbackNotification(notification);
                break;

            case "VIEW_NOTIFICATION":
                void handleSystemNotification(notification);
                break;

// Added by Shweta - Handle Sales notification actions
            case "MARKETING_PENDING": {
                const personId =
                    notification.studentPersonId ??
                    notification.candidatePersonId ??
                    notification.personId;

                if (!personId) {
                    console.error(
                        "Candidate person ID missing from Sales notification:",
                        notification
                    );
                    showToast(
                        "Candidate details are missing from this notification.",
                        "error"
                    );
                    break;
                }

                navigate(
                    `/sales/employee/students/${personId}`,
                    {
                        state: {
                            mode: "create",
                            notification
                        }
                    }
                );
                break;
            }

            case "VIEW_INTERVIEW":
                // The SalesNotifications component must handle this action
                // using its existing interview details/modal logic.
                console.warn(
                    "VIEW_INTERVIEW needs the SalesNotifications action handler."
                );
                break;

            default:
                console.warn(
                    "No notification action handler registered:",
                    actionKey
                );
        }
        // Intentionally process the action once per navigation-state change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.key]);

// Sales roles render their own notification screen.
// IMPORTANT: Keep this after all Hooks.
    if (isSalesRole) {
        return <SalesNotifications />;
    }



    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {

        return (

            <div className="notifications-page">

                <div className="empty-card">

                    <h3>
                        Loading Notifications...
                    </h3>

                </div>

            </div>

        );
    }


    // =====================================================
    // MAIN PAGE JSX
    // =====================================================

    return (

        <div className="notifications-page">


            {/* Added by Shweta - 2026-10-24 */}
            {/* Admin Sales Lifecycle Review Modal */}

            {role === "ADMIN" && salesLifecycleModalAssignmentId && (
                <SalesLifecycleReviewModal
                    assignmentId={salesLifecycleModalAssignmentId}
                    onClose={() => {
                        setSalesLifecycleModalAssignmentId(null);
                    }}
                    onCompleted={() => {
                        setSalesLifecycleModalAssignmentId(null);
                        void loadNotifications(true);
                    }}
                />
            )}


            {absenceModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(15, 23, 42, 0.55)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 2000
                    }}
                >
                    <div
                        style={{
                            background: "#fff",
                            borderRadius: "10px",
                            padding: "24px",
                            width: "min(480px, 92vw)",
                            maxHeight: "90vh",
                            overflowY: "auto"
                        }}
                    >
                        <h3 style={{ marginTop: 0 }}>Update Follow-Up</h3>

                        <p style={{ fontSize: "14px", color: "#475569", whiteSpace: "pre-line" }}>
                            {`${absenceModal.studentName} (ID: ${absenceModal.studentPersonId})\nBatch: ${absenceModal.batchName}\nAbsent: ${absenceModal.absentDates.map((d) => formatUtcDate(d)).join(", ")}`}
                        </p>

                        {absenceModal.followUpSubmitted ? (
                            <>
                                <p style={{ whiteSpace: "pre-line" }}>
                                    {`Follow-up already submitted on ${formatUtcDateTime(absenceModal.followUpAt)}\nContacted: ${absenceModal.contacted ? "Yes" : "No"}\nResult: ${absenceModal.followUpResult}\nRemarks: ${absenceModal.counsellorRemarks || "-"}`}
                                </p>
                                <div style={{ textAlign: "right" }}>
                                    <button type="button" onClick={() => setAbsenceModal(null)}>
                                        Close
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div style={{ marginBottom: "14px" }}>
                                    <strong>Did you contact the student?</strong>
                                    <div style={{ display: "flex", gap: "20px", marginTop: "6px" }}>
                                        <label>
                                            <input
                                                type="radio"
                                                name="absenceContacted"
                                                checked={absenceForm.contacted === "YES"}
                                                onChange={() => setAbsenceForm((prev) => ({ ...prev, contacted: "YES" }))}
                                            /> Yes
                                        </label>
                                        <label>
                                            <input
                                                type="radio"
                                                name="absenceContacted"
                                                checked={absenceForm.contacted === "NO"}
                                                onChange={() => setAbsenceForm((prev) => ({ ...prev, contacted: "NO" }))}
                                            /> No
                                        </label>
                                    </div>
                                </div>

                                <div style={{ marginBottom: "14px" }}>
                                    <strong>Follow-Up Result</strong>
                                    <input
                                        type="text"
                                        maxLength={255}
                                        placeholder="e.g. Student will rejoin from Monday"
                                        value={absenceForm.followUpResult}
                                        onChange={(e) => setAbsenceForm((prev) => ({ ...prev, followUpResult: e.target.value }))}
                                        style={{ width: "100%", padding: "8px", marginTop: "6px", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div style={{ marginBottom: "18px" }}>
                                    <strong>Counsellor Remarks</strong>
                                    <textarea
                                        rows={3}
                                        placeholder="Add remarks"
                                        value={absenceForm.counsellorRemarks}
                                        onChange={(e) => setAbsenceForm((prev) => ({ ...prev, counsellorRemarks: e.target.value }))}
                                        style={{ width: "100%", padding: "8px", marginTop: "6px", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                    <button type="button" onClick={() => setAbsenceModal(null)} disabled={absenceSubmitting}>
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        className="schedule-notification-btn"
                                        onClick={handleSubmitAbsenceFollowUp}
                                        disabled={absenceSubmitting}
                                    >
                                        {absenceSubmitting ? "Saving..." : "Submit Follow-Up"}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {assessmentNotification && (
                <AssessmentScheduleModal
                    notification={assessmentNotification}
                    onClose={() =>
                        setAssessmentNotification(null)
                    }
                />
            )}

            <div className="notifications-card-wrapper">


                {/* ================================================= */}
                {/* HEADER SECTION */}
                {/* ================================================= */}

                <div className="card-header">

                    <div>

                        <PageTitle
                            title="Notifications"
                        />


                    </div>


                    <div className="header-actions" data-refreshing={refreshing ? "true" : "false"}>



                        <button
                            type="button"
                            className="back-btn"
                            onClick={() =>
                                navigate(-1)
                            }
                        >

                            ← Back

                        </button>

                    </div>

                </div>


                {/* ================================================= */}
                {/* SYSTEM & MEETING NOTIFICATIONS (TRAINER / COUNSELLOR / STUDENT) */}
                {/* ================================================= */}

                <section className="notification-section">

                    <div
                        className="section-header section-header-toggle accent-blue"
                        role="button"
                        tabIndex={0}
                        aria-expanded={isSectionOpen("sec0")}
                        onClick={() => toggleSection("sec0")}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                toggleSection("sec0");
                            }
                        }}
                    >

                        <div className="section-title">

                            <span className="status-dot blue" />
                            {/* added by shweta for sales module*/}
                            <h2>
                                {isSalesRole
                                    ? "Sales Updates & Alerts"
                                    : "Latest Alerts & Updates"}
                            </h2>

                        </div>

                        <span className="count-badge today">
                            {systemNotifications.length}
                        </span>

                        <span className={`section-chevron ${isSectionOpen("sec0") ? "open" : ""}`} aria-hidden="true">▾</span>
                    </div>
                    {isSectionOpen("sec0") && (
                        <div className="section-body">


                            {systemNotifications.length === 0 ? (

                                <div className="empty-card">

                                    <h3>
                                        No New Notifications
                                    </h3>

                                    <p>
                                        You're all caught up.
                                    </p>

                                </div>

                            ) : (

                                <div className="notification-grid notification-feed">

                                    {systemNotifications.map(
                                        (notification) => {

                                            // Colour / icon / label by notification kind.
                                            const tone = getNotificationTone(notification);
                                            const ToneIcon = tone.Icon;

                                            return (

                                                <div
                                                    key={
                                                        notification.notificationId
                                                    }
                                                    className={
                                                        `system-notification-card nt-${tone.tone} ${
                                                            notification.isRead
                                                                ? "read"
                                                                : "unread"
                                                        } ${
                                                            role === "TRAINER"
                                                                ? "trainer-system-notification-card"
                                                                : ""
                                                        }`
                                                    }
                                                    onClick={
                                                        (
                                                            getNotificationType(notification) === "MEETING_SCHEDULED"||
                                                            getNotificationType(notification) === "MEETING_REMINDER"
                                                        )
                                                            ? undefined
                                                            :role !== "TRAINER"
                                                                ? () => handleSystemNotification(notification)
                                                                : undefined
                                                    }
                                                >

                                                    <div className="system-notification-icon">

                                                        <ToneIcon size={20} />

                                                    </div>


                                                    <div className="system-notification-content">

                                                        <div className="system-notification-title-row">

                                                            <h3>
                                                                {
                                                                    notification.title
                                                                }
                                                            </h3>

                                                            <span className="system-notification-meta">
                                                    <span className="nt-chip">
                                                        {tone.label}
                                                    </span>

                                                                {!notification.isRead && (
                                                                    <span className="system-notification-dot" />
                                                                )}
                                                </span>

                                                        </div>


                                                        <p
                                                            style={
                                                                String(notification.notificationType || "").startsWith("STUDENT_ABSENCE")
                                                                    ? { whiteSpace: "pre-line" }
                                                                    : undefined
                                                            }
                                                        >
                                                            {
                                                                notification.message
                                                            }
                                                        </p>


                                                        <span className="system-notification-date">

                                                {
                                                    notification.createdAt
                                                        ? formatUtcDateTime(notification.createdAt)
                                                        : "-"
                                                }

                                            </span>


                                                        {/* Added by Shweta */}
                                                        {/* ADMIN / TRAINER VIEW MEETING ACTION */}
                                                        {/* Added by Srishti Nigam - 26 Nov 2026 - Team Lead also gets View Meeting + Open Application like Admin */}
                                                        {(
                                                                role === "ADMIN" ||
                                                                role === "TRAINER" ||
                                                                role === "COUNSELLOR_TEAM_LEAD"
                                                            ) &&
                                                            (
                                                                notification?.notificationType ===
                                                                "MEETING_SCHEDULED" ||
                                                                notification?.notificationType ===
                                                                "MEETING_REMINDER"
                                                            ) && (

                                                                <div className="system-notification-actions">

                                                                    <button
                                                                        type="button"
                                                                        className="schedule-notification-btn"
                                                                        onClick={(event) => {

                                                                            event.stopPropagation();

                                                                            handleViewMeetingNotification(
                                                                                notification
                                                                            );

                                                                        }}
                                                                    >

                                                                        <FiCalendar size={15} />

                                                                        View Meeting

                                                                    </button>

                                                                </div>
                                                            )
                                                        }


                                                        {/* Added by Srishti Nigam - 26 Nov 2026 - Team Lead: open student's Full Registration Application from the meeting notification */}
                                                        {/* Added by Srishti Nigam | 04-Dec-2026 - Admin AND Team Lead both get Open Application on the meeting notification */}
                                                        {(role === "COUNSELLOR_TEAM_LEAD" || role === "ADMIN") &&
                                                            notification?.notificationType === "MEETING_SCHEDULED" &&
                                                            notification?.studentPersonId && (
                                                                <div className="system-notification-actions">
                                                                    <button
                                                                        type="button"
                                                                        className="schedule-notification-btn"
                                                                        onClick={(event) => {
                                                                            event.stopPropagation();
                                                                            handleOpenApplicationNotification(notification);
                                                                        }}
                                                                    >
                                                                        Open Application
                                                                    </button>
                                                                </div>
                                                            )}

                                                        {/* Added by Shweta - 2026-10-24 */}
                                                        {/* Admin-only Sales lifecycle review notification */}
                                                        {role === "ADMIN" &&
                                                            [
                                                                "SALES_RESHUFFLE_60_EXPIRED",
                                                                "SALES_ADMIN_150_EXPIRED"
                                                            ].includes(
                                                                String(notification.notificationType || "").toUpperCase()
                                                            ) && (
                                                                <div className="system-notification-actions">
                                                                    <button
                                                                        type="button"
                                                                        className="schedule-notification-btn"

                                                                        onClick={async (event) => {
                                                                            event.stopPropagation();

                                                                            const assignmentId =
                                                                                notification.salesStudentAssignmentId ??
                                                                                notification.assignmentId;

                                                                            if (!assignmentId) {
                                                                                showToast(
                                                                                    "Sales assignment information is missing.",
                                                                                    "error"
                                                                                );
                                                                                return;
                                                                            }

                                                                            // Added by Shweta - 2026-10-24
                                                                            // Open modal instead of scrolling to page section.
// Added by Shweta - 2026-10-24
// Open Admin Sales Lifecycle Review Modal.

                                                                            setSalesLifecycleModalAssignmentId(assignmentId);

                                                                            if (
                                                                                notification.notificationId &&
                                                                                notification.isRead !== true
                                                                            ) {
                                                                                try {
                                                                                    await markNotificationAsRead(
                                                                                        notification.notificationId
                                                                                    );

                                                                                    setSystemNotifications((previous) =>
                                                                                        previous.map((item) =>
                                                                                            item.notificationId ===
                                                                                            notification.notificationId
                                                                                                ? { ...item, isRead: true }
                                                                                                : item
                                                                                        )
                                                                                    );

                                                                                    window.dispatchEvent(
                                                                                        new Event("notification-read")
                                                                                    );
                                                                                } catch (error) {
                                                                                    console.error(
                                                                                        "Unable to mark Sales notification read:",
                                                                                        error
                                                                                    );
                                                                                }
                                                                            }

                                                                        }}
                                                                    >
                                                                        <FiCalendar size={15} />
                                                                        Review Candidate
                                                                    </button>
                                                                </div>
                                                            )}






                                                        {/* COUNSELLOR: UPDATE ABSENCE FOLLOW-UP */}
                                                        {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
                                                        {isCounsellorRole(role) &&
                                                            notification?.notificationType === "STUDENT_ABSENCE_ALERT" && (
                                                                <div className="system-notification-actions">
                                                                    <button
                                                                        type="button"
                                                                        className="schedule-notification-btn"
                                                                        onClick={async (event) => {
                                                                            event.stopPropagation();
                                                                            await openAbsenceFollowUp(notification);
                                                                        }}
                                                                    >
                                                                        <FiPhone size={15} />
                                                                        Update Follow-Up
                                                                    </button>
                                                                </div>
                                                            )}

                                                        {/* Added by Srishti Nigam | 04-Dec-2026 - Add Remark / Review Remark buttons on notification cards. */}
                                                        {/* REMARK WORKFLOW BUTTONS */}
                                                        {isCounsellorRole(role) &&
                                                            notification?.notificationType === "TECHNICAL_ASSESSMENT_COMPLETED" && (
                                                                <div className="system-notification-actions">
                                                                    <button
                                                                        type="button"
                                                                        className="schedule-notification-btn"
                                                                        onClick={(event) => {
                                                                            event.stopPropagation();
                                                                            handleSystemNotification(notification);
                                                                        }}
                                                                    >
                                                                        <FiCalendar size={15} />
                                                                        Add Remark
                                                                    </button>
                                                                </div>
                                                            )}

                                                        {(role === "ADMIN" || role === "COUNSELLOR_TEAM_LEAD") &&
                                                            notification?.notificationType === "TECHNICAL_REMARK_APPROVAL_REQUIRED" && (
                                                                <div className="system-notification-actions">
                                                                    <button
                                                                        type="button"
                                                                        className="schedule-notification-btn"
                                                                        onClick={(event) => {
                                                                            event.stopPropagation();
                                                                            handleSystemNotification(notification);
                                                                        }}
                                                                    >
                                                                        <FiCalendar size={15} />
                                                                        Review Remark
                                                                    </button>
                                                                </div>
                                                            )}

                                                        {/* COUNSELLOR SCHEDULE MEETING ACTION */}
                                                        {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
                                                        {isCounsellorRole(role) &&
                                                            (
                                                                notification?.notificationType === "APPLICATION_SUBMITTED" ||
                                                                notification?.notificationType === "TECHNICAL_REMARK_APPROVED"
                                                            ) && (

                                                                notification?.meetingScheduled ? (

                                                                    <div className="meeting-notification-status" style={{whiteSpace:"nowrap"}}>
                                                                        Meeting Already Scheduled
                                                                    </div>

                                                                ) : (

                                                                    <div className="system-notification-actions">

                                                                        <button
                                                                            type="button"
                                                                            className="schedule-notification-btn"
                                                                            onClick={(event) => {

                                                                                event.stopPropagation();

                                                                                handleScheduleMeeting(
                                                                                    notification
                                                                                );

                                                                            }}
                                                                        >

                                                                            <FiCalendar size={15} />

                                                                            Schedule Meeting

                                                                        </button>

                                                                    </div>
                                                                )
                                                            )
                                                        }

                                                    </div>

                                                </div>

                                            );
                                        }
                                    )}

                                </div>

                            )}
                        </div>
                    )}
                </section>


                {/* ================================================= */}
                {/* ASSESSMENT SCHEDULING FOR BATCHES (COUNSELLOR ONLY) */}
                {/* ================================================= */}

                {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
                {isCounsellorRole(role) && !isPersonalNotificationsRole && (
                    <section className="notification-section assessment-batch-section">

                        <div
                            className="section-header section-header-toggle accent-blue"
                            role="button"
                            tabIndex={0}
                            aria-expanded={isSectionOpen("sec1")}
                            onClick={() => toggleSection("sec1")}
                            onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    toggleSection("sec1");
                                }
                            }}
                        >

                            <div className="section-title">
                                <span className="status-dot blue" />
                                <h2>Assessment Scheduling for Batches</h2>
                            </div>

                            <span className="count-badge today">
                                {assessmentNotifications.length}
                            </span>

                            <span className={`section-chevron ${isSectionOpen("sec1") ? "open" : ""}`} aria-hidden="true">▾</span>
                        </div>
                        {isSectionOpen("sec1") && (
                            <div className="section-body">

                                {assessmentNotifications.length === 0 ? (

                                    <div className="empty-card assessment-empty-card">
                                        <h3>No Assessment Scheduling Required</h3>
                                        <p>
                                            There are no batches waiting for assessment scheduling.
                                        </p>
                                    </div>

                                ) : (

                                    <div className="notification-grid assessment-batch-grid">

                                        {assessmentNotifications.map((notification) => (

                                            <div
                                                key={notification.notificationId}
                                                className={
                                                    `assessment-batch-card ${
                                                        notification.isRead ? "read" : "unread"
                                                    }`
                                                }
                                            >

                                                <div className="assessment-batch-card-header">
                                                    <div>
                                                <span className="assessment-batch-label">
                                                    ASSESSMENT REQUIRED
                                                </span>
                                                        <h3>
                                                            {notification.batchCode ||
                                                                `Batch ID: ${notification.batchId}`}
                                                        </h3>
                                                    </div>

                                                    {!notification.isRead && (
                                                        <span className="system-notification-dot" />
                                                    )}
                                                </div>

                                                <p className="assessment-batch-name">
                                                    {notification.batchName ||
                                                        "Batch assessment is ready to be scheduled."}
                                                </p>

                                                <p className="assessment-batch-message">
                                                    {notification.message}
                                                </p>

                                                <div className="assessment-batch-meta">
                                            <span>
                                                Week {notification.assessmentWeek || "-"}
                                            </span>
                                                    <span>
                                               {notification.createdAt
                                                   ? formatUtcDateTime(notification.createdAt)
                                                   : "-"}
                                            </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="schedule-notification-btn assessment-schedule-btn"
                                                    onClick={() =>
                                                        handleAssessmentSchedule(notification)
                                                    }
                                                >
                                                    <FiCalendar size={15} />
                                                    Schedule Assessment
                                                </button>

                                            </div>

                                        ))}

                                    </div>

                                )}

                            </div>
                        )}
                    </section>
                )}


                {/* ================================================= */}
                {/* TODAY'S FOLLOWUPS (COUNSELLOR ONLY - HIDDEN FOR ADMIN & TRAINER) */}
                {/* ================================================= */}

                {!isSalesRole &&
                    !isPersonalNotificationsRole &&
                    role !== "ADMIN" &&
                    role !== "TRAINER" && (

                        <section className="notification-section">

                            <div
                                className="section-header section-header-toggle accent-green"
                                role="button"
                                tabIndex={0}
                                aria-expanded={isSectionOpen("sec2")}
                                onClick={() => toggleSection("sec2")}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        toggleSection("sec2");
                                    }
                                }}
                            >

                                <div className="section-title">

                                    <span className="status-dot green" />

                                    <h2>
                                        Today's Followups
                                    </h2>

                                </div>


                                <span className="count-badge today">

                                {
                                    todayReminders.length
                                }

                            </span>

                                <span className={`section-chevron ${isSectionOpen("sec2") ? "open" : ""}`} aria-hidden="true">▾</span>
                            </div>
                            {isSectionOpen("sec2") && (
                                <div className="section-body">


                                    {
                                        todayReminders.length === 0

                                            ? (

                                                <div className="empty-card">

                                                    <h3>
                                                        🎉 No Followups Scheduled Today
                                                    </h3>

                                                    <p>
                                                        You're all caught up for today.
                                                    </p>

                                                </div>

                                            )

                                            : (

                                                <div className="notification-grid">

                                                    {
                                                        todayReminders.map(
                                                            (reminder) => (

                                                                <ReminderCard

                                                                    key={
                                                                        reminder.personId
                                                                    }

                                                                    reminder={
                                                                        reminder
                                                                    }

                                                                    type="TODAY"

                                                                    onComplete={
                                                                        handleComplete
                                                                    }

                                                                />

                                                            )
                                                        )
                                                    }

                                                </div>

                                            )
                                    }

                                </div>
                            )}
                        </section>

                    )}


                {/* ================================================= */}
                {/* INCOMPLETE FOLLOWUPS (COUNSELLOR ONLY - HIDDEN FOR ADMIN & TRAINER) */}
                {/* ================================================= */}

                {!isSalesRole &&
                    !isPersonalNotificationsRole &&
                    role !== "ADMIN" &&
                    role !== "TRAINER" && (

                        <section className="notification-section">

                            <div
                                className="section-header section-header-toggle accent-orange"
                                role="button"
                                tabIndex={0}
                                aria-expanded={isSectionOpen("sec3")}
                                onClick={() => toggleSection("sec3")}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        toggleSection("sec3");
                                    }
                                }}
                            >

                                <div className="section-title">

                                    <span className="status-dot orange" />

                                    <h2>
                                        Incomplete Followups
                                    </h2>

                                </div>


                                <span className="count-badge pending">

                                {
                                    pendingReminders.length
                                }

                            </span>

                                <span className={`section-chevron ${isSectionOpen("sec3") ? "open" : ""}`} aria-hidden="true">▾</span>
                            </div>
                            {isSectionOpen("sec3") && (
                                <div className="section-body">


                                    {
                                        pendingReminders.length === 0

                                            ? (

                                                <div className="empty-card">

                                                    <h3>
                                                        No Incomplete Followups
                                                    </h3>

                                                    <p>
                                                        Great! There are no pending followups.
                                                    </p>

                                                </div>

                                            )

                                            : (

                                                <div className="notification-grid">

                                                    {
                                                        pendingReminders.map(
                                                            (reminder) => (

                                                                <ReminderCard

                                                                    key={
                                                                        reminder.personId
                                                                    }

                                                                    reminder={
                                                                        reminder
                                                                    }

                                                                    type="PENDING"

                                                                    onComplete={
                                                                        handleComplete
                                                                    }

                                                                />

                                                            )
                                                        )
                                                    }

                                                </div>

                                            )
                                    }

                                </div>
                            )}
                        </section>

                    )}


                {/* ================================================= */}
                {/* SMS REPLY FOLLOW-UPS (COUNSELLOR ONLY - HIDDEN FOR ADMIN & TRAINER) */}
                {/* ================================================= */}

                {!isSalesRole &&
                    !isPersonalNotificationsRole &&
                    role !== "ADMIN" &&
                    role !== "TRAINER" && (

                        <section className="notification-section">

                            <div
                                className="section-header section-header-toggle accent-green"
                                role="button"
                                tabIndex={0}
                                aria-expanded={isSectionOpen("sec4")}
                                onClick={() => toggleSection("sec4")}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        toggleSection("sec4");
                                    }
                                }}
                            >

                                <div className="section-title">

                                    <span className="status-dot green" />

                                    <h2>
                                        SMS Reply Follow-Ups
                                    </h2>

                                </div>


                                <span className="count-badge today">

                                {
                                    smsReplyNotifications.length
                                }

                            </span>

                                <span className={`section-chevron ${isSectionOpen("sec4") ? "open" : ""}`} aria-hidden="true">▾</span>
                            </div>
                            {isSectionOpen("sec4") && (
                                <div className="section-body">


                                    {
                                        smsReplyNotifications.length === 0

                                            ? (

                                                <div className="empty-card">

                                                    <h3
                                                        style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            gap: "8px"
                                                        }}
                                                    >

                                                        <FiBell
                                                            size={20}
                                                        />

                                                        No SMS Reply Follow-Ups

                                                    </h3>


                                                    <p>
                                                        No SMS reply follow-up has been scheduled.
                                                    </p>

                                                </div>

                                            )

                                            : (

                                                <div className="notification-grid">

                                                    {
                                                        smsReplyNotifications.map(
                                                            (notification) => {

                                                                const nextFollowup =
                                                                    notification?.nextFollowupAt ||
                                                                    notification?.followupScheduledAt ||
                                                                    notification?.scheduledAt;


                                                                return (

                                                                    <div
                                                                        className="admin-escalation-card"
                                                                        key={
                                                                            notification.notificationId ||
                                                                            notification.followupId
                                                                        }
                                                                    >

                                                                        <div className="admin-escalation-header">

                                                                            <div>

                                                                                <h3
                                                                                    style={{
                                                                                        display: "flex",
                                                                                        alignItems: "center",
                                                                                        gap: "8px"
                                                                                    }}
                                                                                >

                                                                                    <FiBell
                                                                                        size={20}
                                                                                    />

                                                                                    SMS Reply Received

                                                                                </h3>


                                                                                <span className="escalation-label">

                                                                        SMS REPLIED

                                                                    </span>

                                                                            </div>

                                                                        </div>


                                                                        <div className="escalation-info">

                                                                            <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Message
                                                                    </span>

                                                                                <strong className="info-value">

                                                                                    {
                                                                                        notification?.message ||
                                                                                        "SMS reply received. Follow-up has been scheduled."
                                                                                    }

                                                                                </strong>

                                                                            </div>


                                                                            <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Next Follow-Up
                                                                    </span>

                                                                                <strong
                                                                                    className="info-value"
                                                                                    style={{
                                                                                        display: "flex",
                                                                                        alignItems: "center",
                                                                                        gap: "6px"
                                                                                    }}
                                                                                >

                                                                                    <FiCalendar
                                                                                        size={15}
                                                                                    />

                                                                                    {
                                                                                        nextFollowup
                                                                                            ? formatUtcDate(nextFollowup)
                                                                                            : "-"
                                                                                    }
                                                                                </strong>

                                                                            </div>


                                                                            <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Scheduled Time
                                                                    </span>

                                                                                <strong
                                                                                    className="info-value"
                                                                                    style={{
                                                                                        display: "flex",
                                                                                        alignItems: "center",
                                                                                        gap: "6px"
                                                                                    }}
                                                                                >

                                                                                    <FiClock
                                                                                        size={15}
                                                                                    />

                                                                                    {
                                                                                        nextFollowup
                                                                                            ? formatUtcDateTime(nextFollowup, {
                                                                                                hour: "2-digit",
                                                                                                minute: "2-digit"
                                                                                            })
                                                                                            : "-"
                                                                                    }
                                                                                </strong>

                                                                            </div>


                                                                            <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Created
                                                                    </span>

                                                                                <strong className="info-value">

                                                                                    {
                                                                                        notification?.createdAt
                                                                                            ? formatUtcDateTime(notification.createdAt)
                                                                                            : "-"
                                                                                    }

                                                                                </strong>

                                                                            </div>

                                                                        </div>


                                                                        <div className="admin-escalation-actions">

                                                                            <button
                                                                                type="button"
                                                                                className="primary-btn"
                                                                                onClick={() =>
                                                                                    handleViewLead(
                                                                                        notification?.leadPersonId ||
                                                                                        notification?.personId
                                                                                    )
                                                                                }
                                                                            >
                                                                                <FiBell
                                                                                    size={15}
                                                                                    style={{
                                                                                        marginRight: "6px",
                                                                                        verticalAlign: "middle"
                                                                                    }}
                                                                                />

                                                                                View Follow-Up
                                                                            </button>

                                                                        </div>

                                                                    </div>

                                                                );

                                                            }
                                                        )
                                                    }

                                                </div>

                                            )
                                    }

                                </div>
                            )}
                        </section>

                    )}


                {/* ================================================= */}
                {/* ASSESSMENT COUNSELOR REASSIGNMENT (ADMIN ONLY) */}
                {/* ================================================= */}

                {role === "ADMIN" && (
                    <AssessmentReassignmentSection
                        onChanged={() => loadNotifications(true)}
                    />
                )}


                {/* ================================================= */}
                {/* ADMIN 48-HOUR ESCALATIONS (ADMIN ONLY) */}
                {/* ================================================= */}

                {role === "ADMIN" && (

                    <section className="notification-section">

                        <div
                            className="section-header section-header-toggle accent-red"
                            role="button"
                            tabIndex={0}
                            aria-expanded={isSectionOpen("sec5")}
                            onClick={() => toggleSection("sec5")}
                            onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    toggleSection("sec5");
                                }
                            }}
                        >

                            <div className="section-title">

                                <span className="status-dot red" />

                                <h2>
                                    48-Hour Escalations
                                </h2>

                            </div>


                            <span className="count-badge pending">

                                {
                                    escalatedNotifications.length
                                }

                            </span>

                            <span className={`section-chevron ${isSectionOpen("sec5") ? "open" : ""}`} aria-hidden="true">▾</span>
                        </div>
                        {isSectionOpen("sec5") && (
                            <div className="section-body">


                                {
                                    escalatedNotifications.length === 0

                                        ? (

                                            <div className="empty-card">

                                                <h3>
                                                    🎉 No 48-Hour Escalations
                                                </h3>

                                                <p>
                                                    No follow-up has been escalated to Admin.
                                                </p>

                                            </div>

                                        )

                                        : (

                                            <div className="notification-grid admin-escalation-grid">

                                                {
                                                    escalatedNotifications.map(
                                                        (notification) => {

                                                            const isAssignOpen =
                                                                assigningNotificationId ===
                                                                notification.notificationId;

                                                            const counsellorName =
                                                                getCounsellorName(
                                                                    notification
                                                                );

                                                            const overdueHours =
                                                                getOverdueHours(
                                                                    notification
                                                                );

                                                            return (

                                                                <div
                                                                    className="admin-escalation-card"
                                                                    key={
                                                                        notification.notificationId ||
                                                                        notification.leadPersonId
                                                                    }
                                                                >

                                                                    <div className="admin-escalation-header">

                                                                        <div>

                                                                            <h3>
                                                                                Follow-Up Overdue
                                                                            </h3>

                                                                            <span className="escalation-label">
                                                                        48+ Hour Escalation
                                                                    </span>

                                                                        </div>

                                                                    </div>


                                                                    <div className="escalation-info">

                                                                        <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Counsellor
                                                                    </span>

                                                                            <strong className="info-value">
                                                                                {
                                                                                    counsellorName
                                                                                }
                                                                            </strong>

                                                                        </div>


                                                                        <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Overdue
                                                                    </span>

                                                                            <strong className="overdue-value">

                                                                                {
                                                                                    overdueHours !== null
                                                                                        ? `${overdueHours} hours`
                                                                                        : "48+ hours"
                                                                                }

                                                                            </strong>

                                                                        </div>

                                                                    </div>


                                                                    <div className="admin-escalation-actions">

                                                                        <button
                                                                            type="button"
                                                                            className="primary-btn"
                                                                            onClick={() =>
                                                                                handleViewLead(
                                                                                    notification.leadPersonId
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                actionLoading
                                                                            }
                                                                        >

                                                                            View Lead

                                                                        </button>


                                                                        <button
                                                                            type="button"
                                                                            className="secondary-btn"
                                                                            onClick={() =>
                                                                                handleResetCycle(
                                                                                    notification
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                actionLoading
                                                                            }
                                                                        >

                                                                            {
                                                                                actionLoading
                                                                                    ? "Processing..."
                                                                                    : "Reset Follow-up"
                                                                            }

                                                                        </button>


                                                                        <button
                                                                            type="button"
                                                                            className="primary-btn assign-counsellor-btn"
                                                                            onClick={() =>
                                                                                handleOpenAssign(
                                                                                    notification
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                actionLoading
                                                                            }
                                                                        >

                                                                            {
                                                                                isAssignOpen
                                                                                    ? "Close"
                                                                                    : "Assign Counsellor"
                                                                            }

                                                                        </button>

                                                                    </div>


                                                                    {
                                                                        isAssignOpen && (

                                                                            <div className="inline-counsellor-panel">

                                                                                <label>
                                                                                    Select Counsellor
                                                                                </label>


                                                                                <select
                                                                                    value={
                                                                                        selectedCounsellor
                                                                                    }
                                                                                    onChange={
                                                                                        (event) =>
                                                                                            setSelectedCounsellor(
                                                                                                event.target.value
                                                                                            )
                                                                                    }
                                                                                    disabled={
                                                                                        loadingCounsellors ||
                                                                                        actionLoading
                                                                                    }
                                                                                >

                                                                                    <option value="">

                                                                                        {
                                                                                            loadingCounsellors
                                                                                                ? "Loading Counsellors..."
                                                                                                : "Select Counsellor"
                                                                                        }

                                                                                    </option>


                                                                                    {
                                                                                        counsellors.map(
                                                                                            (counsellor) => (

                                                                                                <option
                                                                                                    key={
                                                                                                        counsellor.personId
                                                                                                    }
                                                                                                    value={
                                                                                                        counsellor.personId
                                                                                                    }
                                                                                                >

                                                                                                    {
                                                                                                        counsellor.counsellorName
                                                                                                    }

                                                                                                </option>

                                                                                            )
                                                                                        )
                                                                                    }

                                                                                </select>


                                                                                <div className="inline-assign-actions">

                                                                                    <button
                                                                                        type="button"
                                                                                        className="secondary-btn"
                                                                                        onClick={
                                                                                            handleCloseAssign
                                                                                        }
                                                                                        disabled={
                                                                                            actionLoading
                                                                                        }
                                                                                    >

                                                                                        Cancel

                                                                                    </button>


                                                                                    <button
                                                                                        type="button"
                                                                                        className="primary-btn"
                                                                                        onClick={() =>
                                                                                            handleAssignAndReset(
                                                                                                notification
                                                                                            )
                                                                                        }
                                                                                        disabled={
                                                                                            actionLoading ||
                                                                                            loadingCounsellors ||
                                                                                            !selectedCounsellor
                                                                                        }
                                                                                    >

                                                                                        {
                                                                                            actionLoading
                                                                                                ? "Assigning..."
                                                                                                : "Assign & Reset"
                                                                                        }

                                                                                    </button>

                                                                                </div>

                                                                            </div>

                                                                        )
                                                                    }

                                                                </div>

                                                            );

                                                        }
                                                    )
                                                }

                                            </div>

                                        )
                                }

                            </div>
                        )}
                    </section>

                )}


                {/* ================================================= */}
                {/* CALLBACK NOTIFICATIONS (COUNSELLOR ONLY - HIDDEN FOR ADMIN & TRAINER) */}
                {/* ================================================= */}

                {!isSalesRole &&
                    !isPersonalNotificationsRole &&
                    role !== "ADMIN" &&
                    role !== "TRAINER" && (

                        <section className="notification-section">

                            <div
                                className="section-header section-header-toggle accent-red"
                                role="button"
                                tabIndex={0}
                                aria-expanded={isSectionOpen("sec6")}
                                onClick={() => toggleSection("sec6")}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        toggleSection("sec6");
                                    }
                                }}
                            >

                                <div className="section-title">

                                    <span className="status-dot red" />

                                    <h2>
                                        Callback Notifications
                                    </h2>

                                </div>


                                <span className="count-badge pending">

                                {
                                    callbackNotifications.length
                                }

                            </span>

                                <span className={`section-chevron ${isSectionOpen("sec6") ? "open" : ""}`} aria-hidden="true">▾</span>
                            </div>
                            {isSectionOpen("sec6") && (
                                <div className="section-body">


                                    {
                                        callbackNotifications.length === 0

                                            ? (

                                                <div className="empty-card">

                                                    <h3>

                                                        <FiPhone
                                                            size={20}
                                                        />

                                                        No Callback Notifications

                                                    </h3>


                                                    <p>
                                                        You have no pending callback notifications.
                                                    </p>

                                                </div>

                                            )

                                            : (

                                                <div className="notification-grid">

                                                    {
                                                        callbackNotifications.map(
                                                            (notification) => {

                                                                const callbackTime =
                                                                    notification?.callbackScheduledAt ||
                                                                    notification?.followupScheduledAt ||
                                                                    notification?.scheduledAt;

                                                                const isDue =
                                                                    notification?.notificationType ===
                                                                    "CALLBACK_DUE"
                                                                    ||
                                                                    (
                                                                        (parseUtcDateTime(callbackTime)?.getTime() ?? Infinity) <= Date.now()
                                                                    );

                                                                return (

                                                                    <div
                                                                        className={
                                                                            `admin-escalation-card ${
                                                                                isDue
                                                                                    ? "callback-due"
                                                                                    : ""
                                                                            }`
                                                                        }
                                                                        key={
                                                                            notification.notificationId ||
                                                                            `${notification.leadPersonId}_${callbackTime}`
                                                                        }
                                                                    >

                                                                        <div className="admin-escalation-header">

                                                                            <div>

                                                                                <h3>

                                                                                    {
                                                                                        isDue ? (

                                                                                            <>
                                                                                                <FiBell
                                                                                                    size={20}
                                                                                                />

                                                                                                Callback Due
                                                                                            </>

                                                                                        ) : (

                                                                                            <>
                                                                                                <FiClock
                                                                                                    size={20}
                                                                                                />

                                                                                                Callback Reminder
                                                                                            </>

                                                                                        )
                                                                                    }

                                                                                </h3>


                                                                                <span className="escalation-label">

                                                                        {
                                                                            isDue
                                                                                ? "CALL NOW"
                                                                                : "5 Minutes Before"
                                                                        }

                                                                    </span>

                                                                            </div>

                                                                        </div>


                                                                        <div className="escalation-info">

                                                                            <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Message
                                                                    </span>


                                                                                <strong className="info-value">

                                                                                    {
                                                                                        notification?.message
                                                                                        ||
                                                                                        (
                                                                                            isDue
                                                                                                ? "Callback is due now."
                                                                                                : "Callback is scheduled in 5 minutes."
                                                                                        )
                                                                                    }

                                                                                </strong>

                                                                            </div>


                                                                            <div className="escalation-info-row">

                                                                    <span className="info-label">
                                                                        Created
                                                                    </span>


                                                                                <strong className="info-value">

                                                                                    {
                                                                                        notification?.createdAt
                                                                                            ? formatUtcDateTime(notification.createdAt)
                                                                                            : "-"
                                                                                    }

                                                                                </strong>

                                                                            </div>

                                                                        </div>


                                                                        <div className="admin-escalation-actions">

                                                                            <button
                                                                                type="button"
                                                                                className="primary-btn"
                                                                                onClick={() =>
                                                                                    handleCallbackNotification(
                                                                                        notification
                                                                                    )
                                                                                }
                                                                            >

                                                                                {
                                                                                    isDue ? (

                                                                                        <>
                                                                                            <FiPhone
                                                                                                size={15}
                                                                                            />

                                                                                            Call Now
                                                                                        </>

                                                                                    ) : (

                                                                                        <>
                                                                                            <FiClock
                                                                                                size={15}
                                                                                            />

                                                                                            View Callback
                                                                                        </>

                                                                                    )
                                                                                }

                                                                            </button>

                                                                        </div>

                                                                    </div>

                                                                );

                                                            }
                                                        )
                                                    }

                                                </div>

                                            )
                                    }

                                </div>
                            )}
                        </section>

                    )}

            </div>

        </div>

    );

}


export default NotificationsPage;
