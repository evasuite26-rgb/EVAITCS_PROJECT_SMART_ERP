import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate ,
    useLocation } from "react-router-dom";
import {
    FiBell,
    FiUserCheck,
    FiAlertTriangle,
    FiCalendar,
    FiClock,
    FiEye
} from "react-icons/fi";

import PageTitle from "../../shared/components/PageTitle";
import { useToast } from "../../shared/components/ToastContext";
import {
    getMyNotifications,
    markNotificationAsRead
} from "../../lead/services/notificationService";

import SalesCandidateInterviewHistoryModal
    from "./SalesCandidateInterviewHistoryModal";

import "../../lead/styles/notification.css";
import "../styles/schedulerPage.css";

/* =====================================================
 * CONSTANTS
 * ===================================================== */
const TYPE = {
    ASSIGNED: "SALES_CANDIDATE_ASSIGNED",
    PROFILE_PENDING: "SALES_PROFILE_PENDING_ESCALATION",
    INTERVIEW_TODAY: "SALES_INTERVIEW_TODAY",
    FEEDBACK_PENDING: "SALES_FEEDBACK_PENDING",
    INITIAL_EXPIRED: "SALES_INITIAL_90_EXPIRED",
RESHUFFLE_EXPIRED: "SALES_RESHUFFLE_60_EXPIRED",
ADMIN_EXPIRED: "SALES_ADMIN_150_EXPIRED",
    SLOT_RELEASE_REQUEST: "SALES_SLOT_RELEASE_REQUEST"
};

const PROFILE_SLA_HOURS = 48;
const POLL_INTERVAL_MS = 30000;

const SECTIONS = [
    {
        type: TYPE.ASSIGNED,
        title: "New Candidate Assignments",
        dot: "blue",
        roles: ["TEAMSALES"],
        emptyTitle: "No New Assignments",
        emptyText: "No candidate has been assigned to you recently."
    },
    {
        type: TYPE.INTERVIEW_TODAY,
        title: "Interviews Today",
        dot: "green",
        roles: ["TEAMSALES"],
        emptyTitle: "No Interviews Today",
        emptyText: "You have no upcoming interview reminders."
    },
    {
        type: TYPE.PROFILE_PENDING,
        title: "Marketing Pending - 48 Hour Alerts",
        dot: "red",
        roles: ["TEAMLEAD"],
        emptyTitle: "No Pending Alerts",
        emptyText: "All assigned candidates have been marketed on time."
    },
    
{
    type: TYPE.SLOT_RELEASE_REQUEST,
    title: "Slot Release Requests",
    dot: "red",
    roles: ["TEAMLEAD"],
    emptyTitle: "No Pending Slot Release Requests",
    emptyText: "There are no pending slot release requests from Sales employees."
},

    {
        type: TYPE.FEEDBACK_PENDING,
        title: "Pending Interview Feedback",
        dot: "red",
        roles: ["TEAMSALES"],
        emptyTitle: "No Pending Feedback",
        emptyText: "All completed interviews have their feedback updated."
    },
    
{
    type: TYPE.INITIAL_EXPIRED,
    title: "90-Day Assignment Reviews",
    dot: "red",
    roles: ["TEAMLEAD"],
    emptyTitle: "No Expired Assignments",
    emptyText: "All Sales assignments are within their review period."
},
// Added by Shweta - 2026-11-17
{
    type: "IC_ALL",
    title: "Interview Coordinator Notifications",
    dot: "blue",
    roles: ["INTERVIEW_COORDINATOR"],
    emptyTitle: "No Interview Coordinator Notifications",
    emptyText: "You have no new interview coordinator notifications."
}

];

/* =====================================================
 * HELPERS
 * ===================================================== */
const getType = (n) =>
    String(
        n?.notificationType ??
        n?.notification_type ??
        n?.type ??
        ""
    ).toUpperCase();

