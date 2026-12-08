// Updated by Srishti Nigam - 2-Dec-2026: added a direct Review Feedback action for Admin and Counsellor Team Lead notifications.
// Updated - 2-Dec-2026: bell dropdown items are now colour-coded (icon, left rail, label chip) by notification type.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { FiBell, FiArrowRight } from "react-icons/fi";
import {
    parseUtcDateTime,
    formatUtcDateTime
} from "../../shared/utils/formatDate";

import {
    getUnreadNotificationCount,
    getUnreadNotifications
} from "../services/notificationService";

import "../../shared/styles/sidebar.css";

// Added - 2-Dec-2026 - colour / icon / label per notification type (shared with Notifications page)

import { getNotificationTone } from "../services/notificationTone";

// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../../shared/utils/constants";

function NotificationBell() {
    const navigate = useNavigate();

    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loadingNotifications, setLoadingNotifications] = useState(false);

    // Added by Shweta - Keep notification dropdown above student page content
    const bellRef = useRef(null);
    const closeTimerRef = useRef(null);

    const [dropdownPosition, setDropdownPosition] = useState({
        top: 0,
        right: 0
    });

    const updateDropdownPosition = () => {
        if (!bellRef.current) return;

        const rect = bellRef.current.getBoundingClientRect();

        setDropdownPosition({
            top: Math.min(
                rect.bottom + 8,
                window.innerHeight - 120
            ),
            right: Math.max(
                12,
                window.innerWidth - rect.right
            )
        });
    };

    const handleMouseEnter = () => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }

        updateDropdownPosition();
        setIsOpen(true);
        loadNotifications();
    };

    const handleMouseLeave = () => {
        closeTimerRef.current = setTimeout(() => {
            setIsOpen(false);
        }, 180);
    };

    const keepDropdownOpen = () => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    useEffect(() => {
        if (!isOpen) return;

        const reposition = () => updateDropdownPosition();

        window.addEventListener("resize", reposition);
        window.addEventListener("scroll", reposition, true);

        return () => {
            window.removeEventListener("resize", reposition);
            window.removeEventListener("scroll", reposition, true);
        };
    }, [isOpen]);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    const role = (
        localStorage.getItem("activeRole") ||
        localStorage.getItem("role") ||
        ""
    ).toUpperCase().trim();

    const getNotificationsPath = () => {
        switch (role) {
            case "ADMIN":
                return "/admin/notifications";
            case "EMPLOYEE":
                return "/employee/notifications";
            case "STUDENT":
                return "/student/notifications";

            // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD notifications path (fix: meeting notification click was logging out)
            case "COUNSELLOR":
            case "COUNSELLOR_TEAM_LEAD":
                return "/COUNSELLOR/notifications";

            case "TRAINER":
                return "/trainer/notifications";
            case "EXTERNAL_TRAINER":
                return "/external-trainer/notifications";
            case "PROJECT_COORDINATOR":
                return "/project-coordinator/notifications";
            case "TEAMLEAD":
                return "/sales/team-lead/notifications";
            case "TEAMSALES":
                return "/sales/employee/notifications";
            case "INTERVIEW_COORDINATOR":
                return "/interview-coordinator/notifications";
            case "CANDIDATE_COORDINATOR":
                return "/candidate-coordinator/notifications";

            default:
                return "/notifications";
        }
    };

    const isExternalTrainerRelevant = (notification) => {
        const type = String(
            notification?.notificationType ||
            notification?.notification_type ||
            notification?.type || ""
        ).trim().toUpperCase();

        const title = String(notification?.title || "").trim().toLowerCase();

        return (
            type === "MEETING_SCHEDULED" ||
            type === "MEETING_REMINDER" ||
            type === "BATCH_ASSESSMENT_SCHEDULED" ||
            title.includes("assessment scheduled") ||
            title.includes("upload required documents")
        );
    };

    const loadUnreadCount = async () => {
        try {
            if (role === "EXTERNAL_TRAINER") {
                const response = await getUnreadNotifications();

                const data = Array.isArray(response)
                    ? response
                    : response?.data || response?.content || response?.notifications || [];

                setUnreadCount(data.filter(isExternalTrainerRelevant).length);
                return;
            }

            const response = await getUnreadNotificationCount();

            let count = 0;

            if (typeof response === "number") {
                count = response;
            } else if (response && typeof response === "object") {
                count = Number(
                    response.count ??
                    response.unreadCount ??
                    response.total ??
                    0
                );
            }

            setUnreadCount(Number.isNaN(count) ? 0 : count);
        } catch (error) {
            console.error("Failed to load unread notification count:", error);
        }
    };

    const loadNotifications = async () => {
        try {
            setLoadingNotifications(true);

            const response = await getUnreadNotifications();

            const data = Array.isArray(response)
                ? response
                : response?.data ||
                response?.content ||
                response?.notifications ||
                [];

            const visibleData = role === "EXTERNAL_TRAINER"
                ? data.filter(isExternalTrainerRelevant)
                : data;

            setNotifications(
                [...visibleData]
                    .sort(
                        (a, b) =>
                            (parseUtcDateTime(b.createdAt)?.getTime() ?? 0) -
                            (parseUtcDateTime(a.createdAt)?.getTime() ?? 0)
                    )
                    .slice(0, 3)
            );
        } catch (error) {
            console.error("Failed to load recent notifications:", error);
            setNotifications([]);
        } finally {
            setLoadingNotifications(false);
        }
    };

    useEffect(() => {
        loadUnreadCount();

        const interval = setInterval(loadUnreadCount, 15000);

        const handleNotificationUpdate = () => {
            loadUnreadCount();

            if (isOpen) {
                loadNotifications();
            }
        };

        window.addEventListener("notification-read", handleNotificationUpdate);
        window.addEventListener("notification-created", handleNotificationUpdate);

        return () => {
            clearInterval(interval);
            window.removeEventListener("notification-read", handleNotificationUpdate);
            window.removeEventListener("notification-created", handleNotificationUpdate);
        };
    }, [isOpen]);

    const handleOpenAll = () => {
        setIsOpen(false);
        // Added by Srishti Nigam | 04-Dec-2026 - tell the page it was opened from the bell (followup cards are "seen" now).
        navigate(getNotificationsPath(), { state: { fromBell: true } });
    };

    // Added by Shweta - Shared notification action metadata
    const getNotificationAction = (notification) => {
        if (!notification) return null;

        // Prefer action metadata supplied by the backend.
        const actionKey = String(
            notification.actionKey || notification.action || ""
        ).trim();

        const actionLabel = String(
            notification.actionLabel || notification.actionText || ""
        ).trim();

        if (actionKey && actionLabel) {
            return { actionKey, actionLabel };
        }

        // Backward compatibility: only map types whose
        // destination action is handled by the receiving page.
        const type = String(
            notification.notificationType ||
            notification.notification_type ||
            notification.type ||
            ""
        ).trim().toUpperCase();

        // Admin action for completed batch Sales handover.
        if (
            role === "ADMIN" &&
            type === "BATCH_SALES_HANDOVER_REQUIRED" &&
            notification.batchId
        ) {
            return {
                actionKey: "SALES_BATCH_HANDOVER",
                actionLabel: "Assign to Sales"
            };
        }

        if (
            // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
            isCounsellorRole(role) &&
            type === "ASSESSMENT_REQUIRED" &&
            notification.batchId
        ) {
            return {
                actionKey: "SCHEDULE_ASSESSMENT",
                actionLabel: "Schedule Assessment"
            };
        }

        // Newly created employees should be taken directly to their document checklist.
        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        if (
            ["EMPLOYEE", "TRAINER", "EXTERNAL_TRAINER", "COUNSELLOR", "COUNSELLOR_TEAM_LEAD", "TEAMLEAD", "TEAMSALES", "INTERVIEW_COORDINATOR", "MANAGEMENT", "CANDIDATE_COORDINATOR", "PROJECT_COORDINATOR"].includes(role) &&
            String(notification.title || "").toLowerCase().includes("upload required documents")
        ) {
            return {
                actionKey: "UPLOAD_DOCUMENTS",
                actionLabel: "Upload Documents"
            };
        }

        if (isCounsellorRole(role) && type === "COUNSELLOR_FEEDBACK_DECISION") {
            return {
                actionKey: "VIEW_NOTIFICATION",
                actionLabel: "View Application"
            };
        }

        // Added by Srishti Nigam - 2-Dec-2026:
        // Direct Review Feedback action for Admin and Counsellor Team Lead.
        if (
            type === "COUNSELLOR_FEEDBACK_APPROVAL_REQUIRED" &&
            (role === "ADMIN" || role === "COUNSELLOR_TEAM_LEAD")
        ) {
            return {
                actionKey: "REVIEW_COUNSELLOR_FEEDBACK",
                actionLabel: "Review Feedback"
            };
        }

        // Added by Srishti Nigam | 04-Dec-2026 - Add Remark / Review Remark / Schedule Meeting buttons for the remark workflow.
        // Added by Srishti Nigam | 04-Dec-2026 - Admin / Team Lead: final review meeting scheduled -> Open Application.
        if (
            type === "MEETING_SCHEDULED" &&
            (role === "ADMIN" || role === "COUNSELLOR_TEAM_LEAD") &&
            notification.studentPersonId &&
            /final review/i.test(String(notification.message || ""))
        ) {
            return {
                actionKey: "OPEN_APPLICATION",
                actionLabel: "Open Application"
            };
        }

        // Remark workflow - Counsellor: technical assessment done -> fill the remark form.
        if (isCounsellorRole(role) && type === "TECHNICAL_ASSESSMENT_COMPLETED") {
            return {
                actionKey: "REMARK_FORM",
                actionLabel: "Add Remark"
            };
        }

        // Remark workflow - Admin / Team Lead: accept or reject the Counsellor's remark.
        if (
            type === "TECHNICAL_REMARK_APPROVAL_REQUIRED" &&
            (role === "ADMIN" || role === "COUNSELLOR_TEAM_LEAD")
        ) {
            return {
                actionKey: "REVIEW_REMARK",
                actionLabel: "Review Remark"
            };
        }

        // Remark workflow - Counsellor: remark accepted -> open application / schedule meeting.
        if (isCounsellorRole(role) && type === "TECHNICAL_REMARK_APPROVED") {
            return {
                actionKey: "SCHEDULE_MEETING",
                actionLabel: "Schedule Meeting"
            };
        }

        // Counsellor: application submitted
        if (
            // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
            isCounsellorRole(role) &&
            type === "APPLICATION_SUBMITTED"
        ) {
            if (notification.meetingScheduled === true) {
                return {
                    actionKey: "VIEW_MEETING",
                    actionLabel: "View Meeting"
                };
            }

            return {
                actionKey: "SCHEDULE_MEETING",
                actionLabel: "Schedule Meeting"
            };
        }

        if (
            type === "MEETING_SCHEDULED" ||
            type === "MEETING_REMINDER" ||
            notification.meetingScheduled ||
            notification.meetingStatus
        ) {
            return {
                actionKey: "VIEW_MEETING",
                actionLabel: "View Meeting"
            };
        }

        if (
            type.includes("MEETING_SCHEDULED") ||
            type.includes("MEETING_REMINDER") ||
            notification.meetingScheduled ||
            notification.meetingStatus
        ) {
            return {
                actionKey: "VIEW_MEETING",
                actionLabel: "View Meeting"
            };
        }

        if (
            type === "SALES_CANDIDATE_ASSIGNED" &&
            notification.profileCompleted !== true
        ) {
            return {
                actionKey: "MARKETING_PENDING",
                actionLabel: "Marketing Pending"
            };
        }

        if (
            type === "SALES_INTERVIEW_TODAY" ||
            type === "SALES_FEEDBACK_PENDING"
        ) {
            return {
                actionKey: "VIEW_INTERVIEW",
                actionLabel:
                    type === "SALES_FEEDBACK_PENDING"
                        ? "Give Feedback"
                        : "View Details"
            };
        }

        // No verified action: don't show a button.
        return null;
    };

    const handleNotificationAction = (notification, action) => {
        if (!notification || !action) return;

        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }

        setIsOpen(false);

        if (action.actionKey === "SALES_BATCH_HANDOVER") {
            navigate("/admin/batch-sales-assignment");
            return;
        }

        if (action.actionKey === "UPLOAD_DOCUMENTS") {
            const documentsPath = {
                TRAINER: "/trainer/documents",
                EXTERNAL_TRAINER: "/external-trainer/documents",
                EMPLOYEE: "/employee/documents",

                // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
                COUNSELLOR: "/COUNSELLOR/documents",
                COUNSELLOR_TEAM_LEAD: "/COUNSELLOR/documents",

                TEAMLEAD: "/sales/team-lead/documents",
                TEAMSALES: "/sales/employee/documents",
                INTERVIEW_COORDINATOR: "/interview-coordinator/documents",
                MANAGEMENT: "/management/documents",
                CANDIDATE_COORDINATOR: "/candidate-coordinator/documents",
                PROJECT_COORDINATOR: "/project-coordinator/documents"

            }[role] || "/employee/documents";

            navigate(documentsPath);
            return;
        }

        // Pass the action context to the existing role-specific page.
        navigate(getNotificationsPath(), {
            state: {
                notificationId: notification.notificationId,
                interviewId: notification.interviewId,
                notificationAction: {
                    actionKey: action.actionKey,
                    actionLabel: action.actionLabel,
                    notification
                }
            }
        });
    };

    // Added by Shweta - 2026-11-02
    const formatDate = (value) => {
        if (!value) return "";

        const date = parseUtcDateTime(value);

        if (!date) return "";

        return formatUtcDateTime(value, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    };

    return (
        <div
            className="notification-bell-container"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <button
                ref={bellRef}
                type="button"
                className="notification-bell-wrapper"
                onClick={handleOpenAll}
                title="Notifications"
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={isOpen}
            >
                <FiBell size={23} className="notification-icon" />

                {unreadCount > 0 && (
                    <span className="notification-badge">
                        {unreadCount > 19999 ? "0" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen &&
                createPortal(
                    <div
                        className="notification-hover-dropdown notification-hover-dropdown-portal"
                        style={{
                            position: "fixed",
                            top: `${dropdownPosition.top}px`,
                            right: `${dropdownPosition.right}px`,
                            zIndex: 100000,
                            maxHeight: `calc(100vh - ${dropdownPosition.top + 12}px)`,
                            overflowY: "auto"
                        }}
                        onMouseEnter={keepDropdownOpen}
                        onMouseLeave={handleMouseLeave}
                    >
                        <div className="notification-hover-header">
                            <div>
                                <h3>Notifications</h3>
                                <p>Your latest updates</p>
                            </div>

                            <span className="notification-hover-count">
                                {unreadCount} unread
                            </span>
                        </div>

                        {loadingNotifications ? (
                            <div className="notification-hover-empty">
                                Loading notifications...
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="notification-hover-empty">
                                No unread notifications.
                            </div>
                        ) : (
                            <div className="notification-hover-list">
                                {/* Updated - 2-Dec-2026: colour-coded item (tone class, tone icon, label chip) */}
                                {notifications.map((notification, index) => {
                                    const tone = getNotificationTone(notification);
                                    const ToneIcon = tone.Icon;

                                    return (
                                        <div
                                            className={`notification-hover-item nt-${tone.tone}`}
                                            key={
                                                notification.notificationId ??
                                                `${notification.notificationType}-${index}`
                                            }
                                        >
                                            <div className="notification-hover-item-icon">
                                                <ToneIcon size={17} />
                                            </div>

                                            <div className="notification-hover-item-content">
                                                <div className="notification-hover-item-title-row">
                                                    <div className="notification-hover-item-title">
                                                        {notification.title ||
                                                            notification.notificationType ||
                                                            "Notification"}
                                                    </div>

                                                    <span className="nt-chip">
                                                        {tone.label}
                                                    </span>
                                                </div>

                                                <p>
                                                    {notification.message ||
                                                        "You have a new notification."}
                                                </p>

                                                <div className="notification-hover-item-footer">
                                                    <span>
                                                        {formatDate(notification.createdAt)}
                                                    </span>

                                                    {(() => {
                                                        const action = getNotificationAction(notification);

                                                        if (!action) return null;

                                                        return (
                                                            <button
                                                                type="button"
                                                                className="notification-hover-action"
                                                                onClick={() =>
                                                                    handleNotificationAction(notification, action)
                                                                }
                                                            >
                                                                {action.actionLabel}
                                                                <FiArrowRight size={13} />
                                                            </button>
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <button
                            type="button"
                            className="notification-hover-view-all"
                            onClick={handleOpenAll}
                        >
                            View All Notifications
                            <FiArrowRight size={15} />
                        </button>
                    </div>,
                    document.body
                )}
        </div>
    );
}

export default NotificationBell;