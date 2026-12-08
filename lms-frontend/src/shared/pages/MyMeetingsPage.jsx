import React, { useEffect, useMemo, useRef, useState } from "react";
// Added by Srishti Nigam | 08-Dec-2026 - useLocation to remember the open remark modal before View Assessment.
import { useLocation, useNavigate } from "react-router-dom";
import {
    FiX,
    FiEdit3,
    FiClock,
    FiCheckCircle,
    FiXCircle,
    FiMessageSquare,
    FiSend,
    FiInfo
} from "react-icons/fi";
import meetingService from "../services/meetingService";
// Added by Srishti Nigam | 03-Dec-2026 - Remark API for Counsellor / Team Lead.
import screeningService from "../../student/services/screeningService";
import "../styles/my-meetings.css";

import {
    parseUtcDateTime,
    formatUtcDate,
    formatUtcDateTime
} from "../utils/formatDate";
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../utils/constants";
const ROLE_BASE_PATH = {
    TRAINER: "/trainer",
    EMPLOYEE: "/trainer",
    PROJECT_COORDINATOR: "/project-coordinator",
    ADMIN: "/admin",
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
    COUNSELLOR: "/COUNSELLOR",
    COUNSELLOR_TEAM_LEAD: "/COUNSELLOR",
};

const MEETING_START_WINDOW_MINUTES = 15;
const MEETING_ACTION_REFRESH_INTERVAL = 30000;

const MyMeetingsPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const [meetings, setMeetings] = useState([]);

    const [status, setStatus] = useState(() => new URLSearchParams(window.location.search).get("status") || (["ADMIN", "COUNSELLOR_TEAM_LEAD"].includes(localStorage.getItem("role")) ? "COMPLETED" : "SCHEDULED"));
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(null);
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    // Added by Srishti Nigam | 04-Dec-2026 - separate "Remarks" tab so Remark and View Assessment never overlap.
    const [activeTab, setActiveTab] = useState(() => {
        const q = new URLSearchParams(window.location.search);
        return q.get("remarkStudent") || q.get("reviewStudent") ? "REMARKS" : "MEETINGS";
    });
    const [remarkMap, setRemarkMap] = useState({});
    const deepLinkHandled = useRef(false);
    const [currentTime, setCurrentTime] = useState(() => new Date());

    const role = localStorage.getItem("role") || "";
    const userId = localStorage.getItem("userId") || "";

    // Added by Shweta - 2026-11-30
    const loadMeetings = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await meetingService.getMyMeetings(status);

            let result = Array.isArray(response.data)
                ? [...response.data]
                : [];

            // Added by Srishti Nigam | 04-Dec-2026 - open student's technical meeting remark form from notification / application page.
            // Remark workflow deep link: ?remarkStudent=<id> (Counsellor) or ?reviewStudent=<id> (Admin / Team Lead)
            // opens that student's technical meeting details (remark form) directly.
            const linkParams = new URLSearchParams(window.location.search);
            const linkedStudent = linkParams.get("remarkStudent") || linkParams.get("reviewStudent");
            if (linkedStudent && !deepLinkHandled.current) {
                const target = result.find(
                    (m) =>
                        String(m.studentPersonId) === String(linkedStudent) &&
                        m.meetingType === "TECHNICAL_SCREEN" &&
                        m.status === "COMPLETED"
                );
                if (target) {
                    deepLinkHandled.current = true;
                    setSelectedMeeting(target);
                }
            }

            // All Meetings should display only the latest 10 records.
            if (activeTab !== "REMARKS" && (status === "" || status === "COMPLETED")) {
                result.sort((a, b) => {
                    const dateA = parseUtcDateTime(a.scheduledAt)?.getTime() || 0;
                    const dateB = parseUtcDateTime(b.scheduledAt)?.getTime() || 0;

                    return dateB - dateA;
                });

                result = result.slice(0, 10);
            }

            setMeetings(result);

        } catch (error) {
            console.error("My Meetings Error:", error);
            setMeetings([]);

            setError(
                error?.response?.data?.message || "Unable to load meetings."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMeetings();
    }, [status, activeTab]);

    // Added by Srishti Nigam | 04-Dec-2026 - Remarks tab: only completed technical meetings carry a remark.
    const remarkTabEnabled = isCounsellorRole(role) || role === "ADMIN";

    const switchTab = (tab) => {
        setActiveTab(tab);
        if (tab === "REMARKS") {
            setStatus("COMPLETED");
        } else {
            setStatus(
                ["ADMIN", "COUNSELLOR_TEAM_LEAD"].includes(role) ? "COMPLETED" : "SCHEDULED"
            );
        }
    };

    useEffect(() => {
        if (activeTab !== "REMARKS") return undefined;

        let cancelled = false;
        const rows = meetings.filter(
            (m) => m.meetingType === "TECHNICAL_SCREEN" && m.status === "COMPLETED"
        );

        Promise.allSettled(
            rows.map((m) =>
                screeningService
                    .getTechnicalRemark(m.meetingId)
                    .then((info) => [m.meetingId, info])
            )
        ).then((results) => {
            if (cancelled) return;
            const map = {};
            results.forEach((r) => {
                if (r.status === "fulfilled") map[r.value[0]] = r.value[1];
            });
            setRemarkMap(map);
        });

        return () => {
            cancelled = true;
        };
    }, [activeTab, meetings]);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, MEETING_ACTION_REFRESH_INTERVAL);

        return () => clearInterval(interval);
    }, []);

    const isOrganizer = (meeting) => {
        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        if (!meeting || !isCounsellorRole(role)) {
            return false;
        }

        return Number(meeting.counselorPersonId) === Number(userId);
    };

    // Added by Shweta - 2026-11-30
    const canCancelMeeting = (meeting) => {
        if (!meeting) {
            return false;
        }

        if (
            meeting.status !== "SCHEDULED"
            && meeting.status !== "IN_PROGRESS"
        ) {
            return false;
        }

        if (meeting.meetingType === "TECHNICAL_SCREEN") {
            return (
                isCounsellorRole(role)
                || [
                    "PROJECT_COORDINATOR",
                    "TRAINER",
                    "EMPLOYEE"
                ].includes(role)
            );
        }

        if (meeting.meetingType === "FINAL_REVIEW") {
            return (
                role === "ADMIN"
                || isCounsellorRole(role)
            );
        }

        return false;
    };

    const isMeetingStartWindowOpen = (meeting) => {
        if (!meeting || !meeting.scheduledAt) {
            return false;
        }

        const scheduledTime =
            parseUtcDateTime(meeting.scheduledAt)?.getTime();

        if (scheduledTime == null) return false;

        if (Number.isNaN(scheduledTime)) {
            return false;
        }

        const startWindow =
            scheduledTime - MEETING_START_WINDOW_MINUTES * 60 * 1000;

        return currentTime.getTime() >= startWindow;
    };

    const resolveMeetingAction = (meeting, currentRole) => {
        if (!meeting) {
            return null;
        }

        // Added by Shweta - 2026-11-30
        // Allow users to inspect cancelled ITA/Admin meeting details
        // and see the saved cancellation reason.
        if (
            meeting.status === "CANCELLED"
            && (
                meeting.meetingType === "TECHNICAL_SCREEN"
                || meeting.meetingType === "FINAL_REVIEW"
            )
        ) {
            return "DETAILS";
        }

        // added by shweta
        const scheduledAt = parseUtcDateTime(meeting.scheduledAt);

        const startWindow = scheduledAt
            ? scheduledAt.getTime() - 15 * 60 * 1000
            : null;

        const canStart =
            startWindow !== null &&
            Date.now() >= startWindow;

        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        if (isCounsellorRole(currentRole)) {
            // Added by Srishti Nigam - 26 Nov 2026 - Team Lead can open the Full Registration Application
            // (enroll student / employee) for Final Review meetings with Admin.
            if (
                currentRole === "COUNSELLOR_TEAM_LEAD" &&
                meeting.meetingType === "FINAL_REVIEW" &&
                (
                    meeting.status === "SCHEDULED" ||
                    meeting.status === "IN_PROGRESS" ||
                    meeting.status === "COMPLETED"
                )
            ) {
                return "OPEN_FULL_APPLICATION";
            }

            if (
                meeting.status === "COMPLETED" &&
                meeting.meetingType === "TECHNICAL_SCREEN"
            ) {
                return "VIEW_ASSESSMENT";
            }

            if (
                meeting.status === "COMPLETED" &&
                meeting.meetingType === "FINAL_REVIEW"
            ) {
                return "VIEW_APPLICATION";
            }

            if (
                meeting.status === "SCHEDULED" ||
                meeting.status === "IN_PROGRESS"
            ) {
                return "DETAILS";
            }

            return null;
        }

        // Added by Shweta - 2026-11-28
        // Project Coordinator handles ITA technical assessments.
        if (
            currentRole === "TRAINER" ||
            currentRole === "EMPLOYEE" ||
            currentRole === "PROJECT_COORDINATOR"
        ) {
            if (meeting.meetingType === "TECHNICAL_SCREEN") {
                if (meeting.status === "SCHEDULED") {
                    return canStart ? "START" : "DETAILS";
                }

                if (meeting.status === "IN_PROGRESS") {
                    return "CONTINUE";
                }

                if (meeting.status === "COMPLETED") {
                    return "VIEW_ASSESSMENT";
                }
            }

            return null;
        }

        if (currentRole === "ADMIN") {
            // Convert to Employee: no approve/reject step. Admin opens the
            // application, which reopens in employee-only mode.
            if (meeting.meetingType === "EMPLOYEE_CONVERSION") {
                if (
                    meeting.status === "SCHEDULED" ||
                    meeting.status === "ACCEPTED"
                ) {
                    return "COMPLETE_CONVERSION";
                }

                return null;
            }

            if (meeting.meetingType === "FINAL_REVIEW") {
                if (meeting.status === "SCHEDULED") {
                    // Added by Srishti Nigam | 04-Dec-2026 - Admin can always open the application
                    // (like Team Lead); at the scheduled time the meeting is started from here.
                    return canStart ? "REVIEW_APPLICATION" : "OPEN_FULL_APPLICATION";
                }

                if (meeting.status === "IN_PROGRESS") {
                    return "REVIEW_APPLICATION";
                }

                if (meeting.status === "COMPLETED") {
                    return "VIEW_APPLICATION";
                }
            }

            return null;
        }

        return null;
    };

    const basePath = ROLE_BASE_PATH[role];

    const goToMeeting = (meeting, page) => {
        if (!basePath) {
            console.error(
                `MyMeetingsPage: no route prefix configured for role "${role}".`
            );
            setError("Unable to open this meeting for your role.");
            return;
        }

        navigate(`${basePath}/meetings/${meeting.meetingId}/${page}`);
    };

    const goToApplication = (meeting) => {
        if (!meeting?.studentPersonId) {
            setError("Student application could not be identified.");
            return;
        }

        if (role === "ADMIN") {
            navigate(`/admin/applications/${meeting.studentPersonId}`);
            return;
        }

        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        if (isCounsellorRole(role)) {
            navigate(`/COUNSELLOR/application/${meeting.studentPersonId}`);
            return;
        }

        setError("Application is not available for your role.");
    };

    const handleMeetingAction = async (meeting) => {
        const action = resolveMeetingAction(meeting, role);

        if (!action) {
            return;
        }

        if (action === "DETAILS") {
            setSelectedMeeting(meeting);
            return;
        }

        if (action === "COMPLETE_CONVERSION") {
            goToApplication(meeting);
            return;
        }

        if (action === "VIEW_APPLICATION") {
            goToApplication(meeting);
            return;
        }

        // Added by Srishti Nigam - 26 Nov 2026 - Team Lead opens the Full Registration Application
        if (action === "OPEN_FULL_APPLICATION") {
            if (!meeting?.studentPersonId) {
                setError("Student application could not be identified.");
                return;
            }
            // Added by Srishti Nigam | 04-Dec-2026 - Admin and Team Lead both open the full application.
            navigate(
                role === "ADMIN"
                    ? `/admin/applications/${meeting.studentPersonId}`
                    : `/COUNSELLOR/full-application/${meeting.studentPersonId}`
            );
            return;
        }

        if (action === "VIEW_ASSESSMENT") {
            goToMeeting(meeting, "technical-assessment");
            return;
        }

        // Added by Shweta - 2026-11-28
        if (
            role === "TRAINER" ||
            role === "EMPLOYEE" ||
            role === "PROJECT_COORDINATOR"
        ) {
            if (meeting.meetingType !== "TECHNICAL_SCREEN") {
                return;
            }

            if (action === "START" || action === "CONTINUE") {
                try {
                    setActionLoading(meeting.meetingId);

                    if (action === "START") {
                        await meetingService.startMeeting(meeting.meetingId);
                    }

                    goToMeeting(meeting, "technical-assessment");
                } catch (error) {
                    console.error("Technical Meeting Error:", error);

                    setError(
                        error?.response?.data?.message ||
                        "Unable to start technical assessment."
                    );
                } finally {
                    setActionLoading(null);
                }
            }

            return;
        }

        if (role === "ADMIN" && meeting.meetingType === "FINAL_REVIEW") {
            if (action === "REVIEW_APPLICATION") {
                try {
                    setActionLoading(meeting.meetingId);

                    if (meeting.status === "SCHEDULED") {
                        await meetingService.startMeeting(meeting.meetingId);
                    }

                    goToApplication(meeting);
                } catch (error) {
                    console.error("Final Review Meeting Error:", error);
                    setError(
                        error?.response?.data?.message ||
                        "Unable to open final review application."
                    );
                } finally {
                    setActionLoading(null);
                }
            }
        }
    };

    // Added by Shweta - 2026-11-30
    const handleCancelMeeting = async (meetingId, reason) => {
        await meetingService.cancelMeeting(meetingId, reason);

        // Close details modal after successful cancellation.
        setSelectedMeeting(null);

        // Reload the current filter so the cancelled meeting
        // disappears from active lists or appears in Cancelled filter.
        await loadMeetings();
    };

    const filteredMeetings = useMemo(() => {
        const value = search.trim().toLowerCase();

        if (!value) {
            return meetings;
        }

        return meetings.filter((meeting) =>
            [
                meeting.studentName,
                meeting.counselorName,
                meeting.participantName,
                meeting.participantRole,
                meeting.meetingType,
                meeting.status,
            ]
                .filter(Boolean)
                .some((field) => field.toString().toLowerCase().includes(value))
        );
    }, [meetings, search, currentTime]);

    const remarkRows = useMemo(
        () =>
            filteredMeetings.filter(
                (m) => m.meetingType === "TECHNICAL_SCREEN" && m.status === "COMPLETED"
            ),
        [filteredMeetings]
    );

    const remarkRowState = (info) => {
        if (!info) return { key: "unknown", label: "Open to view" };
        if (!info.submitted) return { key: "pending-form", label: "Remark pending" };
        const st = (info.approvalStatus || "PENDING").toLowerCase();
        return {
            key: st,
            label: st === "pending" ? "Awaiting approval" : st === "approved" ? "Approved" : "Rejected"
        };
    };

    const pageTitle =
        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        isCounsellorRole(role) ? "Scheduled Meetings" : "My Meetings";

    const pageDescription =
        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        isCounsellorRole(role)
            // Added by Srishti Nigam - 2-12-26 - Text shows Project Coordinator instead of ITA.
            ? "Manage meetings scheduled with Project Coordinator and Admin participants."
            : "View and manage meetings associated with you.";

    return (
        <div className="my-meetings-page">
            <div className="my-meetings-header">
                <div>
                    <h1>{pageTitle}</h1>
                    <p>{pageDescription}</p>
                </div>
            </div>

            {/* Added by Srishti Nigam | 04-Dec-2026 - Meetings / Remarks tabs */}
            {remarkTabEnabled && (
                <div className="my-meetings-tabs" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "MEETINGS"}
                        className={`my-meetings-tab ${activeTab === "MEETINGS" ? "is-active" : ""}`}
                        onClick={() => switchTab("MEETINGS")}
                    >
                        Meetings
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "REMARKS"}
                        className={`my-meetings-tab ${activeTab === "REMARKS" ? "is-active" : ""}`}
                        onClick={() => switchTab("REMARKS")}
                    >
                        Remarks
                    </button>
                </div>
            )}

            <div className="my-meetings-filters">
                <div className="meeting-search">
                    <input
                        type="text"
                        placeholder="Search student or participant..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                {activeTab !== "REMARKS" && (
                    <select
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                    >
                        {/* Added by Shweta - 2026-11-30 */}
                        <option value="">All Meetings</option>
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                    </select>
                )}
            </div>

            {/* Added by Srishti Nigam | 04-Dec-2026 - Remarks tab: one clear action per row, no overlap with View Assessment */}
            {activeTab === "REMARKS" && !loading && !error && (
                remarkRows.length === 0 ? (
                    <div className="my-meetings-empty">
                        <h3>No remarks found</h3>
                        <p>Remarks appear here after a technical assessment is completed.</p>
                    </div>
                ) : (
                    <div className="my-meetings-table-wrapper">
                        <table className="my-meetings-table">
                            <thead>
                            <tr>
                                <th>Assessment Date</th>
                                <th>Student</th>
                                <th>Assessed By</th>
                                <th>Remark Status</th>
                                <th>Action</th>
                            </tr>
                            </thead>
                            <tbody>
                            {remarkRows.map((meeting) => {
                                const info = remarkMap[meeting.meetingId];
                                const st = remarkRowState(info);
                                const reviewer = role === "ADMIN" || role === "COUNSELLOR_TEAM_LEAD";
                                const label =
                                    info?.canSubmit && !info?.submitted
                                        ? "Add Remark"
                                        : reviewer && info?.submitted && info?.approvalStatus === "PENDING"
                                            ? "Review Remark"
                                            : "View Remark";

                                return (
                                    <tr key={meeting.meetingId}>
                                        <td>
                                            <div className="meeting-date-cell">
                                                <strong>{formatDate(meeting.scheduledAt)}</strong>
                                                <span>{formatTime(meeting.scheduledAt)}</span>
                                            </div>
                                        </td>
                                        <td><span className="meeting-student-name">{meeting.studentName}</span></td>
                                        <td>
                                            <div className="meeting-with-cell">
                                                <strong>{meeting.participantName}</strong>
                                                <span className="meeting-role">{meeting.participantRole}</span>
                                            </div>
                                        </td>
                                        <td><span className={`remark-chip remark-chip-${st.key}`}>{st.label}</span></td>
                                        <td>
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                onClick={() => setSelectedMeeting(meeting)}
                                            >
                                                {label}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                )
            )}

            {loading && (
                <div className="my-meetings-state">Loading meetings...</div>
            )}

            {!loading && error && (
                <div className="my-meetings-error">{error}</div>
            )}

            {activeTab !== "REMARKS" && !loading && !error && filteredMeetings.length === 0 && (
                <div className="my-meetings-empty">
                    <h3>No meetings found</h3>
                    <p>You currently have no meetings matching the selected filter.</p>
                </div>
            )}

            {activeTab !== "REMARKS" && !loading && !error && filteredMeetings.length > 0 && (
                <div className="my-meetings-table-wrapper">
                    <table className="my-meetings-table">
                        <thead>
                        <tr>
                            <th>Date & Time</th>
                            <th>Student</th>
                            {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
                            {isCounsellorRole(role) && <th>Meeting With</th>}
                            {!isCounsellorRole(role) && <th>Scheduled By</th>}
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                        </thead>

                        <tbody>
                        {filteredMeetings.map((meeting) => {
                            const action = resolveMeetingAction(meeting, role);
                            const organizer = isOrganizer(meeting);

                            return (
                                <tr key={meeting.meetingId}>
                                    <td>
                                        <div className="meeting-date-cell">
                                            <strong>{formatDate(meeting.scheduledAt)}</strong>
                                            <span>{formatTime(meeting.scheduledAt)}</span>
                                        </div>
                                    </td>

                                    <td>
                      <span className="meeting-student-name">
                        {meeting.studentName}
                      </span>
                                        {meeting.meetingType === "EMPLOYEE_CONVERSION" && (
                                            <span className="meeting-type-badge">
                                                Employee Conversion
                                            </span>
                                        )}
                                    </td>

                                    {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
                                    {isCounsellorRole(role) && (
                                        <td>
                                            <div className="meeting-with-cell">
                                                <strong>{meeting.participantName}</strong>
                                                <span className="meeting-role">
                            {meeting.participantRole}
                          </span>
                                            </div>
                                        </td>
                                    )}

                                    {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
                                    {!isCounsellorRole(role) && (
                                        <td>
                                            <div className="meeting-scheduled-by">
                                                {organizer ? (
                                                    <span className="meeting-you-badge">You</span>
                                                ) : (
                                                    <span>{meeting.counselorName}</span>
                                                )}
                                            </div>
                                        </td>
                                    )}

                                    <td>
                      <span
                          className={`meeting-status meeting-status-${meeting.status?.toLowerCase()}`}
                      >
                        {formatStatus(meeting.status)}
                      </span>
                                    </td>

                                    <td>
                                        {!action && <span className="meeting-no-action">—</span>}

                                        {action === "DETAILS" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                View Details
                                            </button>
                                        )}

                                        {action === "VIEW_ASSESSMENT" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                View Assessment
                                            </button>
                                        )}

                                        {action === "VIEW_APPLICATION" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                View Application
                                            </button>
                                        )}

                                        {/* Added by Srishti Nigam - 26 Nov 2026 - Team Lead: open Full Registration Application */}
                                        {action === "OPEN_FULL_APPLICATION" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                Open Application
                                            </button>
                                        )}

                                        {action === "REVIEW_APPLICATION" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                disabled={actionLoading === meeting.meetingId}
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                {actionLoading === meeting.meetingId
                                                    ? "Opening..."
                                                    : "Review Application"}
                                            </button>
                                        )}

                                        {action === "COMPLETE_CONVERSION" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                Open Application
                                            </button>
                                        )}

                                        {action === "START" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                disabled={actionLoading === meeting.meetingId}
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                {actionLoading === meeting.meetingId
                                                    ? "Starting..."
                                                    : "Start Meeting"}
                                            </button>
                                        )}

                                        {action === "CONTINUE" && (
                                            <button
                                                type="button"
                                                className="meeting-action-btn"
                                                disabled={actionLoading === meeting.meetingId}
                                                onClick={() => handleMeetingAction(meeting)}
                                            >
                                                {actionLoading === meeting.meetingId
                                                    ? "Opening..."
                                                    : "Continue Meeting"}
                                            </button>
                                        )}

                                        {/* Added by Shweta - 2026-11-30 */}
                                        {canCancelMeeting(meeting) && (
                                            <button
                                                type="button"
                                                className="meeting-cancel-link"
                                                onClick={() => setSelectedMeeting(meeting)}
                                            >
                                                Cancel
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

            {selectedMeeting && (
                <MeetingDetailsModal
                    meeting={selectedMeeting}
                    role={role}
                    canCancel={canCancelMeeting(selectedMeeting)}
                    onCancelMeeting={handleCancelMeeting}
                    onRemarkChanged={(meetingId, info) =>
                        setRemarkMap((prev) => ({ ...prev, [meetingId]: info }))
                    }
                    onClose={() => setSelectedMeeting(null)}
                    onViewAssessment={() => {
                        const meeting = selectedMeeting;
                        setSelectedMeeting(null);

                        if (meeting.meetingType === "TECHNICAL_SCREEN") {
                            // Added by Srishti Nigam | 08-Dec-2026 - Add Remark / Review Remark modal se View Assessment
                            // kholne par pehle current history entry ko deep link (?status=COMPLETED&remarkStudent=<id>)
                            // bana dete hain. Isse assessment page ka Back (navigate(-1)) isi page par aata hai aur
                            // existing deep-link logic usi student ka remark modal dobara khol deta hai.
                            if (meeting.studentPersonId) {
                                navigate(
                                    `${location.pathname}?status=COMPLETED&remarkStudent=${meeting.studentPersonId}`,
                                    { replace: true }
                                );
                            }
                            goToMeeting(meeting, "technical-assessment");
                            return;
                        }

                        if (meeting.meetingType === "FINAL_REVIEW") {
                            goToApplication(meeting);
                        }
                    }}
                />
            )}
        </div>
    );
};

// Added by Shweta - 2026-11-30
const MeetingDetailsModal = ({
                                 meeting,
                                 role,
                                 canCancel,
                                 onCancelMeeting,
                                 onClose,
                                 onRemarkChanged,
                                 onViewAssessment,
                             }) => {
    // Added by Shweta - 2026-11-30
    const [showCancelConfirmation, setShowCancelConfirmation] =
        useState(false);

    const [cancelReason, setCancelReason] = useState("");

    const [cancelLoading, setCancelLoading] = useState(false);

    const [cancelError, setCancelError] = useState("");

    // Added by Srishti Nigam | 03-Dec-2026 - Counsellor / Team Lead remark state (internal, one per meeting).
    const [remarkInfo, setRemarkInfo] = useState(null);
    const [remarkText, setRemarkText] = useState("");
    const [remarkLoading, setRemarkLoading] = useState(false);
    const [remarkError, setRemarkError] = useState("");
    const [reviewNote, setReviewNote] = useState("");
    const [reviewLoading, setReviewLoading] = useState(false);

    // Added by Srishti Nigam | 03-Dec-2026 - Counsellor submits; Admin / Team Lead reviews.
    const reviewerApplicable = role === "ADMIN" || role === "COUNSELLOR_TEAM_LEAD";
    const remarkApplicable =
        (isCounsellorRole(role) || reviewerApplicable) &&
        meeting.status === "COMPLETED" &&
        meeting.meetingType === "TECHNICAL_SCREEN";

    // Added by Srishti Nigam | 03-Dec-2026 - Load remark; non-assigned counsellors get 403/400 and simply see no remark section.
    useEffect(() => {
        if (!remarkApplicable) return;

        screeningService
            .getTechnicalRemark(meeting.meetingId)
            .then(setRemarkInfo)
            .catch(() => setRemarkInfo(null));
    }, [remarkApplicable, meeting.meetingId]);

    // Candidate result + registration-time (Counsellor) and Project Coordinator feedback.
    // Backend already hides feedback the logged-in role is not allowed to see (it returns null).
    const [assessmentInfo, setAssessmentInfo] = useState(null);

    useEffect(() => {
        if (!remarkApplicable) return;

        screeningService
            .getTechnicalAssessment(meeting.meetingId)
            .then(setAssessmentInfo)
            .catch(() => setAssessmentInfo(null));
    }, [remarkApplicable, meeting.meetingId]);

    const handleSubmitRemark = async () => {
        if (!remarkText.trim()) {
            setRemarkError("Please enter the remark.");
            return;
        }

        try {
            setRemarkLoading(true);
            setRemarkError("");

            const saved = await screeningService.submitTechnicalRemark(
                meeting.meetingId,
                remarkText.trim()
            );

            setRemarkInfo(saved);
            onRemarkChanged?.(meeting.meetingId, saved);
            // The "Remark Required" notification is removed by the backend; refresh the bell.
            window.dispatchEvent(new Event("notification-read"));
        } catch (err) {
            setRemarkError(
                err?.response?.data?.message ||
                err?.response?.data ||
                "Unable to submit the remark."
            );
        } finally {
            setRemarkLoading(false);
        }
    };

    // Added by Srishti Nigam | 03-Dec-2026 - Approval controls next workflow state.
    const handleRemarkReview = async (decision) => {
        try {
            setReviewLoading(true);
            setRemarkError("");
            const updated = await screeningService.reviewTechnicalRemark(
                meeting.meetingId, decision, reviewNote.trim()
            );
            setRemarkInfo(updated);
            onRemarkChanged?.(meeting.meetingId, updated);
            window.dispatchEvent(new Event("notification-read"));
        } catch (error) {
            setRemarkError(error?.response?.data?.message || error?.response?.data || "Unable to review the remark.");
        } finally {
            setReviewLoading(false);
        }
    };

    const handleConfirmCancellation = async () => {
        const reason = cancelReason.trim();

        if (!reason) {
            setCancelError("Please enter a cancellation reason.");
            return;
        }

        if (reason.length > 500) {
            setCancelError(
                "Cancellation reason cannot exceed 500 characters."
            );
            return;
        }

        try {
            setCancelLoading(true);
            setCancelError("");

            await onCancelMeeting(meeting.meetingId, reason);
        } catch (error) {
            console.error("Meeting Cancellation Error:", error);

            setCancelError(
                error?.response?.data?.message
                || "Unable to cancel this meeting."
            );
        } finally {
            setCancelLoading(false);
        }
    };

    if (!meeting) {
        return null;
    }

    const isCompleted = meeting.status === "COMPLETED";

    // Added by Srishti Nigam | 04-Dec-2026 - Remark panel state (shown at the very top of the modal).
    const remarkSubmitted = remarkInfo?.submitted === true;
    const remarkApproval = (remarkInfo?.approvalStatus || "PENDING").toUpperCase();
    const showRemarkForm = remarkApplicable && remarkInfo && remarkInfo.canSubmit && !remarkSubmitted;
    const canReviewRemark = reviewerApplicable && remarkSubmitted && remarkApproval === "PENDING";
    const remarkKey = !remarkSubmitted ? "pending-form" : remarkApproval.toLowerCase();
    const remarkChipLabel = {
        "pending-form": "Remark pending",
        pending: "Awaiting approval",
        approved: "Approved",
        rejected: "Rejected"
    }[remarkKey];
    const remarkTitle = showRemarkForm
        ? "Add your remark"
        : remarkSubmitted
            ? "Counsellor remark"
            : "Remark";

    return (
        <div className="meeting-modal-overlay" onClick={onClose}>
            <div
                className="meeting-details-modal"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="meeting-modal-header">
                    <div>
                        <span className="meeting-modal-eyebrow">Meeting Details</span>
                    </div>

                    <button
                        type="button"
                        className="meeting-modal-close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <FiX size={19} />
                    </button>
                </div>

                <div className="meeting-modal-status-row">
          <span
              className={`meeting-status meeting-status-${meeting.status?.toLowerCase()}`}
          >
            {formatStatus(meeting.status)}
          </span>

                    {/* View Assessment sits next to the status so it can be opened before submitting the remark */}
                    {isCompleted && meeting.meetingType === "TECHNICAL_SCREEN" && (
                        <button
                            type="button"
                            className="meeting-action-btn meeting-view-assessment-btn"
                            onClick={onViewAssessment}
                        >
                            View Assessment
                        </button>
                    )}
                </div>

                {/* Candidate name + performance result (shown first) */}
                {(assessmentInfo?.studentName || meeting.studentName) && (
                    <div className="meeting-candidate-summary">
                        <span className="meeting-candidate-name">
                            {assessmentInfo?.studentName || meeting.studentName}
                        </span>
                        {assessmentInfo?.result && (
                            <span className="meeting-candidate-result">
                                delivered a
                                <strong className={`meeting-result-pill meeting-result-${String(assessmentInfo.result).toLowerCase()}`}>
                                    {formatStatus(assessmentInfo.result)}
                                </strong>
                                performance in the technical assessment
                            </span>
                        )}
                    </div>
                )}

                <div className="meeting-details-grid">
                    <div className="meeting-detail-item">
                        <span>Meeting With</span>
                        <strong>{meeting.participantName}</strong>
                        <small>{meeting.participantRole}</small>
                    </div>

                    <div className="meeting-detail-item">
                        <span>Scheduled By</span>
                        <strong>
                            {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
                            {isCounsellorRole(role) ? "You" : meeting.counselorName}
                        </strong>
                    </div>

                    <div className="meeting-detail-item">
                        <span>Meeting Type</span>
                        <strong>{formatMeetingType(meeting.meetingType)}</strong>
                    </div>

                    <div className="meeting-detail-item">
                        <span>Scheduled Date</span>
                        <strong>{formatDate(meeting.scheduledAt)}</strong>
                    </div>

                    <div className="meeting-detail-item">
                        <span>Scheduled Time</span>
                        <strong>{formatTime(meeting.scheduledAt)}</strong>
                    </div>

                    <div className="meeting-detail-item">
                        <span>Started At</span>
                        <strong>
                            {meeting.startedAt
                                ? formatDateTime(meeting.startedAt)
                                : "Not started"}
                        </strong>
                    </div>

                    <div className="meeting-detail-item">
                        <span>Completed At</span>
                        <strong>
                            {meeting.completedAt
                                ? formatDateTime(meeting.completedAt)
                                : "Not completed"}
                        </strong>
                    </div>
                </div>

                {/* Counsellor feedback written at candidate registration time */}
                {remarkApplicable && assessmentInfo?.counsellorCommunicationAssessment?.feedback && (
                    <div className="meeting-feedback-card">
                        <span className="meeting-feedback-title">
                            Counsellor feedback (at candidate registration)
                        </span>
                        <p>{assessmentInfo.counsellorCommunicationAssessment.feedback}</p>
                    </div>
                )}

                {/* Project Coordinator feedback (only returned for roles allowed to see it) */}
                {remarkApplicable && assessmentInfo?.trainerCommunicationAssessment?.feedback && (
                    <div className="meeting-feedback-card">
                        <span className="meeting-feedback-title">
                            Project Coordinator feedback
                        </span>
                        <p>{assessmentInfo.trainerCommunicationAssessment.feedback}</p>
                    </div>
                )}

                {/* Added by Srishti Nigam | 04-Dec-2026 - Redesigned Technical Assessment Remark block (icon header, progress steps, cleaner form / review layout). */}
                {remarkApplicable && remarkInfo && (
                    <section className={`remark-panel remark-panel-${remarkKey}`}>
                        <div className="remark-panel-head">
                            <span className="remark-panel-icon" aria-hidden="true">
                                {remarkKey === "approved" ? <FiCheckCircle size={20} />
                                    : remarkKey === "rejected" ? <FiXCircle size={20} />
                                        : remarkKey === "pending" ? <FiClock size={20} />
                                            : <FiEdit3 size={20} />}
                            </span>
                            <div className="remark-panel-heading">
                                <span className="remark-panel-eyebrow">Technical Assessment Remark</span>
                                <h3>{remarkTitle}</h3>
                            </div>
                            <span className={`remark-chip remark-chip-${remarkKey}`}>{remarkChipLabel}</span>
                        </div>

                        {/* Progress steps: Remark -> Review -> Decision */}
                        <ol className="remark-steps">
                            <li className={`remark-step ${remarkSubmitted ? "is-done" : "is-current"}`}>
                                <span className="remark-step-dot">{remarkSubmitted ? "✓" : "1"}</span>
                                <span className="remark-step-label">Remark</span>
                            </li>
                            <li className={`remark-step ${!remarkSubmitted ? "" : remarkApproval === "PENDING" ? "is-current" : "is-done"}`}>
                                <span className="remark-step-dot">{remarkSubmitted && remarkApproval !== "PENDING" ? "✓" : "2"}</span>
                                <span className="remark-step-label">Review</span>
                            </li>
                            <li className={`remark-step ${remarkApproval === "APPROVED" && remarkSubmitted ? "is-done is-success" : remarkApproval === "REJECTED" && remarkSubmitted ? "is-done is-danger" : ""}`}>
                                <span className="remark-step-dot">
                                    {remarkSubmitted && remarkApproval === "APPROVED" ? "✓"
                                        : remarkSubmitted && remarkApproval === "REJECTED" ? "✕" : "3"}
                                </span>
                                <span className="remark-step-label">Decision</span>
                            </li>
                        </ol>

                        {showRemarkForm && (
                            <div className="remark-form">
                                <label className="remark-field-label" htmlFor="meeting-remark">
                                    Your remark for this candidate after assessment
                                </label>
                                <textarea
                                    id="meeting-remark"
                                    className="remark-textarea"
                                    value={remarkText}
                                    onChange={(event) => {
                                        setRemarkText(event.target.value);
                                        setRemarkError("");
                                    }}
                                    placeholder="Write your remark here..."
                                    maxLength={2000}
                                    rows={5}
                                    disabled={remarkLoading}
                                />

                                <div className="remark-panel-footer">
                                    <span className={`remark-counter ${remarkText.length > 1800 ? "is-near-limit" : ""}`}>
                                        {remarkText.length}/2000
                                    </span>
                                    <button
                                        type="button"
                                        className="remark-btn remark-btn-primary"
                                        disabled={remarkLoading || !remarkText.trim()}
                                        onClick={handleSubmitRemark}
                                    >
                                        <FiSend size={15} />
                                        {remarkLoading ? "Submitting..." : "Submit Remark"}
                                    </button>
                                </div>
                            </div>
                        )}

                        {!remarkSubmitted && !showRemarkForm && (
                            <p className="remark-panel-hint">
                                <FiInfo size={15} />
                                <span>The Counsellor has not submitted the remark yet.</span>
                            </p>
                        )}

                        {remarkSubmitted && (
                            <div className="remark-body">
                                <div className="remark-quote">
                                    <FiMessageSquare className="remark-quote-icon" size={16} />
                                    <p>{remarkInfo.remark}</p>
                                </div>

                                {remarkInfo.reviewNote && (
                                    <div className="remark-review-note">
                                        <span className="remark-review-note-label">Review note</span>
                                        <p>{remarkInfo.reviewNote}</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {canReviewRemark && (
                            <div className="remark-review-box">
                                <label className="remark-field-label" htmlFor="remark-review-note">
                                    Review note <span className="remark-optional">(optional)</span>
                                </label>
                                <textarea
                                    id="remark-review-note"
                                    className="remark-textarea"
                                    value={reviewNote}
                                    onChange={(event) => setReviewNote(event.target.value)}
                                    rows={3}
                                    maxLength={1000}
                                    disabled={reviewLoading}
                                    placeholder="Add a note for the Counsellor..."
                                />
                                <div className="remark-panel-footer remark-panel-footer-right">
                                    <button
                                        type="button"
                                        className="remark-btn remark-btn-danger"
                                        disabled={reviewLoading}
                                        onClick={() => handleRemarkReview("REJECTED")}
                                    >
                                        <FiXCircle size={15} />
                                        Reject
                                    </button>
                                    <button
                                        type="button"
                                        className="remark-btn remark-btn-success"
                                        disabled={reviewLoading}
                                        onClick={() => handleRemarkReview("APPROVED")}
                                    >
                                        <FiCheckCircle size={15} />
                                        Accept
                                    </button>
                                </div>
                            </div>
                        )}

                        {remarkError && <div className="remark-error">{remarkError}</div>}

                        {remarkApproval === "APPROVED" && remarkSubmitted && (
                            <p className="remark-note remark-note-success">
                                <FiCheckCircle size={16} />
                                <span>Remark accepted. The Counsellor can now schedule the meeting with Admin.</span>
                            </p>
                        )}
                        {remarkApproval === "REJECTED" && remarkSubmitted && (
                            <p className="remark-note remark-note-danger">
                                <FiXCircle size={16} />
                                <span>Remark rejected. No meeting can be scheduled for this student.</span>
                            </p>
                        )}
                    </section>
                )}

                {!isCompleted && (
                    <div className="meeting-modal-info">
                        {meeting.meetingType === "EMPLOYEE_CONVERSION"
                            ? "The Admin will open the application to complete the employee enrollment."
                            : meeting.status === "SCHEDULED"
                                ? "This meeting is scheduled and is waiting for the assigned participant to start it."
                                : "This meeting is currently in progress. The assigned participant is conducting the meeting."}
                    </div>
                )}

                {/* Added by Shweta - 2026-11-30 */}
                {meeting.status === "CANCELLED" && meeting.rejectionReason && (
                    <div className="meeting-cancelled-reason">
                        <strong>Cancellation Reason</strong>
                        <p>{meeting.rejectionReason}</p>
                    </div>
                )}

                {showCancelConfirmation && (
                    <div className="meeting-cancel-confirmation">
                        <h3>Are you sure you want to cancel this meeting?</h3>

                        <p>
                            This action will cancel the scheduled meeting.
                            The existing meeting date and history will be preserved.
                        </p>

                        <label htmlFor="meeting-cancellation-reason">
                            Cancellation Reason
                        </label>

                        <textarea
                            id="meeting-cancellation-reason"
                            value={cancelReason}
                            onChange={(event) => {
                                setCancelReason(event.target.value);
                                setCancelError("");
                            }}
                            placeholder="Enter the reason for cancelling this meeting..."
                            maxLength={500}
                            rows={3}
                            disabled={cancelLoading}
                        />

                        <div className="meeting-cancel-character-count">
                            {cancelReason.length}/500
                        </div>

                        {cancelError && (
                            <div className="meeting-cancel-error">
                                {cancelError}
                            </div>
                        )}
                    </div>
                )}

                {/* Added by Shweta - 2026-11-30 */}
                <div className="meeting-modal-footer">

                    <div className="meeting-modal-footer-left">
                        {canCancel && !showCancelConfirmation && (
                            <button
                                type="button"
                                className="meeting-cancel-button"
                                onClick={() => {
                                    setShowCancelConfirmation(true);
                                    setCancelError("");
                                }}
                            >
                                Cancel Meeting
                            </button>
                        )}

                        {showCancelConfirmation && (
                            <button
                                type="button"
                                className="meeting-modal-secondary-btn"
                                disabled={cancelLoading}
                                onClick={() => {
                                    setShowCancelConfirmation(false);
                                    setCancelReason("");
                                    setCancelError("");
                                }}
                            >
                                Back
                            </button>
                        )}
                    </div>

                    <div className="meeting-modal-footer-right">

                        {showCancelConfirmation && (
                            <button
                                type="button"
                                className="meeting-cancel-confirm-button"
                                disabled={cancelLoading || !cancelReason.trim()}
                                onClick={handleConfirmCancellation}
                            >
                                {cancelLoading
                                    ? "Cancelling..."
                                    : "Confirm Cancellation"}
                            </button>
                        )}

                        <button
                            type="button"
                            className="meeting-modal-secondary-btn"
                            onClick={onClose}
                            disabled={cancelLoading}
                        >
                            Close
                        </button>

                        {isCompleted &&
                            meeting.meetingType === "FINAL_REVIEW" &&
                            (role === "ADMIN" || isCounsellorRole(role)) && (
                                <button
                                    type="button"
                                    className="meeting-action-btn"
                                    onClick={onViewAssessment}
                                >
                                    View Application
                                </button>
                            )}

                    </div>
                </div>
            </div>
        </div>
    );
};

const formatDate = (value) => {
    if (!value) return "N/A";
    return formatUtcDate(value);
};

// Added by Shweta - 2026-11-02
const formatTime = (value) => {
    if (!value) return "N/A";

    return formatUtcDateTime(value, {
        day: undefined,
        month: undefined,
        year: undefined
    });
};

const formatDateTime = (value) => {
    if (!value) {
        return "N/A";
    }

    return `${formatDate(value)} ${formatTime(value)}`;
};

const formatStatus = (status) => {
    if (!status) {
        return "Unknown";
    }

    return status
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatMeetingType = (meetingType) => {
    if (!meetingType) {
        return "N/A";
    }

    return meetingType
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

export default MyMeetingsPage;