const extractList = (data) =>
    Array.isArray(data?.notifications)
        ? data.notifications
        : Array.isArray(data?.content)
            ? data.content
            : Array.isArray(data)
                ? data
                : [];

// Added by Shweta - 2026-10-31
const parseUtcDateTime = (value) => {
    if (!value) return null;

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const date = new Date(
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized)
            ? normalized
            : `${normalized}Z`
    );

    return Number.isNaN(date.getTime()) ? null : date;
};

const formatDateTime = (value) => {
    const date = parseUtcDateTime(value);

    if (!date) return "—";

    return new Intl.DateTimeFormat(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    }).format(date) + " UTC";
};

const isProfileNotificationExpired = (notification) => {
    if (notification?.profileCompleted !== true) return false;

    const createdTime =
        parseUtcDateTime(notification.profileCreatedAt)?.getTime();

    if (!createdTime) return false;

    return Date.now() - createdTime >= 24 * 60 * 60 * 1000;
};

const hoursSince = (value) => {
    const time = parseUtcDateTime(value)?.getTime();

    if (!time) return null;

    return Math.max(
        0,
        Math.floor((Date.now() - time) / 3600000)
    );
};
const roundLabel = (value) =>
    String(value || "")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase()) || "Interview";

/* =====================================================
 * COMPONENT
 * ===================================================== */
