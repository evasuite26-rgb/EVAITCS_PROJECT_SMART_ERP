import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
// Added by Shweta - 2026-10-28
import {
    STANDARD_OUTCOMES
} from "../components/SalesInterviewResultModal";
import PageTitle from "../../shared/components/PageTitle";
import { useToast } from "../../shared/components/ToastContext";
import {
    getUnreadNotifications
} from "../../lead/services/notificationService";
import NotificationSummary
    from "../../lead/components/NotificationSummary";
import SalesAssignmentPage from "./SalesAssignmentPage";
import {
    getSalesDashboard,
    getSalesEmployeeDashboard,
    getTeamLeadActiveSchedulerHolds,
    releaseSchedulerHold,
    updateSalesStudentContact,
    getPendingCoordinatorAssignments,
    assignInterviewCoordinator,
    getPendingUnscheduledCompletions,
    completeUnscheduledInterview,
    getTeamLeadInterviewCoordinators
} from "../services/salesService";

import SalesHoldList, {
    ReasonDialog,
    groupHolds,
    slotDate,
    slotTime
} from "../components/SalesHoldList";

import "../styles/interviewScheduler.css";
import "../styles/schedulerPage.css";

import SalesCandidateInterviewHistoryModal
    from "../components/SalesCandidateInterviewHistoryModal";

import "../styles/sales.css";


import SalesInterviewResultModal from "../components/SalesInterviewResultModal";


/* Added by Shweta - Sales employee placement interview count table */
const PIPELINE_COLUMN_WIDTHS = [
    "17%", // Candidate
    "12%", // Recruiter Call
    "10%", // Assessment
    "8%", // Technical
    "10%", // Managerial
    "8%",  // HR
    "8%",  // Final
    "14%"  // Action
];

// Added by Shweta - 2026-10-31
const getUtcTimestamp = (value) => {
    if (!value) return 0;

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const date = new Date(
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized)
            ? normalized
            : `${normalized}Z`
    );

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};

const pipelineTableStyle = {
    minWidth: "100%"
};

const pipelineCenterStyle = {
    textAlign: "center"
};

const pipelineCountStyle = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "30px",
    minHeight: "28px",
    padding: "0 8px",
    borderRadius: "8px",
    background: "#f1f5f9",
    color: "#1e293b",
    fontWeight: 650,
    fontVariantNumeric: "tabular-nums"
};


