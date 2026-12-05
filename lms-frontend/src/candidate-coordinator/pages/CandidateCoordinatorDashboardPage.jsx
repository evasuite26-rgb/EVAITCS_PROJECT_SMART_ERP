import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "../../shared/components/ToastContext";

import {
    getCoordinatorDashboard,
    getCoordinatorTasks,
    getCoordinatorCallHistory,
    logCoordinatorCall
} from "../services/candidateCoordinatorService";

import "../styles/candidateCoordinator.css";

/* ------------------------------------------------------------------ */
/* Date helpers                                                        */
/* Backend decides "today" with LocalDate.now(Clock.systemUTC()), so   */
/* the UI must use the SAME UTC date, otherwise button state and       */
/* server validation disagree between 12:00 AM and 5:30 AM IST.        */
/* ------------------------------------------------------------------ */
const TODAY = () => new Date().toISOString().slice(0, 10);

const TOMORROW = () =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10);

/* ------------------------------------------------------------------ */
/* Task business rules (single source of truth for the whole page)     */
/* ------------------------------------------------------------------ */
const isOpenTask = (task) =>
    task.taskStatus === "PENDING" || task.taskStatus === "ESCALATED";

// Log Call allowed ONLY on the scheduled day.
// ESCALATED (missed) tasks stay callable, otherwise they could never be resolved.
const canLogCall = (task) => {
    // PENDING + ESCALATED: allowed on the scheduled day and after it (missed calls).
    // Never before the scheduled day.
    return isOpenTask(task) && task.scheduledDate <= TODAY();
};

// ESCALATED by backend (complaint / scheduler) OR a PENDING task whose date has passed.
// The second part keeps the UI correct even if the backend job has not run yet.
const isEscalated = (task) =>
    task.taskStatus === "ESCALATED" ||
    (task.taskStatus === "PENDING" && task.scheduledDate < TODAY());

const getLogCallHint = (task) => {
    if (canLogCall(task)) return "Record this call";
    if (task.taskStatus === "PENDING" && task.scheduledDate > TODAY()) {
        return `Available on ${task.scheduledDate}`;
    }
    return "Not available";
};

const getDueState = (task) => {
    if (!isOpenTask(task)) return "closed";
    const today = TODAY();
    if (task.scheduledDate < today) return "overdue";
    if (task.scheduledDate === today) return "today";
    return "upcoming";
};

// Returns Map<personId, task> -> ONLY the next upcoming PENDING task per candidate.
// Completed / cancelled / date-passed tasks are skipped automatically,
// so as soon as one is done or expires, the next one takes its place.
const buildNextTaskMap = (tasks, includeToday = true) => {
    const today = TODAY();
    const map = new Map();

    tasks
        .filter(t =>
            t.taskStatus === "PENDING" &&
            (includeToday ? t.scheduledDate >= today : t.scheduledDate > today))
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
        .forEach(t => {
            if (!map.has(t.personId)) map.set(t.personId, t);
        });

    return map;
};

const VIEW_CONFIG = {
    dashboard: {
        title: "Candidate Coordinator",
        subtitle: "Your next follow-up for every candidate, at a glance."
    },
    candidates: {
        title: "My Candidates",
        subtitle: "Master list of all candidates assigned to you, with their next follow-up."
    },
    "in-class": {
        title: "In-Class Follow-ups",
        subtitle: "Monthly engagement calls for candidates in the IN_CLASS phase."
    },
    sales: {
        title: "Sales Follow-ups",
        subtitle: "Follow-up calls for candidates in the SALES phase."
    },
    placed: {
        title: "Placed Follow-ups",
        subtitle: "Post-placement engagement calls."
    },
    "today-calls": {
        title: "Today's Calls",
        subtitle: "Calls you must make today."
    },
    "call-history": {
        title: "Call History",
        subtitle: "Your latest recorded candidate conversations."
    },
    escalations: {
        title: "Escalations",
        subtitle: "Missed follow-ups requiring immediate attention."
    }
};

const PHASE_BY_VIEW = {
    "in-class": "IN_CLASS",
    sales: "SALES",
    placed: "PLACED"
};