function SalesNotifications() {
    const navigate = useNavigate();
    const location = useLocation();
    const { showToast } = useToast();

    // Added by Shweta - 2026-11-17
    const role = (
        localStorage.getItem("activeRole") ||
        localStorage.getItem("role") ||
        ""
    ).toUpperCase().trim();

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [historyRequest, setHistoryRequest] = useState(null);

    const load = useCallback(async (background = false) => {
        try {
            if (background) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const data = await getMyNotifications();

            setNotifications(
                extractList(data).filter((notification) =>
                    getType(notification).startsWith("SALES_")
                    && !isProfileNotificationExpired(notification)
                )
            );
        } catch (error) {
            console.error("Failed to load Sales notifications:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load(false);
        const interval = setInterval(() => load(true), POLL_INTERVAL_MS);
        return () => clearInterval(interval);
    }, [load]);

    const markRead = useCallback(async (notification) => {
        if (!notification?.notificationId || notification.isRead === true) {
            return;
        }

        try {
            await markNotificationAsRead(notification.notificationId);

            setNotifications((prev) =>
                prev.map((item) =>
                    item.notificationId === notification.notificationId
                        ? { ...item, isRead: true }
                        : item
                )
            );

            window.dispatchEvent(new Event("notification-read"));
        } catch (error) {
            console.error("Failed to mark Sales notification read:", error);
        }
    }, []);

    
    // Added by Shweta - Reuse Sales notification actions
    const handleOpenProfile = useCallback(async (notification) => {
        if (!notification?.studentPersonId) {
            showToast("Candidate information is missing.", "error");
            return;
        }

        await markRead(notification);
        navigate(`/sales/employee/students/${notification.studentPersonId}`);
    }, [markRead, navigate, showToast]);

    const handleViewInterview = useCallback(async (notification) => {
        if (!notification?.studentPersonId) {
            showToast("Candidate information is missing.", "error");
            return;
        }

        await markRead(notification);

        setHistoryRequest({
            studentPersonId: notification.studentPersonId,
            studentName: notification.studentName,
            roundType: notification.roundType
        });
    }, [markRead, showToast]);


  
    // Added by Shweta - Handle notification bell actions using existing Sales handlers
    useEffect(() => {
        const actionContext = location.state?.notificationAction;

        if (!actionContext?.actionKey || !actionContext.notification) {
            return;
        }

        const notification = actionContext.notification;
        const actionKey = String(actionContext.actionKey)
            .trim()
            .toUpperCase();

        // Clear the state before dispatching so refresh/back navigation
        // doesn't accidentally repeat the same action.
        navigate(location.pathname, {
            replace: true,
            state: null
        });

        switch (actionKey) {
            case "MARKETING_PENDING":
            case "OPEN_PROFILE":
                void handleOpenProfile(notification);
                break;

            case "VIEW_INTERVIEW":
                void handleViewInterview(notification);
                break;

            case "GIVE_FEEDBACK":
                // Do not falsely open interview history as a feedback form.
                showToast(
                    "Feedback action needs to be connected to the existing feedback form.",
                    "info"
                );
                break;

            default:
                console.warn(
                    "No Sales notification action handler registered:",
                    actionKey
                );
        }
    }, [
        location.key,
        location.pathname,
        location.state,
        navigate,
        handleOpenProfile,
        handleViewInterview,
        showToast
    ]);

    const visibleSections = useMemo(
        () => SECTIONS.filter((section) => section.roles.includes(role)),
        [role]
    );

    // Added by Shweta - 2026-11-17
    const grouped = useMemo(() => {
        const map = {};

        visibleSections.forEach((section) => {
            map[section.type] = [];
        });

        notifications.forEach((notification) => {
            const type = getType(notification);

            // IC receives its own user-specific Sales notifications.
            if (
                role === "INTERVIEW_COORDINATOR" &&
                map.IC_ALL
            ) {
                map.IC_ALL.push(notification);
                return;
            }

            if (map[type]) {
                map[type].push(notification);
            }
        });

        return map;
    }, [notifications, visibleSections, role]);

    /* =====================================================
     * CARDS (INLINE STYLED)
     * ===================================================== */

    const renderAssignedCard = (n) => {
        const assignedAt = n.assignedAt || n.createdAt;
        const done = n.profileCompleted === true;
        const assignmentEnded = n.assignmentActive === false;
        const elapsed = hoursSince(assignedAt);
        const overdue = !done && elapsed !== null && elapsed >= PROFILE_SLA_HOURS;

        return (
            <div
                key={n.notificationId}
                style={{
                    background: n.isRead ? "#ffffff" : "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderLeft: n.isRead ? "1px solid #e2e8f0" : "4px solid #2563eb",
                    borderRadius: "12px",
                    padding: "20px",
                    display: "flex",
                    gap: "16px",
                    alignItems: "flex-start",
                    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                    marginBottom: "16px"
                }}
            >
                <div style={{
                    flexShrink: 0,
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "#eff6ff",
                    color: "#2563eb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}>
                    <FiUserCheck size={20} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "6px" }}>
                        <h3 style={{ fontSize: "15px", fontWeight: "600", color: "#0f172a", margin: 0 }}>
                            {n.title || "New Candidate Assigned"}
                        </h3>
                        {!n.isRead && <span style={{ width: "8px", height: "8px", backgroundColor: "#2563eb", borderRadius: "50%", flexShrink: 0 }} />}
                    </div>

                    <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 12px 0", lineHeight: "1.5" }}>
                        {n.message}
                    </p>

                    <div style={{ display: "flex", flexDirection: "column", gap: "4px", margin: "8px 0 14px", fontSize: "13px", color: "#475569", background: "#f1f5f9", padding: "10px", borderRadius: "8px" }}>
                        <span><strong style={{ color: "#1e293b" }}>Candidate:</strong> {n.studentName || "-"}</span>
                        <span><strong style={{ color: "#1e293b" }}>Assigned:</strong> {formatDateTime(assignedAt)}</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
                        {assignmentEnded ? (
                            <span style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "600", background: "#e2e8f0", color: "#475569" }}>
                                Assignment Ended
                            </span>
                        ) : done ? (
                            <span style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "600", background: "#dcfce7", color: "#166534" }}>
                                Marketing Completed
                            </span>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px",
                                        padding: "6px 14px",
                                        fontSize: "13px",
                                        fontWeight: "500",
                                        borderRadius: "6px",
                                        border: "1px solid #1e5bea",
                                        background: "#215dd6",
                                        color: "#fff",
                                        cursor: "pointer"
                                    }}
                                    onClick={() => handleOpenProfile(n)}
                                >
                                    <FiClock size={15} />
                                    Marketing Pending
                                </button>

                                {overdue && (
                                    <span style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "600", background: "#fee2e2", color: "#b91c1c" }}>
                                        Overdue by {elapsed - PROFILE_SLA_HOURS}h
                                    </span>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const renderInterviewCard = (n) => (
        <div
            key={n.notificationId}
            style={{
                background: n.isRead ? "#ffffff" : "#f8fafc",
                border: "1px solid #e2e8f0",
                borderLeft: n.isRead ? "1px solid #e2e8f0" : "4px solid #2563eb",
                borderRadius: "12px",
                padding: "20px",
                display: "flex",
                gap: "16px",
                alignItems: "flex-start",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                marginBottom: "16px"
            }}
        >
            <div style={{
                flexShrink: 0,
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "#eff6ff",
                color: "#2563eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
            }}>
                <FiCalendar size={20} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "6px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: "600", color: "#0f172a", margin: 0 }}>
                        {n.title || "Interview Scheduled Today"}
                    </h3>
                    {!n.isRead && <span style={{ width: "8px", height: "8px", backgroundColor: "#2563eb", borderRadius: "50%", flexShrink: 0 }} />}
                </div>

                <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 12px 0", lineHeight: "1.5" }}>
                    {n.message}
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "4px", margin: "8px 0 14px", fontSize: "13px", color: "#475569", background: "#f1f5f9", padding: "10px", borderRadius: "8px" }}>
                    <span><strong style={{ color: "#1e293b" }}>Candidate:</strong> {n.studentName || "-"}</span>
                    <span><strong style={{ color: "#1e293b" }}>Round:</strong> {roundLabel(n.roundType)}</span>
                    <span><strong style={{ color: "#1e293b" }}>Time:</strong> {formatDateTime(n.scheduledStart)}</span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
                    <button
                        type="button"
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "6px 14px",
                            fontSize: "13px",
                            fontWeight: "500",
                            borderRadius: "6px",
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            color: "#334155",
                            cursor: "pointer"
                        }}
                        onClick={() => handleViewInterview(n)}
                    >
                        <FiEye size={15} />
                        {getType(n) === TYPE.FEEDBACK_PENDING ? "Give Feedback" : "View Details"}
                    </button>
                </div>
            </div>
        </div>
    );

    const renderEscalationCard = (n) => {
        const elapsed = hoursSince(n.assignedAt);

        return (
            <div
                key={n.notificationId}
                style={{
                    background: n.isRead ? "#ffffff" : "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderLeft: n.isRead ? "1px solid #e2e8f0" : "4px solid #2563eb",
                    borderRadius: "12px",
                    padding: "20px",
                    display: "flex",
                    gap: "16px",
                    alignItems: "flex-start",
                    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                    marginBottom: "16px"
                }}
            >
                <div style={{
                    flexShrink: 0,
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "#eff6ff",
                    color: "#2563eb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}>
                    <FiAlertTriangle size={20} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "6px" }}>
                        <h3 style={{ fontSize: "15px", fontWeight: "600", color: "#0f172a", margin: 0 }}>
                            {n.title || "Candidate Not Marketed Yet"}
                        </h3>
                        {!n.isRead && <span style={{ width: "8px", height: "8px", backgroundColor: "#2563eb", borderRadius: "50%", flexShrink: 0 }} />}
                    </div>

                    <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 12px 0", lineHeight: "1.5" }}>
                        {n.message}
                    </p>

                    <div style={{ display: "flex", flexDirection: "column", gap: "4px", margin: "8px 0 14px", fontSize: "13px", color: "#475569", background: "#f1f5f9", padding: "10px", borderRadius: "8px" }}>
                        <span><strong style={{ color: "#1e293b" }}>Candidate:</strong> {n.studentName || "-"}</span>
                        <span><strong style={{ color: "#1e293b" }}>Sales Employee:</strong> {n.employeeName || "-"}</span>
                        <span><strong style={{ color: "#1e293b" }}>Assigned:</strong> {formatDateTime(n.assignedAt)}</span>
                        {elapsed !== null && (
                            <span><strong style={{ color: "#1e293b" }}>Pending:</strong> {elapsed}h</span>
                        )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
                        {n.profileCompleted === true ? (
                            <span style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "600", background: "#dcfce7", color: "#166534" }}>
                                Profile Created
                            </span>
                        ) : (
                            <button
                                type="button"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    padding: "6px 14px",
                                    fontSize: "13px",
                                    fontWeight: "500",
                                    borderRadius: "6px",
                                    border: "1px solid #2e5acb",
                                    background: "#2a5de9",
                                    color: "#feffff",
                                    cursor: "pointer"
                                }}
                                onClick={() => markRead(n)}
                                disabled={n.isRead}
                            >
                                {n.isRead ? "Acknowledged" : "Acknowledge"}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    
/* Added by Shweta - Sales slot release request notification */
const renderSlotReleaseRequestCard = (n) => {
    const candidateName =
        n.studentName ||
        n.candidateName ||
        "-";

    const salesEmployeeName =
        n.salesPersonName ||
        n.employeeName ||
        "-";

    const slotStart =
        n.slotStart ||
        n.scheduledStart;

    const slotEnd =
        n.slotEnd ||
        n.scheduledEnd;

    const releaseReason =
        n.releaseRequestReason ||
        n.reason ||
        "No reason provided.";

    return (
        <div
            key={n.notificationId}
            style={{
                background: n.isRead ? "#ffffff" : "#fff7f7",
                border: "1px solid #e2e8f0",
                borderLeft: n.isRead
                    ? "1px solid #e2e8f0"
                    : "4px solid #dc2626",
                borderRadius: "12px",
                padding: "20px",
                display: "flex",
                gap: "16px",
                alignItems: "flex-start",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                marginBottom: "16px"
            }}
        >
            <div
                style={{
                    flexShrink: 0,
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "#fee2e2",
                    color: "#b91c1c",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}
            >
                <FiAlertTriangle size={20} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        marginBottom: "6px"
                    }}
                >
                    <h3
                        style={{
                            fontSize: "15px",
                            fontWeight: "600",
                            color: "#0f172a",
                            margin: 0
                        }}
                    >
                        {n.title || "Sales Slot Release Request"}
                    </h3>

                    {!n.isRead && (
                        <span
                            style={{
                                width: "8px",
                                height: "8px",
                                backgroundColor: "#dc2626",
                                borderRadius: "50%",
                                flexShrink: 0
                            }}
                        />
                    )}
                </div>

                <p
                    style={{
                        fontSize: "13px",
                        color: "#475569",
                        margin: "0 0 12px 0",
                        lineHeight: "1.5"
                    }}
                >
                    {n.message ||
                        "A Sales employee has requested to release an interview slot."}
                </p>

                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "7px",
                        margin: "8px 0 12px",
                        fontSize: "13px",
                        color: "#475569",
                        background: "#f1f5f9",
                        padding: "12px",
                        borderRadius: "8px"
                    }}
                >
                    <span>
                        <strong style={{ color: "#1e293b" }}>
                            Candidate:
                        </strong>{" "}
                        {candidateName}
                    </span>

                    <span>
                        <strong style={{ color: "#1e293b" }}>
                            Sales Employee:
                        </strong>{" "}
                        {salesEmployeeName}
                    </span>

                    <span>
                        <strong style={{ color: "#1e293b" }}>
                            Slot Start:
                        </strong>{" "}
                        {formatDateTime(slotStart)}
                    </span>

                    <span>
                        <strong style={{ color: "#1e293b" }}>
                            Slot End:
                        </strong>{" "}
                        {formatDateTime(slotEnd)}
                    </span>

                    <span>
                        <strong style={{ color: "#1e293b" }}>
                            Release Reason:
                        </strong>{" "}
                        {releaseReason}
                    </span>
                </div>

                <span
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        padding: "4px 10px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: "600",
                        background: "#fef3c7",
                        color: "#92400e"
                    }}
                >
                    Release Request Pending
                </span>
            </div>
        </div>
    );
};


    // Added by Shweta - 2026-10-24
    // 90-day expiry notification for Sales Team Lead.
    const renderLifecycleExpiredCard = (n) => (
        <div
            key={n.notificationId}
            className="sales-lifecycle-notification"
            style={{
                background: n.isRead ? "#ffffff" : "#fff7f7",
                border: "1px solid #e2e8f0",
                borderLeft: "4px solid #dc2626",
                borderRadius: "12px",
                padding: "20px",
                marginBottom: "16px"
            }}
        >
            <div style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "10px"
            }}>
                <FiAlertTriangle color="#dc2626" size={20} />

                <h3 style={{
                    margin: 0,
                    fontSize: "15px",
                    color: "#0f172a"
                }}>
                    {n.title || "90-Day Assignment Expired"}
                </h3>
            </div>

            <p style={{
                fontSize: "13px",
                color: "#475569",
                lineHeight: 1.6
            }}>
                {n.message ||
                    "This candidate has completed 90 days without selection and requires reassignment."}
            </p>

            <div style={{
                background: "#f8fafc",
                borderRadius: "8px",
                padding: "12px",
                marginBottom: "14px",
                display: "grid",
                gap: "6px",
                fontSize: "13px"
            }}>
               {/* Added by Shweta - 2026-10-27 */}