/* Added by Shweta - Show active slot holds on Team Lead dashboard */
function TeamLeadSlotHoldsDashboardSection() {
    const { showToast } = useToast();

    const [holds, setHolds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [target, setTarget] = useState(null);
    const [busy, setBusy] = useState(false);

    const loadHolds = useCallback(async (showLoading = false) => {
        if (showLoading) setLoading(true);

        try {
            const response = await getTeamLeadActiveSchedulerHolds();
            setHolds(Array.isArray(response?.data) ? response.data : []);
            setError("");
        } catch (e) {
            setError(
                e?.response?.data?.message ||
                "Unable to load active slot holds."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadHolds(true);

        const timerId = window.setInterval(() => {
            loadHolds(false);
        }, 30000);

        return () => window.clearInterval(timerId);
    }, [loadHolds]);

    const groups = useMemo(() => groupHolds(holds), [holds]);

    const requests = useMemo(
        () =>
            groups.filter(group =>
                group.slots.some(slot => {
                    const reason = slot.releaseRequestReason?.trim();

                    return (
                        reason &&
                        reason !==
                            "Alternate slot awaiting recruiter confirmation"
                    );
                })
            ).length,
        [groups]
    );

    const submitRelease = async reason => {
        if (!target || !reason?.trim()) return;

        try {
            setBusy(true);

            await releaseSchedulerHold(target.holdId, reason.trim());

            showToast("Slot hold released successfully.", "success");
            setTarget(null);

            await loadHolds(false);
        } catch (e) {
            showToast(
                e?.response?.data?.message ||
                    "Unable to release this hold.",
                "error"
            );
        } finally {
            setBusy(false);
        }
    };

// load confirms that no active holds exist.
if (loading) {
    return null;
}

if (!error && groups.length === 0) {
    return null;
}
       
return (
    <>
        <section className="sales-card sales-slot-holds-card">
            <div className="sales-card-header">
                <div>
                    <h2>
                        Slot Hold
                        <span className="hl-count">{groups.length}</span>
                    </h2>

                </div>

                {error && (
                    <button
                        type="button"
                        className="sales-secondary-btn"
                        onClick={() => loadHolds(true)}
                    >
                        Retry
                    </button>
                )}
            </div>

            {error && (
                <div className="ssx-alert" role="alert">
                    {error}
                </div>
            )}

            <SalesHoldList
                groups={groups}
                mode="lead"
                onRelease={setTarget}
            />
        </section>

        {target && (
            <ReasonDialog
                title="Release this slot hold"
                subtitle={`${target.studentName || "Candidate"} · ${
                    target.clientName || "Client"
                } · ${slotDate(target.slotStart)}, ${
                    slotTime(target.slotStart)
                } – ${slotTime(target.slotEnd)}`}
                label="Reason for releasing"
                placeholder="e.g. Recruiter confirmed another slot"
                confirmText="Release hold"
                danger
                busy={busy}
                onCancel={() => setTarget(null)}
                onSubmit={submitRelease}
            />
        )}
    </>
);
}
// Team Lead Interview Coordinator assignment dashboard
function TeamLeadInterviewCoordinatorAssignmentSection() {
    const { showToast } = useToast();

    const [interviews, setInterviews] = useState([]);
    const [coordinators, setCoordinators] = useState([]);
    const [selected, setSelected] = useState({});
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);
    const [error, setError] = useState("");

    const loadAssignments = useCallback(async () => {
        try {
            const [interviewResponse, coordinatorResponse] =
                await Promise.all([
                    getPendingCoordinatorAssignments(),
                    getTeamLeadInterviewCoordinators()
                ]);

            setInterviews(
                Array.isArray(interviewResponse?.data)
                    ? interviewResponse.data
                    : []
            );

            setCoordinators(
                Array.isArray(coordinatorResponse?.data)
                    ? coordinatorResponse.data
                    : []
            );

            setError("");
        } catch (e) {
            setError(
                e?.response?.data?.message ||
                "Unable to load pending coordinator assignments."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAssignments();

        const timer = window.setInterval(
            loadAssignments,
            30000
        );

        return () => window.clearInterval(timer);
    }, [loadAssignments]);

    const assign = async (interviewId) => {
        const coordinatorPersonId = selected[interviewId];

        if (!coordinatorPersonId) {
            showToast?.("Please select an Interview Coordinator.", "error");
            return;
        }

        try {
            setSavingId(interviewId);

            await assignInterviewCoordinator(
                interviewId,
                coordinatorPersonId
            );

            // Remove the interview immediately after successful assignment.
            setInterviews(current =>
                current.filter(
                    interview =>
                        interview.interviewId !== interviewId
                )
            );

            setSelected(current => {
                const next = { ...current };
                delete next[interviewId];
                return next;
            });

            showToast?.(
                "Interview Coordinator assigned successfully.",
                "success"
            );

            // Refresh from backend to keep the dashboard authoritative.
            await loadAssignments();
        } catch (e) {
            showToast?.(
                e?.response?.data?.message ||
                "Unable to assign Interview Coordinator.",
                "error"
            );

            await loadAssignments();
        } finally {
            setSavingId(null);
        }
    };

    // Added by Shweta - 2026-10-31
// Display backend UTC LocalDateTime values in UTC.
const formatDateTime = (value) => {
    if (!value) return "—";

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const hasTimezone =
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized);

    const date = new Date(
        hasTimezone ? normalized : `${normalized}Z`
    );

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    }).format(date) + " UTC";
};

    if (loading) {
        return (
            <section className="sales-card">
                <p>Loading pending coordinator assignments…</p>
            </section>
        );
    }

    // Hide the entire section when there is nothing to assign.
    if (!error && interviews.length === 0) {
        return null;
    }

    return (
        <section className="sales-card"  style={{marginBottom:"20px"}}>
            <div className="sales-card-header" >
                <div>
                    <h2>Interview Coordinator assignment </h2>
                  
                </div>

                
            </div>

            {error && (
                <div className="ssx-alert" role="alert">
                    {error}
                    <button
                        type="button"
                        className="sales-secondary-btn"
                        onClick={loadAssignments}
                    >
                        Retry
                    </button>
                </div>
            )}

            {!error && interviews.length > 0 && (
                <div className="sales-table-wrapper sales-coordinator-wrapper">
                    <table className="sales-table sales-coordinator-table">
                        <colgroup>
                            <col style={{ width: "12%" }} />
                            <col style={{ width: "8%" }} />
                            <col style={{ width: "15%" }} />
                            <col style={{ width: "15%" }} />
                            <col style={{ width: "13%" }} />
                            <col style={{ width: "18%" }} />
                            <col style={{ width: "10%" }} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>Candidate</th>
                                <th>Client</th>
                                <th>Interview Round</th>
                                <th> Date &amp; Time</th>
                                <th>Sales Employee</th>
                                <th>Coordinator</th>
                                <th className="text-right">Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {interviews.map(interview => (
                                <tr key={interview.interviewId}>
                                    <td>
                                        <strong>
                                            {interview.studentName || "—"}
                                        </strong>
                                    </td>

                                    <td>
                                        {interview.clientName || "—"}
                                    </td>

                                    <td>
                                        {String(
                                            interview.roundType || "—"
                                        ).replaceAll("_", " ")}
                                    </td>

                                    <td>
                                        {formatDateTime(
                                            interview.scheduledStart
                                        )}
                                    </td>

                                    <td>
                                        {interview.salesPersonName || "—"}
                                    </td>

                                    <td>
                                        <select
                                            className="sales-coordinator-select"
                                            aria-label={
                                                `Interview Coordinator for ${
                                                    interview.studentName ||
                                                    "candidate"
                                                }`
                                            }
                                            value={
                                                selected[
                                                    interview.interviewId
                                                ] || ""
                                            }
                                            disabled={
                                                savingId ===
                                                interview.interviewId
                                            }
                                            onChange={event =>
                                                setSelected(current => ({
                                                    ...current,
                                                    [interview.interviewId]:
                                                        event.target.value
                                                }))
                                            }
                                        >
                                            <option value="">
                                                Select Interview Coordinator
                                            </option>

                                            {coordinators.map(coordinator => (
                                                <option
                                                    key={coordinator.personId}
                                                    value={coordinator.personId}
                                                >
                                                    {coordinator.fullName}
                                                </option>
                                            ))}
                                        </select>
                                    </td>

                                    <td className="text-right">
                                        <button
                                            type="button"
                                            className="sales-primary-btn sales-coordinator-btn"
                                            disabled={
                                                !selected[
                                                    interview.interviewId
                                                ] ||
                                                savingId ===
                                                interview.interviewId
                                            }
                                            onClick={() =>
                                                assign(
                                                    interview.interviewId
                                                )
                                            }
                                        >
                                            {savingId ===
                                            interview.interviewId
                                                ? "Assigning…"
                                                : "Assign"}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}



// Added by Shweta - 2026-10-27
function PendingInterviewCompletionSection() {
    const { showToast } = useToast();

    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);
    const [completionValues, setCompletionValues] = useState({});
    const [error, setError] = useState("");

    const loadPending = useCallback(async () => {
        try {
            const response =
                await getPendingUnscheduledCompletions();

            setInterviews(
                Array.isArray(response?.data)
                    ? response.data
                    : []
            );

            setError("");
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                "Unable to load pending interview completions."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPending();

        const timer = window.setInterval(loadPending, 30000);

        return () => window.clearInterval(timer);
    }, [loadPending]);

    const updateValue = (id, field, value) => {
        setCompletionValues((previous) => ({
            ...previous,
            [id]: {
                ...previous[id],
                [field]: value
            }
        }));
    };

    const completeInterview = async (interview) => {
        const id = interview.interviewId;
        const values = completionValues[id] || {};

      if (!values.date || !values.time || !values.outcome) {
    showToast(
        "Completion date, time and interview outcome are required.",
        "error"
    );
    return;
}

    // Added by Shweta - 2026-10-31
// Keep API payload as UTC LocalDateTime (without Z).
const completedAt = `${values.date}T${values.time}:00`;

// Append Z only for JavaScript validation.
const completedDate = new Date(`${completedAt}Z`);

if (
    Number.isNaN(completedDate.getTime()) ||
    completedDate.getTime() > Date.now()
) {
    showToast(
        "Future completion date and time are not allowed.",
        "error"
    );
    return;
}
        const firstConfirmation = window.confirm(
            `Mark ${interview.studentName || "candidate"}'s ` +
            `${String(interview.roundType).replaceAll("_", " ")} ` +
            `as completed on ${values.date} at ${values.time}?`
        );

        if (!firstConfirmation) return;

        const finalConfirmation = window.confirm(
            "Final confirmation: Save this completion date and time? " +
            "This action cannot be undone."
        );

        if (!finalConfirmation) return;

        setSavingId(id);

        try {
           await completeUnscheduledInterview(
    id,
    completedAt,
    {
        outcome: values.outcome,
        feedback: (values.feedback || "").trim()
    }
);

            setInterviews((previous) =>
                previous.filter(
                    (item) => item.interviewId !== id
                )
            );

           showToast(
    "Interview completion and feedback saved successfully.",
    "success"
);

            await loadPending();
        } catch (err) {
            showToast(
                err?.response?.data?.message ||
                "Unable to complete interview.",
                "error"
            );
        } finally {
            setSavingId(null);
        }
    };

    if (loading || (!error && interviews.length === 0)) {
        return null;
    }

    return (
        <section
            className="sales-card"
            style={{ marginBottom: "20px" , marginTop:"20px"}}
        >
            <div className="sales-card-header">
                <div>
                    <h2>Pending Interview Completion</h2>
                    <p className="sales-candidates-subtitle">
                        Record actual completion date and time for
                        Recruiter Calls and Assessments.
                    </p>
                </div>
            </div>

            {error && (
                <p role="alert" style={{ color: "#b91c1c" }}>
                    {error}
                </p>
            )}

            {interviews.length > 0 && (
               <div className="sales-table-wrapper sales-completion-wrapper">
    <table className="sales-table sales-completion-table">
                        <thead>
                            <tr>
                                <th>Candidate</th>
                                <th>Client</th>
                                <th>Interview Round</th>
                                <th>Completion Date</th>
                                <th >Completion Time</th>
                                <th>Feedback</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {interviews.map((interview) => {
                                const id = interview.interviewId;
                                const values =
                                    completionValues[id] || {};

                                return (
                                    <tr key={id}>
                                        <td>
                                            <strong>
                                                {interview.studentName || "—"}
                                            </strong>
                                        </td>

                                        <td>
                                            {interview.clientName || "—"}
                                        </td>

                                        <td>
                                            {String(interview.roundType || "")
                                                .replaceAll("_", " ")}
                                        </td>

                                     <td style={{ padding: "4px" }}>
    <input
        type="date"
        value={values.date || ""}
      max={new Date().toISOString().slice(0, 10)}
        onChange={(event) =>
            updateValue(
                id,
                "date",
                event.target.value
            )
        }
        style={{
             height: "30px",
    minWidth: "140px",
    padding: "0 8px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#fff",
    color: "#0f172a",
    fontSize: "13px"
        }}
    />
</td>

<td style={{ padding: "8px" }}>
    <input
        type="time"
        value={values.time || ""}
        onChange={(event) =>
            updateValue(
                id,
                "time",
                event.target.value
            )
        }
        style={{
             height: "30px",
    minWidth: "140px",
    padding: "0 8px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#fff",
    color: "#0f172a",
    fontSize: "13px"
        }}
    />
</td>

{/* Added by Shweta - 2026-10-28 */}
<td>
   <select
    className="sales-completion-select"
    value={values.outcome || ""}
        onChange={(e) =>
            updateValue(id, "outcome", e.target.value)
        }
        disabled={savingId === id}
        required
    >
        <option value="">Select Result</option>

        {STANDARD_OUTCOMES.map((option) => (
            <option
                key={option.value}
                value={option.value}
            >
                {option.label}
            </option>
        ))}
    </select>
</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="sales-primary-btn"
                                                disabled={savingId !== null}
                                                onClick={() =>
                                                    completeInterview(interview)
                                                }
                                            >
                                                {savingId === id
                                                    ? "Saving..."
                                                    : "Completed"}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}


function SalesDashboardPage() {
    const navigate = useNavigate();
    const { showToast } = useToast();

    const role = localStorage.getItem("role") || "";
    const isSalesEmployee = role === "TEAMSALES";

    const [notifications, setNotifications] = useState([]);
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [historyRequest, setHistoryRequest] = useState(null);

    // Added by Shweta - Minimal candidate quick actions
    const [activeCandidateActions, setActiveCandidateActions] = useState(null);

    // Added by Shweta - Sales candidate quick actions popup position
    const [candidateMenuPosition, setCandidateMenuPosition] = useState({
        top: 0,
        left: 0
    });

    // Added by Shweta - Dashboard contact edit modal states
    const [contactEditStudent, setContactEditStudent] = useState(null);
    const [contactForm, setContactForm] = useState({
        salesEmail: "",
        salesPhone: ""
    });
    const [contactSaving, setContactSaving] = useState(false);

 // Added by Shweta - 2026-10-26
// Pass current assignment ID to the interview history modal.

const openInterviewHistory = (student, roundType) => {
    setHistoryRequest({
        studentPersonId: student.studentPersonId,
        studentName: student.studentName,
        salesStudentAssignmentId:
            student.salesStudentAssignmentId,
        roundType
    });
};


    // Added by Shweta - Sales dashboard notifications; only Team Lead uses this panel.
    const fetchNotifications = async () => {
        try {
            const response = await getUnreadNotifications();
            const notificationData = Array.isArray(response)
                ? response
                : response?.data ||
                  response?.content ||
                  response?.notifications ||
                  [];

            setNotifications(notificationData.slice(0, 3));
        } catch (error) {
            console.error("Sales dashboard notifications loading failed:", error);
            setNotifications([]);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadDashboard = async () => {
            try {
                setLoading(true);
                const response = isSalesEmployee
                    ? await getSalesEmployeeDashboard()
                    : await getSalesDashboard();

                if (!cancelled) {
                    setDashboard(response?.data || null);
                }
            } catch (error) {
                console.error("Sales dashboard loading failed:", error);
                if (!cancelled) {
                    showToast(
                        error?.response?.data?.message ||
                            "Unable to load Sales dashboard.",
                        "error"
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadDashboard();
        if (!isSalesEmployee) {
            fetchNotifications();
        } else {
            setNotifications([]);
        }

        return () => {
            cancelled = true;
        };
        // fetchNotifications is intentionally scoped to this component's current role.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSalesEmployee, showToast]);


const handleScheduleInterview = (studentPersonId) => {
    navigate(
        `/sales/employee/interview-scheduler?studentPersonId=${studentPersonId}`
    );
};

    // Added by Shweta - Open contact editor without leaving dashboard
    const openContactEditModal = (student) => {
        setActiveCandidateActions(null);
        setContactForm({
            salesEmail: student.salesEmail || "",
            salesPhone: student.salesPhone || ""
        });
        setContactEditStudent(student);
    };

    // Added by Shweta - Save candidate contact from dashboard modal
    const handleSaveCandidateContact = async (event) => {
        event.preventDefault();

        if (!contactEditStudent || contactSaving) {
            return;
        }

        const email = contactForm.salesEmail.trim();
        const phone = contactForm.salesPhone.trim();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showToast("Please enter a valid email address.", "error");
            return;
        }

        if (!/^\d{3}-\d{3}-\d{4}$/.test(phone)) {
            showToast(
                "Phone must be in 333-333-3333 format.",
                "error"
            );
            return;
        }

        try {
            setContactSaving(true);

            await updateSalesStudentContact(
                contactEditStudent.studentPersonId,
                {
                    salesEmail: email,
                    salesPhone: phone
                }
            );

            // Update visible dashboard data without a full page reload.
            setDashboard((current) => {
                if (!current) return current;

                return {
                    ...current,
                    myStudents: (current.myStudents || []).map((student) =>
                        student.studentPersonId ===
                        contactEditStudent.studentPersonId
                            ? {
                                  ...student,
                                  salesEmail: email,
                                  salesPhone: phone
                              }
                            : student
                    )
                };
            });

            setContactEditStudent(null);

            showToast(
                "Candidate email and phone updated successfully.",
                "success"
            );
        } catch (error) {
            console.error("Candidate contact update failed:", error);

            showToast(
                error?.response?.data?.message ||
                    "Unable to update candidate contact information.",
                "error"
            );
        } finally {
            setContactSaving(false);
        }
    };


    if (loading) {
        return (
            <div className="sales-page">
                <PageTitle
                    title={isSalesEmployee ? "Assigned Candidates" : "Sales Team Allocation" }
                />
                <div className="sales-loading">Loading...</div>
            </div>
        );
    }

    /* =====================================================
     * SALES EMPLOYEE
     * ===================================================== */
    if (isSalesEmployee) {
        const students = [...(dashboard?.myStudents || [])]
        .filter((student) => student.profileCompleted !== false) 
        .sort((a, b) => {
          const dateA = a.assignedAt
    ? getUtcTimestamp(a.assignedAt)
    : Number.MAX_SAFE_INTEGER;

const dateB = b.assignedAt
    ? getUtcTimestamp(b.assignedAt)
    : Number.MAX_SAFE_INTEGER;
            return dateA - dateB ||
                String(a.studentName || "").localeCompare(String(b.studentName || ""));
        });

        return (
            <div className="sales-page sales-employee-dashboard">
                <section className="sales-card sales-candidates-card">
                    <div className="sales-card-header">
                        <div>
                            <h2>Assigned Candidates</h2>
                            <p className="sales-candidates-subtitle">
                                Manage your assigned candidates and track their placement activities.
                            </p>
                        </div>
                    </div>

                    <div className="sales-table-wrapper">
                        <table
                            className="sales-table sales-table--pipeline"
                            style={pipelineTableStyle}
                        >
                            <colgroup>
                                {PIPELINE_COLUMN_WIDTHS.map((width, index) => (
                                    <col key={index} style={{ width }} />
                                ))}
                            </colgroup>
                            <thead>
                                <tr>
                                    <th>Candidate</th>
                                    <th style={pipelineCenterStyle}>Recruiter Call</th>
                                    <th style={pipelineCenterStyle}>Assessment</th>
                                    <th style={pipelineCenterStyle}>Technical</th>
                                    <th style={pipelineCenterStyle}>Managerial</th>
                                    <th style={pipelineCenterStyle}>HR</th>
                                    <th style={pipelineCenterStyle}>Final</th>
                                    <th className="text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.length ? (
                                    students.map((student) => (
                                        <tr key={student.studentPersonId}>
                                           
                                            <td>
                                                <div className="sales-candidate-quick">
                                                    <button
                                                        type="button"
                                                        className="sales-candidate-name-link"
                                                        onClick={(event) => {
                                                            const isOpen =
                                                                activeCandidateActions === student.studentPersonId;

                                                            if (isOpen) {
                                                                setActiveCandidateActions(null);
                                                                return;
                                                            }

                                                            const rect = event.currentTarget.getBoundingClientRect();

                                                            setCandidateMenuPosition({
                                                                top: rect.bottom + 6,
                                                                left: Math.max(
                                                                    12,
                                                                    Math.min(rect.left, window.innerWidth - 244)
                                                                )
                                                            });

                                                            setActiveCandidateActions(student.studentPersonId);
                                                        }}
                                                        aria-expanded={
                                                            activeCandidateActions === student.studentPersonId
                                                        }
                                                        aria-label={`Quick actions for ${student.studentName || "candidate"}`}
                                                    >
                                                        {student.studentName || "Unnamed candidate"}
                                                    </button>

                                                    <div className="sales-candidate-contact">
                                                        <span>
                                                            {student.salesEmail || "Email not added"}
                                                        </span>
                                                        <span>
                                                            {student.salesPhone || "Phone not added"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td style={pipelineCenterStyle}>
                                                <button
                                                    type="button"
                                                    className="sales-history-count"
                                                    onClick={() => openInterviewHistory(student, "RECRUITER_CALL")}
                                                    aria-label={`View ${student.recruiterCallCount ?? 0} recruiter call interviews for ${student.studentName}`}
                                                >
                                                    {student.recruiterCallCount ?? 0}
                                                </button>
                                            </td>
                                            <td style={pipelineCenterStyle}>
                                                <button
                                                    type="button"
                                                    className="sales-history-count"
                                                    onClick={() => openInterviewHistory(student, "ASSESSMENT")}
                                                    aria-label={`View ${student.assessmentCount ?? 0} assessment interviews for ${student.studentName}`}
                                                >
                                                    {student.assessmentCount ?? 0}
                                                </button>
                                            </td>
                                            <td style={pipelineCenterStyle}>
                                                <button
                                                    type="button"
                                                    className="sales-history-count"
                                                    onClick={() => openInterviewHistory(student, "TECHNICAL")}
                                                    aria-label={`View ${student.technicalCount ?? 0} technical interviews for ${student.studentName}`}
                                                >
                                                    {student.technicalCount ?? 0}
                                                </button>
                                            </td>
                                            <td style={pipelineCenterStyle}>
                                                <button
                                                    type="button"
                                                    className="sales-history-count"
                                                    onClick={() => openInterviewHistory(student, "MANAGERIAL")}
                                                    aria-label={`View ${student.managerialCount ?? 0} managerial interviews for ${student.studentName}`}
                                                >
                                                    {student.managerialCount ?? 0}
                                                </button>
                                            </td>
                                            <td style={pipelineCenterStyle}>
                                                <button
                                                    type="button"
                                                    className="sales-history-count"
                                                    onClick={() => openInterviewHistory(student, "HR")}
                                                    aria-label={`View ${student.hrCount ?? 0} hr interviews for ${student.studentName}`}
                                                >
                                                    {student.hrCount ?? 0}
                                                </button>
                                            </td>
                                            <td style={pipelineCenterStyle}>
                                                <button
                                                    type="button"
                                                    className="sales-history-count"
                                                    onClick={() => openInterviewHistory(student, "FINAL")}
                                                    aria-label={`View ${student.finalCount ?? 0} final interviews for ${student.studentName}`}
                                                >
                                                    {student.finalCount ?? 0}
                                                </button>
                                            </td>
                                           
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="sales-secondary-btn"
                                                    onClick={() =>
                                                        handleScheduleInterview(student.studentPersonId)
                                                    }
                                                >
                                                    Schedule Interview
                                                </button>
                                            </td>

                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="8" className="sales-empty">
                                            No candidates are currently assigned to you.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div >

                    
                </section >
                <PendingInterviewCompletionSection />

               <SalesInterviewResultModal students={students} />

               {/* Added by Shweta - Floating candidate quick actions */}
               {activeCandidateActions !== null &&
                   createPortal(
                       <>
                           <button
                               type="button"
                               className="sales-quick-actions-backdrop"
                               aria-label="Close candidate actions"
                               onClick={() => setActiveCandidateActions(null)}
                           />

                           <div
                               className="sales-quick-actions-menu sales-quick-actions-menu--floating"
                               style={{
                                   top: candidateMenuPosition.top,
                                   left: candidateMenuPosition.left
                               }}
                               role="menu"
                           >
                               <div className="sales-quick-actions-heading">
                                   Quick actions
                               </div>

                               <button
                                   type="button"
                                   role="menuitem"
                                   onClick={() => {
                                       const studentId = activeCandidateActions;
                                       setActiveCandidateActions(null);

                                       navigate(
                                           `/sales/employee/students/${studentId}?mode=view`
                                       );
                                   }}
                               >
                                   <span>View detail</span>
                               </button>

                               <button
                                   type="button"
                                   role="menuitem"
                                   onClick={() => {
                                       const student = students.find(
                                           (item) =>
                                               item.studentPersonId ===
                                               activeCandidateActions
                                       );

                                       if (student) {
                                           openContactEditModal(student);
                                       } else {
                                           setActiveCandidateActions(null);
                                       }
                                   }}
                               >
                                   <span>Update email or phone</span>
                               </button>
                           </div>
                       </>,
                       document.body
                   )}

               {/* Added by Shweta - Contact edit modal on Sales dashboard */}
               {contactEditStudent &&
                   createPortal(
                       <div
                           className="sales-contact-modal-overlay"
                           onMouseDown={(event) => {
                               if (
                                   event.target === event.currentTarget &&
                                   !contactSaving
                               ) {
                                   setContactEditStudent(null);
                               }
                           }}
                       >
                           <section
                               className="sales-contact-modal"
                               role="dialog"
                               aria-modal="true"
                               aria-labelledby="sales-contact-modal-title"
                           >
                               <div className="sales-contact-modal-header">
                                  

                                   <div className="sales-contact-modal-title-wrap">
                                       <h2 id="sales-contact-modal-title">
                                           Update contact details
                                       </h2>
                                       <p>
                                           Edit the email address and phone number for{" "}
                                           <strong>
                                               {contactEditStudent.studentName ||
                                                   "this candidate"}
                                           </strong>.
                                       </p>
                                   </div>

                                   <button
                                       type="button"
                                       className="sales-contact-modal-close"
                                       aria-label="Close dialog"
                                       disabled={contactSaving}
                                       onClick={() => setContactEditStudent(null)}
                                   >
                                       ×
                                   </button>
                               </div>

                               <form
                                   className="sales-contact-modal-form"
                                   onSubmit={handleSaveCandidateContact}
                               >
                                   <label className="sales-contact-modal-field">
                                       <span>Email address</span>
                                       <input
                                           type="email"
                                           autoComplete="email"
                                           placeholder="candidate@example.com"
                                           value={contactForm.salesEmail}
                                           onChange={(event) =>
                                               setContactForm((current) => ({
                                                   ...current,
                                                   salesEmail: event.target.value
                                               }))
                                           }
                                           required
                                           maxLength={254}
                                           disabled={contactSaving}
                                       />
                                   </label>

                                   <label className="sales-contact-modal-field">
                                       <span>Phone number</span>
                                       <input
                                           type="tel"
                                           autoComplete="tel"
                                           placeholder="333-333-3333"
                                           value={contactForm.salesPhone}
                                           onChange={(event) =>
                                               setContactForm((current) => ({
                                                   ...current,
                                                   salesPhone: event.target.value
                                               }))
                                           }
                                           pattern="[0-9]{3}-[0-9]{3}-[0-9]{4}"
                                           title="Use the format 333-333-3333"
                                           required
                                           maxLength={12}
                                           disabled={contactSaving}
                                       />
                                       
                                   </label>

                                   <div className="sales-contact-modal-footer">
                                       <button
                                           type="button"
                                           className="sales-contact-cancel-btn"
                                           disabled={contactSaving}
                                           onClick={() => setContactEditStudent(null)}
                                       >
                                           Cancel
                                       </button>

                                       <button
                                           type="submit"
                                           className="sales-contact-save-btn"
                                           disabled={contactSaving}
                                       >
                                           {contactSaving ? (
                                               "Saving..."
                                           ) : (
                                               "Save changes"
                                           )}
                                       </button>
                                   </div>
                               </form>
                           </section>
                       </div>,
                       document.body
                   )}

                {historyRequest && (
                    <SalesCandidateInterviewHistoryModal
                        student={historyRequest}
                        roundType={historyRequest.roundType}
                        onClose={() => setHistoryRequest(null)}
                    />
                )}
            </div>
        );
    }

    /* =====================================================
     * SALES TEAM LEAD - existing functionality preserved
     * ===================================================== */
    return (
        <div className="sales-page">
       
            {/* Added by Shweta - Active slot holds on Team Lead dashboard */}
            <TeamLeadSlotHoldsDashboardSection />

            <PageTitle title="Sales Team Allocation" />
            <div className="sales-page-header">
                <div>
                    <p className="sales-page-description">
                        Monitor completed students and allocate them across the Sales team.
                    </p>
                </div>
                <button
                    type="button"
                    className="sales-primary-btn"
                    onClick={() => navigate("/sales/team-lead/assign-students")}
                >
                    Assign Candidates
                </button>
            </div>

            <div className="sales-stat-grid">
                <div className="sales-stat-card sales-stat-card--blue">
                    <span className="sales-stat-label">Eligible Candidates</span>
                    <strong className="sales-stat-value">{dashboard?.eligibleStudentCount || 0}</strong>
                </div>
                <div className="sales-stat-card sales-stat-card--amber">
                    <span className="sales-stat-label">Unassigned Candidates</span>
                    <strong className="sales-stat-value">{dashboard?.unassignedStudentCount || 0}</strong>
                </div>
                <div className="sales-stat-card sales-stat-card--green">
                    <span className="sales-stat-label">Assigned Candidates</span>
                    <strong className="sales-stat-value">{dashboard?.assignedStudentCount || 0}</strong>
                </div>
            </div>

            <TeamLeadInterviewCoordinatorAssignmentSection />

            {/* Added by Shweta - Reuse assigned candidate monitoring on Team Lead Dashboard */}
            <SalesAssignmentPage monitoringOnly />

            <section className="sales-card">
                <div className="sales-card-header">
                    <div><h2>Team Capacity</h2></div>
                </div>
                <div className="sales-table-wrapper">
                    <table className="sales-table sales-table--team">
                        <thead>
                            <tr>
                                <th>Sales Employee</th>
                                <th>Assigned</th>
                                <th>Capacity</th>
                                <th>Available</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dashboard?.salesTeam?.length ? (
                                dashboard.salesTeam.map((member) => {
                                    const full = member.remainingCapacity === 0;
                                    return (
                                        <tr key={member.employeePersonId}>
                                            <td title={member.employeeName}>
                                                <strong className="sales-student-name">{member.employeeName}</strong>
                                            </td>
                                            <td>{member.assignedCount}</td>
                                            <td>{member.maxCapacity}</td>
                                            <td>{member.remainingCapacity}</td>
                                            <td>
                                                <span className={full ? "sales-status sales-status-full" : "sales-status sales-status-available"}>
                                                    {full ? "Full" : "Available"}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="5" className="sales-empty">No active Sales employees found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default SalesDashboardPage;