const PHASE_TABS = [
    { key: "due", label: "Due Now" },
    { key: "upcoming", label: "Upcoming" },
    { key: "completed", label: "Completed" }
];

const getPhaseLabel = (phase) => {
    switch (phase) {
        case "IN_CLASS":
            return "In Class";
        case "SALES":
            return "Sales";
        case "PLACED":
            return "Placed";
        case "ASSIGNED":
            return "Assigned";
        default:
            return phase || "Assigned";
    }
};

const formatPhoneNumber = (phone) => {
    if (!phone) return "—";
    const digits = String(phone).replace(/\D/g, "");
    const match = digits.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
        return `${match[1]}-${match[2]}-${match[3]}`;
    }
    return String(phone);
};

const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    // Backend LocalDateTime values represent UTC in this project.
    const utcValue = /Z$|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;
    const date = new Date(utcValue);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("en-IN", {
        timeZone: "UTC",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    }) + " UTC";
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.response?.data?.error ||
    "Something went wrong. Please try again.";

const getStatusClass = (status) =>
    String(status || "").toLowerCase().replaceAll("_", "-");

const EMPTY_DASHBOARD = {
    totalAssigned: 0,
    inClassCandidates: 0,
    salesCandidates: 0,
    placedCandidates: 0,
    candidates: []
};

const EMPTY_CALL_FORM = {
    callOutcome: "ANSWERED",
    remarks: "",
    callbackDate: ""
};