<span>
    <strong>Candidate:</strong>{" "}
    {n.studentName ||
        (n.studentPersonId
            ? `Candidate #${n.studentPersonId}`
            : "-")}
</span>

<span>
    <strong>Previous Sales Employee:</strong>{" "}
    {n.employeeName || "-"}
</span>

                <span>
                    <strong>Notification Date:</strong>{" "}
                    {formatDateTime(n.createdAt)}
                </span>
            </div>

            
{/* Added by Shweta - 2026-10-24 */}
<button
    type="button"
    className="sched-btn sched-btn-sm"
    onClick={async () => {
        if (!n.salesStudentAssignmentId) {
            showToast(
                "Assignment information is missing.",
                "error"
            );
            return;
        }

        await markRead(n);

       navigate("/sales/team-lead/assign-students", {
            state: {
                lifecycleAssignmentId:
                    n.salesStudentAssignmentId,
                lifecycleStudentPersonId:
                    n.studentPersonId
            }
        });
    }}
>
    <FiUserCheck size={15} />
    {" "}Reassign Candidate
</button>

        </div>
    );


   
    // Added by Shweta - 2026-11-17
    const renderCoordinatorNotificationCard = (n) => (
        <div
            key={n.notificationId}
            style={{
                background: n.isRead ? "#ffffff" : "#f8fafc",
                border: "1px solid #e2e8f0",
                borderLeft: n.isRead
                    ? "1px solid #e2e8f0"
                    : "4px solid #2563eb",
                borderRadius: "12px",
                padding: "20px",
                display: "flex",
                gap: "16px",
                alignItems: "flex-start",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                marginBottom: "16px"
            }}
        >
            <div
                style={{
                    flexShrink: 0,
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "#eff6ff",
                    color: "#2563eb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}
            >
                <FiCalendar size={20} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        marginBottom: "6px"
                    }}
                >
                    <h3
                        style={{
                            fontSize: "15px",
                            fontWeight: "600",
                            color: "#0f172a",
                            margin: 0
                        }}
                    >
                        {n.title || "Interview Coordinator Notification"}
                    </h3>

                    {!n.isRead && (
                        <span
                            style={{
                                width: "8px",
                                height: "8px",
                                backgroundColor: "#2563eb",
                                borderRadius: "50%",
                                flexShrink: 0
                            }}
                        />
                    )}
                </div>

                <p
                    style={{
                        fontSize: "13px",
                        color: "#475569",
                        margin: "0 0 12px",
                        lineHeight: "1.5"
                    }}
                >
                    {n.message || "You have a new interview-related update."}
                </p>

                <div
                    style={{
                        background: "#f1f5f9",
                        padding: "10px",
                        borderRadius: "8px",
                        fontSize: "13px",
                        color: "#475569",
                        marginBottom: "14px"
                    }}
                >
                    <div>
                        <strong>Notification Type:</strong>{" "}
                        {getType(n).replaceAll("_", " ")}
                    </div>

                    <div>
                        <strong>Received:</strong>{" "}
                        {formatDateTime(n.createdAt)}
                    </div>
                </div>

                <button
                    type="button"
                    className="sched-btn sched-btn-sm"
                    onClick={async () => {
                        await markRead(n);
                        navigate("/interview-coordinator");
                    }}
                >
                    <FiEye size={15} />
                    {" "}Open Interview Coordinator Dashboard
                </button>
            </div>
        </div>
    );

    // Added by Shweta - 2026-10-24
    const renderCard = (n) => {
        switch (getType(n)) {
            case TYPE.ASSIGNED:
                return renderAssignedCard(n);

            case TYPE.INTERVIEW_TODAY:
            case TYPE.FEEDBACK_PENDING:
                return renderInterviewCard(n);

            case TYPE.PROFILE_PENDING:
                return renderEscalationCard(n);

            case TYPE.SLOT_RELEASE_REQUEST:
                return renderSlotReleaseRequestCard(n);

            case TYPE.INITIAL_EXPIRED:
                return renderLifecycleExpiredCard(n);

            // Added by Shweta - 2026-11-17
            case "IC_ALL":
                return renderCoordinatorNotificationCard(n);

            default:
                return null;
        }
    };

    if (loading) {
        return (
            <div className="notifications-page">
                <div className="empty-card">
                    <h3>Loading Notifications...</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="notifications-page">
            <div className="notifications-card-wrapper">
                <div className="card-header">
                    <div>
                        <PageTitle title="Notifications" />
                        <p className="subtitle-text">
                            View your Sales notifications
                        </p>
                    </div>

                    <div className="header-actions">
                        <button
                            type="button"
                            className="refresh-btn"
                            onClick={() => load(true)}
                            disabled={refreshing}
                        >
                            {refreshing ? "Refreshing..." : "↻ Refresh"}
                        </button>

                        <button
                            type="button"
                            className="back-btn"
                            onClick={() => navigate(-1)}
                        >
                            ← Back
                        </button>
                    </div>
                </div>

                {visibleSections.map((section) => {
                    const items = grouped[section.type] || [];

                    return (
                        <section key={section.type} className="notification-section">
                            <div className="section-header">
                                <div className="section-title">
                                    <span className={`status-dot ${section.dot}`} />
                                    <h2>{section.title}</h2>
                                </div>

                                <span className="count-badge today">
                                    {items.length}
                                </span>
                            </div>

                            {items.length === 0 ? (
                                <div className="empty-card">
                                    <h3>
                                        <FiBell size={18} /> {section.emptyTitle}
                                    </h3>
                                    <p>{section.emptyText}</p>
                                </div>
                            ) : (
                                <div>
                                    {items.map(renderCard)}
                                </div>
                            )}
                        </section>
                    );
                })}

                {historyRequest && (
                    <SalesCandidateInterviewHistoryModal
                        student={historyRequest}
                        roundType={historyRequest.roundType}
                        onClose={() => {
                            setHistoryRequest(null);
                            load(true); // Modal close hone par list refresh ho jayegi
                        }}
                    />
                )}
            </div>
        </div>
    );
}

export default SalesNotifications;