export default function CandidateCoordinatorDashboardPage({ view = "dashboard" }) {

    const config = VIEW_CONFIG[view] || VIEW_CONFIG.dashboard;
    const { showToast } = useToast();

    const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
    const [tasks, setTasks] = useState([]);
    const [callHistory, setCallHistory] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [selectedTask, setSelectedTask] = useState(null);
    const [callForm, setCallForm] = useState(EMPTY_CALL_FORM);

    // My Candidates filters
    const [search, setSearch] = useState("");
    const [stageFilter, setStageFilter] = useState("ALL");

    // Phase views tab
    const [phaseTab, setPhaseTab] = useState("due");

    useEffect(() => {
        setPhaseTab("due");
        setSearch("");
        setStageFilter("ALL");
    }, [view]);

    const loadPageData = useCallback(async () => {
        setLoading(true);

        try {
            const requests = [getCoordinatorDashboard(), getCoordinatorTasks()];

            if (view === "call-history") {
                requests.push(getCoordinatorCallHistory());
            }

            const responses = await Promise.all(requests);

            const dashboardResponse = responses[0].data || EMPTY_DASHBOARD;

console.log("Candidate Coordinator Dashboard Response:", dashboardResponse);
console.log("Total Assigned:", dashboardResponse.totalAssigned);
console.log("Candidates Array:", dashboardResponse.candidates);
console.log(
    "Candidates Array Length:",
    dashboardResponse.candidates?.length
);

setDashboard(dashboardResponse);

            setDashboard(responses[0].data || EMPTY_DASHBOARD);
            setTasks(responses[1].data || []);

            if (view === "call-history") {
                setCallHistory(responses[2].data || []);
            }
        } catch (err) {
            showToast(getErrorMessage(err), "error", "Unable to Load Candidate Coordinator Data");
        } finally {
            setLoading(false);
        }
    }, [view, showToast]);

    useEffect(() => {
        loadPageData();
    }, [loadPageData]);

    const candidates = dashboard.candidates || [];

    // personId -> next upcoming PENDING task
    const nextTaskMap = useMemo(() => buildNextTaskMap(tasks), [tasks]);

    /* ---------------- Dashboard: ONE upcoming task per candidate ---------------- */
    // Today's calls have their own section, so "Upcoming" starts from tomorrow.
    const dashboardTasks = useMemo(
        () => Array.from(buildNextTaskMap(tasks, false).values())
            .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
            .slice(0, 10),
        [tasks]
    );


    /* ---------------- My Candidates: master list ---------------- */
    const visibleCandidates = useMemo(() => {
        const q = search.trim().toLowerCase();

        return candidates.filter(c => {
            const matchesStage = stageFilter === "ALL" || c.currentStage === stageFilter;
            const matchesSearch =
                !q ||
                String(c.candidateName || "").toLowerCase().includes(q) ||
                String(c.candidateEmail || "").toLowerCase().includes(q) ||
                String(c.candidatePhone || "").toLowerCase().includes(q) ||
                String(c.personId || "").toLowerCase().includes(q);
            return matchesStage && matchesSearch;
        });
    }, [candidates, search, stageFilter]);

    /* ---------------- Phase views: task based ---------------- */
    const phaseTasks = useMemo(() => {
        const phase = PHASE_BY_VIEW[view];
        if (!phase) return [];

        const inPhase = tasks.filter(t => t.phase === phase);

        if (phaseTab === "due") {
            return inPhase
                .filter(t => ["today", "overdue"].includes(getDueState(t)))
                .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
        }
        if (phaseTab === "upcoming") {
            return inPhase
                .filter(t => getDueState(t) === "upcoming")
                .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
        }
        return inPhase
            .filter(t => t.taskStatus === "COMPLETED")
            .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
    }, [tasks, view, phaseTab]);

    /* ---------------- Today's calls / Escalations ---------------- */
    const todayTasks = useMemo(
        () => tasks.filter(t => t.taskStatus === "PENDING" && t.scheduledDate === TODAY()),
        [tasks]
    );

    const escalatedTasks = useMemo(
        () => tasks
            .filter(isEscalated)
            .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
        [tasks]
    );

    /* ---------------- Call modal ---------------- */
    const openCallModal = (task) => {
        if (!canLogCall(task)) return; // hard guard, not only a disabled button

        setSelectedTask(task);
        setCallForm(EMPTY_CALL_FORM);
    };

    const closeCallModal = () => {
        if (submitting) return;
        setSelectedTask(null);
        setCallForm(EMPTY_CALL_FORM);
    };

    const submitCall = async (event) => {
        event.preventDefault();

        if (!selectedTask) return;

        if (!canLogCall(selectedTask)) {
            showToast("This call can only be logged on its scheduled date.", "error", "Call Not Available");
            return;
        }

        if (callForm.callOutcome === "CALLBACK_REQUESTED") {
            if (!callForm.callbackDate) {
                showToast("Please select a callback date.", "error", "Callback Date Required");
                return;
            }
            if (callForm.callbackDate <= TODAY()) {
                showToast("Callback date must be a future date.", "error", "Invalid Callback Date");
                return;
            }
        }

        setSubmitting(true);

        try {
            await logCoordinatorCall(selectedTask.taskId, {
                callOutcome: callForm.callOutcome,
                remarks: callForm.remarks.trim() || null,
                callbackDate:
                    callForm.callOutcome === "CALLBACK_REQUESTED"
                        ? callForm.callbackDate
                        : null
            });

            setSelectedTask(null);
            showToast("Call activity saved successfully.", "success", "Call Saved");
            await loadPageData();
        } catch (err) {
            showToast(getErrorMessage(err), "error", "Unable to Save Call");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="cc-page">
                <div className="cc-loading">
                    <span className="cc-spinner" />
                    <p>Loading candidate coordinator workspace...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="cc-page">

            <header className="cc-page-header">
                <div className="cc-header-title-wrap">
                    <h1>{config.title}</h1>
                    <p>{config.subtitle}</p>
                </div>

                <button
                    type="button"
                    className="cc-refresh-btn"
                    onClick={loadPageData}
                    disabled={loading}
                >
                    <span className="cc-refresh-icon">↻</span> Refresh
                </button>
            </header>

            {/* ============================ DASHBOARD ============================ */}
            {view === "dashboard" && (
                <>
                    <div className="cc-kpi-grid">
                        <KpiCard label="Total Assigned" value={dashboard.totalAssigned}
                            detail="Active candidate ownership" className="cc-kpi-total" />
                        <KpiCard label="In-Class" value={dashboard.inClassCandidates}
                            detail="Monthly engagement" className="cc-kpi-class" />
                        <KpiCard label="Sales" value={dashboard.salesCandidates}
                            detail="Sales follow-up phase" className="cc-kpi-sales" />
                        <KpiCard label="Placed" value={dashboard.placedCandidates}
                            detail="Post-placement follow-up" className="cc-kpi-placed" />
                    </div>

                    <section className="cc-panel">
                        <div className="cc-section-header">
                            <div>
                                <h2>Today's Calls</h2>
                                <p>{todayTasks.length} call(s) to make today</p>
                            </div>
                        </div>

                        <TaskTable
                            tasks={todayTasks}
                            onLogCall={openCallModal}
                            emptyMessage="No calls scheduled for today."
                        />
                    </section>

                    <section className="cc-panel">
                        <div className="cc-section-header">
                            <div>
                                <h2>Upcoming Follow-ups</h2>
                                <p>Next scheduled call for each candidate (from tomorrow)</p>
                            </div>
                        </div>

                        <TaskTable
                            tasks={dashboardTasks}
                            onLogCall={openCallModal}
                            emptyMessage="No upcoming follow-ups."
                        />
                    </section>
                </>
            )}

            {/* ============================ MY CANDIDATES ============================ */}
            {view === "candidates" && (
                <section className="cc-panel">
                    <div className="cc-section-header">
                        <div>
                            <h2>All Assigned Candidates</h2>
                            <p>{visibleCandidates.length} of {candidates.length} candidate(s)</p>
                        </div>

                        <div className="cc-filters">
                            <input
                                type="search"
                                className="cc-filter-input"
                                placeholder="Search name, email or phone"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            <select
                                className="cc-filter-select"
                                value={stageFilter}
                                onChange={(e) => setStageFilter(e.target.value)}
                            >
                                <option value="ALL">All phases</option>
                                <option value="IN_CLASS">In-Class</option>
                                <option value="SALES">Sales</option>
                                <option value="PLACED">Placed</option>
                            </select>
                        </div>
                    </div>

                    <CandidateTable candidates={visibleCandidates} nextTaskMap={nextTaskMap} />
                </section>
            )}

            {/* ============================ PHASE VIEWS ============================ */}
            {PHASE_BY_VIEW[view] && (
                <section className="cc-panel">
                    <div className="cc-section-header">
                        <div>
                            <h2>{config.title}</h2>
                            <p>{phaseTasks.length} task(s)</p>
                        </div>

                        <div className="cc-tabs" role="tablist">
                            {PHASE_TABS.map(tab => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={phaseTab === tab.key}
                                    className={`cc-tab ${phaseTab === tab.key ? "active" : ""}`}
                                    onClick={() => setPhaseTab(tab.key)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <TaskTable
                        tasks={phaseTasks}
                        onLogCall={openCallModal}
                        showDueState
                        emptyMessage={
                            phaseTab === "due"
                                ? "Nothing due right now. You are all caught up."
                                : phaseTab === "upcoming"
                                    ? "No upcoming follow-ups in this phase."
                                    : "No completed follow-ups yet."
                        }
                    />
                </section>
            )}

            {/* ============================ TODAY / ESCALATIONS ============================ */}
            {view === "today-calls" && (
                <section className="cc-panel">
                    <div className="cc-section-header">
                        <div>
                            <h2>{config.title}</h2>
                            <p>{todayTasks.length} call(s) scheduled for today</p>
                        </div>
                    </div>
                    <TaskTable
                        tasks={todayTasks}
                        onLogCall={openCallModal}
                        emptyMessage="No calls are scheduled for today."
                    />
                </section>
            )}

            {view === "escalations" && (
                <section className="cc-panel">
                    <div className="cc-section-header">
                        <div>
                            <h2>{config.title}</h2>
                            <p>{escalatedTasks.length} escalated task(s)</p>
                        </div>
                    </div>
                    <TaskTable
                        tasks={escalatedTasks}
                        onLogCall={openCallModal}
                        showDueState
                        emptyMessage="No escalated tasks found."
                    />
                </section>
            )}

            {/* ============================ CALL HISTORY ============================ */}
            {view === "call-history" && (
                <section className="cc-panel">
                    <div className="cc-section-header">
                        <div>
                            <h2>Recent Call Activity</h2>
                            <p>Latest 100 recorded calls</p>
                        </div>
                    </div>
                    <CallHistoryTable logs={callHistory} />
                </section>
            )}

            {/* ============================ MODAL ============================ */}
            {selectedTask && (
                <div
                    className="cc-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeCallModal();
                    }}
                >
                    <div className="cc-modal" role="dialog" aria-modal="true" aria-labelledby="cc-call-title">
                        <div className="cc-modal-header">
                            <div>
                                <h2 id="cc-call-title">Record Call Activity</h2>
                                <p>
                                    {selectedTask.candidateName} {" · "} {selectedTask.phase}
                                    {" · "} {formatDate(selectedTask.scheduledDate)}
                                </p>
                            </div>

                            <button type="button" onClick={closeCallModal} disabled={submitting} aria-label="Close">
                                ×
                            </button>
                        </div>

                        <form onSubmit={submitCall}>
                            <div className="cc-form-group">
                                <label>Call Outcome *</label>
                                <select
                                    value={callForm.callOutcome}
                                    onChange={(event) =>
                                        setCallForm(prev => ({
                                            ...prev,
                                            callOutcome: event.target.value,
                                            callbackDate: ""
                                        }))
                                    }
                                    required
                                >
                                    <option value="ANSWERED">Answered</option>
                                    <option value="NO_ANSWER">No Answer</option>
                                    <option value="BUSY">Busy</option>
                                    <option value="CALLBACK_REQUESTED">Callback Requested</option>
                                    <option value="WRONG_NUMBER">Wrong Number</option>
                                    <option value="COMPLAINT">Complaint</option>
                                    <option value="OTHER">Other</option>
                                </select>
                            </div>

                            {callForm.callOutcome === "CALLBACK_REQUESTED" && (
                                <div className="cc-form-group">
                                    <label>Callback Date *</label>
                                    <input
                                        type="date"
                                        min={TOMORROW()}
                                        value={callForm.callbackDate}
                                        onChange={(event) =>
                                            setCallForm(prev => ({ ...prev, callbackDate: event.target.value }))
                                        }
                                        required
                                    />
                                </div>
                            )}

                            <div className="cc-form-group">
                                <label>Remarks</label>
                                <textarea
                                    rows="4"
                                    maxLength="5000"
                                    placeholder="Enter call summary, candidate response or next action..."
                                    value={callForm.remarks}
                                    onChange={(event) =>
                                        setCallForm(prev => ({ ...prev, remarks: event.target.value }))
                                    }
                                />
                                <small>{callForm.remarks.length}/5000 characters</small>
                            </div>

                            <div className="cc-modal-actions">
                                <button type="button" className="cc-btn-secondary"
                                    onClick={closeCallModal} disabled={submitting}>
                                    Cancel
                                </button>
                                <button type="submit" className="cc-btn-primary" disabled={submitting}>
                                    {submitting ? "Saving..." : "Save Call"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

function KpiCard({ label, value, detail, className }) {
    return (
        <div className={`cc-kpi-card ${className}`}>
            <div className="cc-kpi-top">
                <span className="cc-kpi-label">{label}</span>
            </div>
            <strong className="cc-kpi-value">{value ?? 0}</strong>
            <small className="cc-kpi-detail">{detail}</small>
        </div>
    );
}

function CandidateTable({ candidates, nextTaskMap }) {
    if (!candidates.length) {
        return <EmptyState message="No candidates found." />;
    }

    return (
        <div className="cc-table-wrap">
            <table className="cc-table">
                <thead>
                    <tr>
                        <th>Candidate</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Current Phase</th>
                        <th>Next Follow-up</th>
                        <th>Assigned On</th>
                    </tr>
                </thead>

                <tbody>
                    {candidates.map(candidate => {
                        const next = nextTaskMap.get(candidate.personId);
                        const formattedPhone = formatPhoneNumber(candidate.candidatePhone);
                        return (
                            <tr key={candidate.assignmentId}>
                                <td><strong>{candidate.candidateName || "—"}</strong></td>
                                <td>
                                    {candidate.candidateEmail ? (
                                        <a className="cc-contact-cell" href={`mailto:${candidate.candidateEmail}`}>
                                            {candidate.candidateEmail}
                                        </a>
                                    ) : "—"}
                                </td>
                                <td>
                                    {candidate.candidatePhone ? (
                                        <a className="cc-contact-cell" href={`tel:${candidate.candidatePhone}`}>
                                            {formattedPhone}
                                        </a>
                                    ) : "—"}
                                </td>
                                <td>
                                    <span className={`cc-phase-badge ${getStatusClass(candidate.currentStage)}`}>
                                        {candidate.currentStage}
                                    </span>
                                </td>
                                <td>{next ? formatDate(next.scheduledDate) : "Not scheduled"}</td>
                                <td>{formatDateTime(candidate.assignedAt)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function TaskTable({ tasks, onLogCall, emptyMessage, showDueState = false }) {
    if (!tasks.length) {
        return <EmptyState message={emptyMessage} />;
    }

    const dueLabel = { overdue: "Overdue", today: "Due today", upcoming: "Upcoming", closed: "" };

    return (
        <div className="cc-table-wrap">
            <table className="cc-table">
                <thead>
                    <tr>
                        <th>Candidate</th>
                        <th>Phase</th>
                        <th>Scheduled Date</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>
                    {tasks.map(task => {
                        const due = getDueState(task);
                        const allowed = canLogCall(task);
                        const formattedPhone = formatPhoneNumber(task.candidatePhone);

                        return (
                            <tr key={task.taskId}>
                                <td>
                                    <strong>{task.candidateName || "—"}</strong>
                                    {task.candidateEmail && (
                                        <a className="cc-sub-cell cc-contact-cell" href={`mailto:${task.candidateEmail}`}>
                                            {task.candidateEmail}
                                        </a>
                                    )}
                                    {task.candidatePhone && (
                                        <a className="cc-sub-cell cc-contact-cell" href={`tel:${task.candidatePhone}`}>
                                            {formattedPhone}
                                        </a>
                                    )}
                                </td>

                                <td>
                                    <span className={`cc-phase-badge ${getStatusClass(task.phase)}`}>
                                        {task.phase}
                                    </span>
                                </td>

                                <td>
                                    {formatDate(task.scheduledDate)}
                                    {showDueState && dueLabel[due] && (
                                        <small className={`cc-sub-cell cc-due-${due}`}>{dueLabel[due]}</small>
                                    )}
                                </td>

                                <td>
                                    <span className={`cc-status-badge ${getStatusClass(task.taskStatus)}`}>
                                        {task.taskStatus}
                                    </span>
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        className="cc-log-btn"
                                        onClick={() => onLogCall(task)}
                                        disabled={!allowed}
                                        title={getLogCallHint(task)}
                                    >
                                        Log Call
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function CallHistoryTable({ logs }) {
    if (!logs.length) {
        return <EmptyState message="No call activity recorded yet." />;
    }

    return (
        <div className="cc-table-wrap">
            <table className="cc-table">
                <thead>
                    <tr>
                        <th>Candidate</th>
                        <th>Phase</th>
                        <th>Outcome</th>
                        <th>Callback Date</th>
                        <th>Remarks</th>
                        <th>Called At</th>
                    </tr>
                </thead>

                <tbody>
                    {logs.map(log => {
                        const formattedPhone = formatPhoneNumber(log.candidatePhone);
                        return (
                            <tr key={log.callLogId}>
                                <td>
                                    <strong>{log.candidateName || "—"}</strong>
                                    {log.candidateEmail && (
                                        <a className="cc-sub-cell cc-contact-cell" href={`mailto:${log.candidateEmail}`}>
                                            {log.candidateEmail}
                                        </a>
                                    )}
                                    {log.candidatePhone && (
                                        <a className="cc-sub-cell cc-contact-cell" href={`tel:${log.candidatePhone}`}>
                                            {formattedPhone}
                                        </a>
                                    )}
                                </td>
                                <td>{log.phase}</td>
                                <td>
                                    <span className={`cc-status-badge ${getStatusClass(log.callOutcome)}`}>
                                        {log.callOutcome}
                                    </span>
                                </td>
                                <td>{formatDate(log.callbackDate)}</td>
                                <td className="cc-remarks-cell">{log.remarks || "—"}</td>
                                <td>{formatDateTime(log.calledAt)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function EmptyState({ message }) {
    return (
        <div className="cc-empty-state">
            <div className="cc-empty-icon">—</div>
            <strong>{message}</strong>
        </div>
    );
}


