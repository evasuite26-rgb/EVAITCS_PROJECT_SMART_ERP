import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
    FiUsers,
    FiUserCheck,
    FiCalendar,
    FiCheckCircle,
    FiClock,
    FiSearch,
    FiRefreshCw,
    FiChevronDown,
    FiChevronUp,
    FiBriefcase,
    FiAlertCircle
} from "react-icons/fi";

import PageTitle from "../../shared/components/PageTitle";
import { useToast } from "../../shared/components/ToastContext";

import {
    getSalesStudents,
    getSalesTeam,
    assignSalesStudents,
    getTeamLeadAssignedCandidates,
    getSalesLifecycleReviews,
    getSalesLifecycleHistory,
    reassignExpiredSalesCandidate
} from "../services/salesService";

import "../styles/sales.css";

const getList = (response, keys = []) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;

    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key];
    }

    return [];
};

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

const getValue = (item, ...keys) => {
    for (const key of keys) {
        const value = item?.[key];

        if (value !== undefined && value !== null && value !== "") {
            return value;
        }
    }

    return null;
};

// Added by Shweta - 2026-10-31
// Parse backend UTC date/time values consistently.
const parseUtcDateTime = (value) => {
    if (!value) return null;

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const hasTimezone =
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized);

    const date = new Date(
        hasTimezone ? normalized : `${normalized}Z`
    );

    return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
    if (!value) return "—";

    // Date-only fields must remain calendar dates.
    const text = String(value).trim();

    const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
        ? new Date(`${text}T00:00:00Z`)
        : parseUtcDateTime(text);

    if (!date || Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    }).format(date);
};

const formatDateTime = (value) => {
    if (!value) return "Not scheduled";

    const date = parseUtcDateTime(value);

    if (!date) return "—";

    return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC"
    }).format(date) + " UTC";
};
const normalizeCandidate = (item) => ({
    ...item,

    studentPersonId: getValue(
        item,
        "studentPersonId",
        "studentPersonID",
        "personId"
    ),

    studentName:
        getValue(
            item,
            "studentName",
            "candidateName",
            "fullName",
            "name"
        ) || "Unnamed Candidate",

    salesEmployeeName:
        getValue(
            item,
            "salesEmployeeName",
            "employeeName",
            "assignedEmployeeName"
        ) || "Employee not available",

    assignmentDate: getValue(
        item,
        "assignmentDate",
        "assignedAt",
        "createdAt"
    ),

    profileStatus:
        getValue(item, "profileStatus", "marketingStatus") ||
        (item.profileCreated === true || item.profileCompleted === true
            ? "COMPLETED"
            : "PENDING"),

    totalInterviews: Number(
        getValue(item, "totalInterviews", "interviewCount") ?? 0
    ),

    completedInterviews: Number(
        getValue(
            item,
            "completedInterviews",
            "completedInterviewCount"
        ) ?? 0
    ),

    upcomingInterviews: Number(
        getValue(
            item,
            "upcomingInterviews",
            "upcomingInterviewCount"
        ) ?? 0
    ),

    feedbackPending: Number(
        getValue(
            item,
            "feedbackPending",
            "feedbackPendingCount"
        ) ?? 0
    ),

    interviews: Array.isArray(item.interviews)
        ? item.interviews
        : []
});

const isProfileComplete = (status) =>
    ["COMPLETED", "COMPLETE", "ACTIVE", "CREATED"].includes(
        String(status || "").toUpperCase()
    );

/* ============================================================
   Added by Shweta - 2026-10-24
   Sales assignment lifecycle display helpers
   ============================================================ */

const formatLifecycleLabel = (value) => {
    if (!value) return "—";

    return String(value)
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getLifecyclePhaseDays = (phase) => {
    switch (phase) {
        case "INITIAL_90":
            return 90;
        case "RESHUFFLED_60":
            return 60;
        case "ADMIN_RESTART_150":
            return 150;
        default:
            return null;
    }
};

const getLifecycleCandidateName = (item, students = []) => {
    const fromApi = getValue(
        item,
        "studentName",
        "candidateName",
        "studentFullName"
    );

    if (fromApi) return fromApi;

    const student = students.find(
        (candidate) =>
            String(candidate.studentPersonId) ===
            String(item.studentPersonId)
    );

    return student?.studentName || `Candidate #${item.studentPersonId}`;
};

const getLifecycleEmployeeName = (item, salesTeam = []) => {
    const fromApi = getValue(
        item,
        "salesEmployeeName",
        "employeeName",
        "previousSalesEmployeeName"
    );

    if (fromApi) return fromApi;

    const employee = salesTeam.find(
        (member) =>
            String(member.employeePersonId) ===
            String(item.salesEmployeePersonId)
    );

    return (
        employee?.employeeName ||
        `Sales Employee #${item.salesEmployeePersonId}`
    );
};

function SalesAssignmentPage({ monitoringOnly = false }) {
    const { showToast } = useToast();

    // Added by Shweta - 2026-10-24
    const location = useLocation();

    const lifecycleAssignmentId =
        location.state?.lifecycleAssignmentId ?? null;

    const lifecycleStudentPersonId =
        location.state?.lifecycleStudentPersonId ?? null;

    const [students, setStudents] = useState([]);
    const [salesTeam, setSalesTeam] = useState([]);
    const [assignedCandidates, setAssignedCandidates] = useState([]);

    // Added by Shweta - Per-candidate Sales employee assignment
    const [rowAssignments, setRowAssignments] = useState({});
    const [assigningStudentId, setAssigningStudentId] = useState(null);

    // Added by Shweta - 2026-10-24
    const [lifecycleReviews, setLifecycleReviews] = useState([]);
    const [lifecycleHistory, setLifecycleHistory] = useState({});
    const [lifecycleEmployee, setLifecycleEmployee] = useState({});
    const [lifecycleBusy, setLifecycleBusy] = useState(null);
    const [lifecycleError, setLifecycleError] = useState("");

    const [search, setSearch] = useState("");
    const [employeeFilter, setEmployeeFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [assignedLoading, setAssignedLoading] = useState(false);
    const [assignedError, setAssignedError] = useState(false);
    const [assigning, setAssigning] = useState(false);
    const [expandedCandidate, setExpandedCandidate] = useState(null);

    // Added by Shweta - 2026-10-24
    const loadLifecycleReviews = useCallback(async () => {
        try {
            const response = await getSalesLifecycleReviews();

            setLifecycleReviews(
                Array.isArray(response?.data)
                    ? response.data
                    : []
            );
        } catch (error) {
            console.error("Lifecycle review loading failed", error);
            setLifecycleError(
                "Unable to load expired Sales assignments."
            );
        }
    }, []);

    useEffect(() => {
        if (!monitoringOnly) {
            loadLifecycleReviews();
        }
    }, [monitoringOnly, loadLifecycleReviews]);

    // Added by Shweta - 2026-10-24
    // Focus the expired assignment opened from a notification.
    useEffect(() => {
        if (!lifecycleAssignmentId || lifecycleReviews.length === 0) {
            return;
        }

        const assignmentExists = lifecycleReviews.some(
            (item) =>
                String(item.assignmentId) ===
                String(lifecycleAssignmentId)
        );

        if (!assignmentExists) {
            return;
        }

        const element = document.getElementById(
            `lifecycle-assignment-${lifecycleAssignmentId}`
        );

        element?.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }, [lifecycleAssignmentId, lifecycleReviews]);

    // Added by Shweta - 2026-10-24
    // Toggle complete assignment lifecycle history.
    const viewLifecycleHistory = async (studentPersonId) => {
        const key = String(studentPersonId);

        if (Object.prototype.hasOwnProperty.call(lifecycleHistory, key)) {
            setLifecycleHistory((previous) => {
                const updated = { ...previous };
                delete updated[key];
                return updated;
            });
            return;
        }

        try {
            setLifecycleError("");

            const response =
                await getSalesLifecycleHistory(studentPersonId);

            const history = response?.data ?? [];

            setLifecycleHistory((previous) => ({
                ...previous,
                [key]: Array.isArray(history) ? history : []
            }));
        } catch (error) {
            console.error("Lifecycle history loading failed:", error);

            setLifecycleError(
                "Unable to load candidate assignment history."
            );
        }
    };

    // Added by Shweta - 2026-10-24
    useEffect(() => {
        if (
            !lifecycleStudentPersonId ||
            lifecycleReviews.length === 0
        ) {
            return;
        }

        const exists = lifecycleReviews.some(
            (item) =>
                String(item.studentPersonId) ===
                String(lifecycleStudentPersonId)
        );

        if (!exists) {
            return;
        }

        let cancelled = false;

        getSalesLifecycleHistory(lifecycleStudentPersonId)
            .then((response) => {
                if (cancelled) return;

                setLifecycleHistory((previous) => ({
                    ...previous,
                    [lifecycleStudentPersonId]:
                        response?.data ?? []
                }));
            })
            .catch((error) => {
                console.error(
                    "Unable to load lifecycle history:",
                    error
                );
            });

        return () => {
            cancelled = true;
        };
    }, [lifecycleStudentPersonId, lifecycleReviews]);

    const submitLifecycleReassignment = async (assignmentId) => {
        const employeeId = lifecycleEmployee[assignmentId];

        if (!employeeId) {
            setLifecycleError("Please select a Sales employee.");
            return;
        }

        try {
            setLifecycleBusy(assignmentId);
            setLifecycleError("");

            await reassignExpiredSalesCandidate(
                assignmentId,
                Number(employeeId)
            );

            // Added by Shweta - 2026-10-24
            // Refresh expired reviews and Sales employee capacity.
            await Promise.all([
                loadLifecycleReviews(),
                loadAssignmentData()
            ]);

            showToast(
                "Candidate reassigned successfully for 60 days.",
                "success"
            );
        } catch (error) {
            setLifecycleError(
                error?.response?.data?.message ||
                "Unable to reassign candidate."
            );
        } finally {
            setLifecycleBusy(null);
        }
    };

    const loadAssignedCandidates = useCallback(async () => {
        // Do not load/show the assigned list until an employee filter
        // has been selected.
        if (!employeeFilter) {
            setAssignedCandidates([]);
            setAssignedError(false);
            setAssignedLoading(false);
            setExpandedCandidate(null);
            return;
        }

        try {
            setAssignedLoading(true);
            setAssignedError(false);

            const response = await getTeamLeadAssignedCandidates();

            const list = getList(response, [
                "candidates",
                "assignedCandidates",
                "assignments",
                "content"
            ]);

            const normalizedList = list.map(normalizeCandidate);

            const filteredList =
                employeeFilter === "ALL"
                    ? normalizedList
                    : normalizedList.filter(
                          (candidate) =>
                              String(
                                  getValue(
                                      candidate,
                                      "salesEmployeePersonId",
                                      "employeePersonId",
                                      "assignedEmployeePersonId"
                                  )
                              ) === String(employeeFilter)
                      );

            setAssignedCandidates(filteredList);
        } catch (error) {
            console.error(
                "Assigned candidate monitoring failed:",
                error
            );

            setAssignedError(true);
            setAssignedCandidates([]);
        } finally {
            setAssignedLoading(false);
        }
    }, [employeeFilter]);

    const loadAssignmentData = useCallback(async () => {
        try {
            setLoading(true);

            const [studentsResponse, teamResponse] = await Promise.all([
                monitoringOnly
                    ? Promise.resolve(null)
                    : getSalesStudents(0, 100, search.trim()),
                getSalesTeam()
            ]);

            const fetchedStudents = monitoringOnly
                ? []
                : getList(studentsResponse, ["students", "content"]);

            // Added by Shweta - 2026-10-24
            // Candidates awaiting lifecycle review must not enter
            // the normal first-time assignment workflow.
            const lifecycleReviewIds = new Set(
                lifecycleReviews.map((review) =>
                    String(review.studentPersonId)
                )
            );

            const unassignedStudents = fetchedStudents.filter((student) => {
                const studentId = String(student.studentPersonId);

                return (
                    !student.assigned &&
                    !lifecycleReviewIds.has(studentId)
                );
            });

            setStudents(unassignedStudents);

            const fetchedTeam = getList(teamResponse, [
                "employees",
                "team"
            ]);

            setSalesTeam(fetchedTeam);

            // Added by Shweta - Keep row selections only for currently unassigned candidates
            const availableIds = new Set(
                unassignedStudents.map((student) =>
                    String(student.studentPersonId)
                )
            );

            setRowAssignments((current) =>
                Object.fromEntries(
                    Object.entries(current).filter(([personId]) =>
                        availableIds.has(String(personId))
                    )
                )
            );

            // Reset invalid employee filters if the employee is no longer
            // present in the returned team list.
            setEmployeeFilter((current) => {
                if (!current || current === "ALL") return current;

                const exists = fetchedTeam.some(
                    (employee) =>
                        String(employee.employeePersonId) ===
                        String(current)
                );

                return exists ? current : "";
            });
        } catch (error) {
            console.error(
                "Sales assignment data loading failed:",
                error
            );

            showToast("Unable to load assignment data.", "error");
        } finally {
            setLoading(false);
        }
    }, [search, showToast, monitoringOnly, lifecycleReviews]);

    useEffect(() => {
        loadAssignmentData();
    }, [loadAssignmentData]);

    useEffect(() => {
        loadAssignedCandidates();
    }, [loadAssignedCandidates]);

    const metrics = useMemo(() => {
        return assignedCandidates.reduce(
            (result, candidate) => {
                result.total += 1;

                if (isProfileComplete(candidate.profileStatus)) {
                    result.profileComplete += 1;
                } else {
                    result.profilePending += 1;
                }

                result.interviews += candidate.totalInterviews;
                result.completed += candidate.completedInterviews;
                result.upcoming += candidate.upcomingInterviews;
                result.feedbackPending += candidate.feedbackPending;

                return result;
            },
            {
                total: 0,
                profileComplete: 0,
                profilePending: 0,
                interviews: 0,
                completed: 0,
                upcoming: 0,
                feedbackPending: 0
            }
        );
    }, [assignedCandidates]);

    // Added by Shweta - Assign an individual candidate to a Sales employee
    const handleAssign = async (student) => {
        const studentPersonId = student.studentPersonId;
        const salesEmployeePersonId =
            rowAssignments[String(studentPersonId)];

        if (!studentPersonId) {
            showToast("Candidate ID is missing.", "error");
            return;
        }

        if (!salesEmployeePersonId) {
            showToast("Please select a Sales employee.", "warning");
            return;
        }

        const selectedEmployee = salesTeam.find(
            (employee) =>
                String(employee.employeePersonId) ===
                String(salesEmployeePersonId)
        );

        if (!selectedEmployee) {
            showToast(
                "Selected Sales employee is no longer available. Please refresh.",
                "error"
            );
            return;
        }

        const remainingCapacity = Number(
            selectedEmployee.remainingCapacity ?? 0
        );

        if (remainingCapacity <= 0) {
            showToast(
                "This Sales employee has no available capacity.",
                "warning"
            );
            return;
        }

        try {
            setAssigningStudentId(String(studentPersonId));

            await assignSalesStudents({
                studentPersonIds: [Number(studentPersonId)],
                salesEmployeePersonId: Number(salesEmployeePersonId)
            });

            showToast(
                `${student.studentName || "Candidate"} assigned successfully.`,
                "success"
            );

            setRowAssignments((current) => {
                const updated = { ...current };
                delete updated[String(studentPersonId)];
                return updated;
            });

            await loadAssignmentData();
        } catch (error) {
            console.error(
                "Individual candidate assignment failed:",
                error
            );

            showToast(
                error?.response?.data?.detail ||
                    error?.response?.data?.message ||
                    "Unable to assign candidate. Please try again.",
                "error"
            );
        } finally {
            setAssigningStudentId(null);
        }
    };

    const toggleCandidate = (personId) => {
        setExpandedCandidate((current) =>
            String(current) === String(personId) ? null : personId
        );
    };

    if (loading) {
        if (monitoringOnly) {
            return (
                <section className="sales-card sales-assigned-section">
                    <div className="sales-loading">
                        Loading assigned candidates...
                    </div>
                </section>
            );
        }

        

        return (
            <div className="sales-page">
                <PageTitle title="Assign Candidates" />
                <div className="sales-loading">
                    Loading assignment data...
                </div>
            </div>
        );
    }

    return (
        <div className="sales-page sales-assignment-page">
            {/* Added by Shweta - Individual candidate assignment table */}
            {!monitoringOnly && (
                <section className="sales-card sales-assignment-section">
                    <div className="sales-section-heading">
                        <div>
                            <h2>Assign Candidates</h2>
                            <p>
                                Select a Sales employee for each candidate and assign
                                them individually.
                            </p>
                        </div>

                        <span className="sales-section-count">
                            {students.length} available
                        </span>
                    </div>

                    <div className="sales-table-wrapper">
                        <table className="sales-table sales-table--assign">
                            <thead>
                                <tr>
                                    <th>Candidate</th>
                                    <th>Assign To</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {students.length > 0 ? (
                                    students.map((student) => {
                                        const personId = String(
                                            student.studentPersonId
                                        );

                                        const selectedEmployeeId =
                                            rowAssignments[personId] || "";

                                        const isAssigning =
                                            assigningStudentId === personId;

                                        return (
                                            <tr key={personId}>
                                                <td>
                                                    <strong className="sales-student-name">
                                                        {student.studentName ||
                                                            "Unnamed Candidate"}
                                                    </strong>
                                                </td>

                                                <td>
                                                    <select
                                                        aria-label={`Assign ${student.studentName || "candidate"} to Sales employee`}
                                                        value={selectedEmployeeId}
                                                        disabled={isAssigning}
                                                        onChange={(event) => {
                                                            const employeeId =
                                                                event.target.value;

                                                            setRowAssignments(
                                                                (current) => ({
                                                                    ...current,
                                                                    [personId]: employeeId
                                                                })
                                                            );
                                                        }}
                                                    >
                                                        <option value="">
                                                            Select Sales Employee
                                                        </option>

                                                        {salesTeam.map((employee) => {
                                                            const remainingCapacity =
                                                                Number(
                                                                    employee.remainingCapacity ??
                                                                        0
                                                                );

                                                            return (
                                                                <option
                                                                    key={
                                                                        employee.employeePersonId
                                                                    }
                                                                    value={
                                                                        employee.employeePersonId
                                                                    }
                                                                    disabled={
                                                                        remainingCapacity <=
                                                                        0
                                                                    }
                                                                >
                                                                    {employee.employeeName}
                                                                    {" — "}
                                                                    {employee.assignedCount ??
                                                                        0}
                                                                    {" / "}
                                                                    {employee.maxCapacity ??
                                                                        3}
                                                                    {remainingCapacity <= 0
                                                                        ? " — Full"
                                                                        : ` — ${remainingCapacity} slots available`}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="sales-primary-btn"
                                                        disabled={
                                                            isAssigning ||
                                                            !selectedEmployeeId ||
                                                            !salesTeam.some(
                                                                (employee) =>
                                                                    String(
                                                                        employee.employeePersonId
                                                                    ) ===
                                                                        String(
                                                                            selectedEmployeeId
                                                                        ) &&
                                                                    Number(
                                                                        employee.remainingCapacity ??
                                                                            0
                                                                    ) > 0
                                                            )
                                                        }
                                                        onClick={() =>
                                                            handleAssign(student)
                                                        }
                                                    >
                                                        {isAssigning
                                                            ? "Assigning..."
                                                            : "Assign"}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={3}
                                            className="sales-empty"
                                        >
                                            No unassigned completed candidates found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* ============================================================
                Added by Shweta - 2026-10-24
                90-Day Assignment Lifecycle Reviews
                ============================================================ */}

            {!monitoringOnly && (
                <section className="sales-lifecycle-section">

                    <div className="sales-lifecycle-header">
                        <div>
                            <h3 style={{fontSize:"18px"}}>90-Day Assignment Reviews</h3>
                            <p>
                                Review expired assignments and reassign candidates
                                to a different Sales employee for 60 days.
                            </p>
                        </div>

                     
                    </div>

                    {lifecycleError && (
                        <p
                            role="alert"
                            className="sales-lifecycle-error"
                        >
                            {lifecycleError}
                        </p>
                    )}

                    <div className="sales-lifecycle-table-wrap">
                        <table className="sales-lifecycle-table">
                            <thead>
                                <tr>
                                    <th>Candidate</th>
                                    <th>Previous Sales Employee</th>
                                    <th>Assigned Date</th>
                                    <th>Expired Date</th>
                                    <th>New Sales Employee</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {lifecycleReviews
                                    .filter(
                                        (item) =>
                                            item.endReason ===
                                            "INITIAL_90_EXPIRED"
                                    )
                                    .map((item) => {
                                        const candidateName =
                                            getLifecycleCandidateName(
                                                item,
                                                students
                                            );

                                        const employeeName =
                                            getLifecycleEmployeeName(
                                                item,
                                                salesTeam
                                            );

                                        const isBusy =
                                            lifecycleBusy ===
                                            item.assignmentId;

                                        const selectedEmployeeId =
                                            lifecycleEmployee[
                                                item.assignmentId
                                            ] ?? "";

                                        const selectedEmployee =
                                            salesTeam.find(
                                                (employee) =>
                                                    String(
                                                        employee.employeePersonId
                                                    ) ===
                                                    String(selectedEmployeeId)
                                            );

                                        const canReassign =
                                            selectedEmployee &&
                                            Number(
                                                selectedEmployee.remainingCapacity ?? 0
                                            ) > 0 &&
                                            String(
                                                selectedEmployee.employeePersonId
                                            ) !==
                                            String(item.salesEmployeePersonId);

                                        return (
                                            <tr
                                                key={item.assignmentId}
                                                id={`lifecycle-assignment-${item.assignmentId}`}
                                                className={
                                                    String(lifecycleAssignmentId) ===
                                                    String(item.assignmentId)
                                                        ? "sales-lifecycle-row-highlight"
                                                        : ""
                                                }
                                            >
                                                <td>
                                                    <div className="sales-lifecycle-person">
                                                        <strong>{candidateName}</strong>
                                                        <span>
                                                            Candidate ID: {item.studentPersonId}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="sales-lifecycle-person">
                                                        <strong>{employeeName}</strong>
                                                        <span>
                                                            Employee ID: {item.salesEmployeePersonId}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    {formatDate(item.assignedAt)}
                                                </td>

                                                <td>
                                                    <div className="sales-lifecycle-expiry">
                                                        <strong>
                                                            {formatDate(
                                                                item.endedAt ??
                                                                item.dueAt
                                                            )}
                                                        </strong>
                                                        <span>
                                                            90-day period completed
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <select
                                                        aria-label={`Select new Sales employee for ${candidateName}`}
                                                        value={selectedEmployeeId}
                                                        disabled={isBusy}
                                                        onChange={(event) =>
                                                            setLifecycleEmployee(
                                                                (previous) => ({
                                                                    ...previous,
                                                                    [item.assignmentId]:
                                                                        event.target.value
                                                                })
                                                            )
                                                        }
                                                    >
                                                        <option value="">
                                                            Select Sales employee
                                                        </option>

                                                        {salesTeam
                                                            .filter(
                                                                (employee) =>
                                                                    String(
                                                                        employee.employeePersonId
                                                                    ) !==
                                                                    String(
                                                                        item.salesEmployeePersonId
                                                                    )
                                                            )
                                                            .map((employee) => {
                                                                const remainingCapacity =
                                                                    Number(
                                                                        employee.remainingCapacity ?? 0
                                                                    );

                                                                return (
                                                                    <option
                                                                        key={employee.employeePersonId}
                                                                        value={employee.employeePersonId}
                                                                        disabled={
                                                                            remainingCapacity <= 0
                                                                        }
                                                                    >
                                                                        {employee.employeeName}
                                                                        {" — "}
                                                                        {remainingCapacity <= 0
                                                                            ? "Capacity Full"
                                                                            : `${remainingCapacity} slots available`}
                                                                    </option>
                                                                );
                                                            })}
                                                    </select>
                                                </td>

                                                <td>
                                                    <div className="sales-lifecycle-actions">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                viewLifecycleHistory(
                                                                    item.studentPersonId
                                                                )
                                                            }
                                                        >
                                                            <FiClock />
                                                            View History
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isBusy ||
                                                                !canReassign
                                                            }
                                                            onClick={() =>
                                                                submitLifecycleReassignment(
                                                                    item.assignmentId
                                                                )
                                                            }
                                                        >
                                                            <FiUserCheck />
                                                            {isBusy
                                                                ? "Reassigning..."
                                                                : "Reassign"}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}

                                {lifecycleReviews.filter(
                                    (item) =>
                                        item.endReason ===
                                        "INITIAL_90_EXPIRED"
                                ).length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="sales-empty"
                                        >
                                            No candidates are awaiting 90-day
                                            reassignment review.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Full assignment lifecycle history */}

                    {Object.entries(lifecycleHistory).map(
                        ([studentId, history]) => {
                            const review = lifecycleReviews.find(
                                (item) =>
                                    String(item.studentPersonId) ===
                                    String(studentId)
                            );

                            const candidateName = review
                                ? getLifecycleCandidateName(review, students)
                                : `Candidate #${studentId}`;

                            const historyRecords = Array.isArray(history)
                                ? [...history].sort(
                                    (a, b) =>
                                       getUtcTimestamp(a.assignedAt) -
getUtcTimestamp(b.assignedAt)
                                )
                                : [];

                            return (
                                <div
                                    key={studentId}
                                    className="sales-lifecycle-history"
                                >

                                    {historyRecords.length === 0 ? (
                                        <p>
                                            No assignment history found.
                                        </p>
                                    ) : (
                                        <div className="sales-lifecycle-timeline">
                                            {historyRecords.map(
                                                (assignment, index) => {
                                                    const phase =
                                                        assignment.phase ??
                                                        assignment.lifecyclePhase;

                                                    const status =
                                                        assignment.status ??
                                                        assignment.assignmentStatus;

                                                    const cycleNumber =
                                                        assignment.cycleNumber ??
                                                        assignment.lifecycleCycleNumber;

                                                    const dueAt =
                                                        assignment.dueAt ??
                                                        assignment.lifecycleDueAt;

                                                    const endReason =
                                                        assignment.endReason;

                                                    const employeeName =
                                                        getLifecycleEmployeeName(
                                                            assignment,
                                                            salesTeam
                                                        );

                                                    const duration =
                                                        getLifecyclePhaseDays(phase);

                                                    const reconfirmation =
                                                        assignment.profileReconfirmationRequired;

                                                    return (
                                                        <article
                                                            key={
                                                                assignment.assignmentId ??
                                                                index
                                                            }
                                                            className="sales-lifecycle-timeline-item"
                                                        >
                                                         

                                                            <div className="sales-lifecycle-timeline-content">
                                        

                                                                <div className="sales-lifecycle-history-grid">
<div>
    <span>Candidate Name</span>
    <strong>
        {candidateName}
    </strong>
</div>

                                                                 <div>
    <span>Sales Employee</span>
    <strong>
        {employeeName}
    </strong>
</div>

                                                                    <div>
                                                                        <span>Cycle Number</span>
                                                                        <strong>
                                                                            {cycleNumber ?? "—"}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Planned Duration</span>
                                                                        <strong>
                                                                            {duration
                                                                                ? `${duration} days`
                                                                                : "—"}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Assigned On</span>
                                                                        <strong>
                                                                            {formatDateTime(
                                                                                assignment.assignedAt
                                                                            )}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Lifecycle Due</span>
                                                                        <strong>
                                                                            {formatDateTime(
                                                                                dueAt
                                                                            )}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Ended On</span>
                                                                        <strong>
                                                                            {assignment.endedAt
                                                                                ? formatDateTime(
                                                                                    assignment.endedAt
                                                                                )
                                                                                : "Not ended"}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>End Reason</span>
                                                                        <strong>
                                                                            {formatLifecycleLabel(
                                                                                endReason
                                                                            )}
                                                                        </strong>
                                                                    </div>

                                                                </div>
                                                            </div>
                                                        </article>
                                                    );
                                                }
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        }
                    )}
                </section>
            )}

            {/* Assigned candidate monitoring */}
            {monitoringOnly && (
                <section className="sales-card sales-assigned-section">
                    <div className="sales-section-heading">
                        <div>
                            <h2>Assigned Candidates & Interview Progress</h2>
                            <p>
                                Review ownership, profile completion, interview
                                activity and pending follow-ups.
                            </p>
                        </div>

                        <span className="sales-section-count">
                            {!employeeFilter
                                ? "Select employee"
                                : assignedLoading
                                  ? "Loading..."
                                  : `${metrics.total} assigned`}
                        </span>
                    </div>

                    <div className="sales-assigned-filters">
                        <select
                            aria-label="Filter by Sales employee"
                            value={employeeFilter}
                            onChange={(event) => {
                                setEmployeeFilter(event.target.value);
                                setExpandedCandidate(null);
                            }}
                        >
                            <option value="">
                                Select Sales Employee
                            </option>

                            <option value="ALL">
                                All Sales Employees
                            </option>

                            {salesTeam.map((employee) => (
                                <option
                                    key={employee.employeePersonId}
                                    value={employee.employeePersonId}
                                >
                                    {employee.employeeName}
                                </option>
                            ))}
                        </select>
                    </div>

                    {!employeeFilter ? (
                        <div className="sales-state-panel">
                            <FiUsers className="sales-state-icon" />
                            <strong>Select a Sales employee</strong>
                        </div>
                    ) : assignedLoading ? (
                        <div className="sales-state-panel">
                            <FiRefreshCw className="sales-state-icon" />
                            <strong>Loading assigned candidates</strong>
                            <p>
                                Fetching assignment and interview progress.
                            </p>
                        </div>
                    ) : assignedError ? (
                        <div className="sales-state-panel sales-state-error">
                            <FiAlertCircle className="sales-state-icon" />
                            <strong>
                                Unable to load assigned candidates
                            </strong>
                            <p>
                                Check the Team Lead assigned-candidates API and
                                try again.
                            </p>

                            <button
                                type="button"
                                className="sales-secondary-btn"
                                onClick={loadAssignedCandidates}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : assignedCandidates.length === 0 ? (
                        <div className="sales-state-panel">
                            <FiBriefcase className="sales-state-icon" />
                            <strong>No assigned candidates found</strong>
                            <p>
                                No candidates are currently assigned to the
                                selected employee.
                            </p>
                        </div>
                    ) : (
                        <div className="sales-assigned-list">
                            {assignedCandidates.map((candidate) => {
                                const personId = candidate.studentPersonId;

                                const expanded =
                                    String(expandedCandidate) ===
                                    String(personId);

                                const complete = isProfileComplete(
                                    candidate.profileStatus
                                );

                                return (
                                    <article
                                        className="sales-assigned-candidate"
                                        key={personId}
                                    >
                                        <div className="sales-assigned-main">
                                            <div className="sales-candidate-avatar">
                                                {candidate.studentName
                                                    .trim()
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="sales-candidate-identity">
                                                <h3>{candidate.studentName}</h3>

                                                <p>
                                                    Assigned to{" "}
                                                    <strong>
                                                        {candidate.salesEmployeeName}
                                                    </strong>
                                                </p>

                                                <span className="sales-assigned-date">
                                                    Assigned on{" "}
                                                    {formatDate(
                                                        candidate.assignmentDate
                                                    )}
                                                </span>
                                            </div>

                                            <div className="sales-candidate-statuses">
                                                <span
                                                    className={`sales-profile-badge ${
                                                        complete
                                                            ? "is-complete"
                                                            : "is-pending"
                                                    }`}
                                                >
                                                    {complete
                                                        ? "Profile Complete"
                                                        : "Profile Pending"}
                                                </span>

                                                {candidate.feedbackPending > 0 && (
                                                    <span className="sales-feedback-badge">
                                                        {candidate.feedbackPending}{" "}
                                                        feedback pending
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                className="sales-expand-btn"
                                                onClick={() =>
                                                    toggleCandidate(personId)
                                                }
                                                aria-expanded={expanded}
                                            >
                                                {expanded ? (
                                                    <>
                                                        Hide Details <FiChevronUp />
                                                    </>
                                                ) : (
                                                    <>
                                                        View Details <FiChevronDown />
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        <div className="sales-candidate-interview-metrics">
                                            <MiniMetric
                                                label="Total Interviews"
                                                value={candidate.totalInterviews}
                                            />

                                            <MiniMetric
                                                label="Completed"
                                                value={candidate.completedInterviews}
                                            />

                                            <MiniMetric
                                                label="Upcoming"
                                                value={candidate.upcomingInterviews}
                                            />

                                            <MiniMetric
                                                label="Feedback Pending"
                                                value={candidate.feedbackPending}
                                            />
                                        </div>

                                        {expanded && (
                                            <div className="sales-candidate-details">
                                                <div className="sales-detail-heading">
                                                    <h4>Interview History</h4>
                                                    <span>
                                                        {candidate.interviews.length}{" "}
                                                        records
                                                    </span>
                                                </div>

                                                {candidate.interviews.length > 0 ? (
                                                    <div className="sales-table-wrapper">
                                                        <table className="sales-table">
                                                            <thead>
                                                                <tr>
                                                                    <th>Round</th>
                                                                    <th>Client</th>
                                                                    <th>Date & Time</th>
                                                                    <th>Status</th>
                                                                    <th>Result</th>
                                                                </tr>
                                                            </thead>

                                                            <tbody>
                                                                {candidate.interviews.map(
                                                                    (
                                                                        interview,
                                                                        index
                                                                    ) => (
                                                                        <tr
                                                                            key={
                                                                                interview.interviewId ??
                                                                                interview.salesInterviewId ??
                                                                                index
                                                                            }
                                                                        >
                                                                            <td>
                                                                                {getValue(
                                                                                    interview,
                                                                                    "roundType",
                                                                                    "interviewType"
                                                                                ) || "—"}
                                                                            </td>

                                                                            <td>
                                                                                {getValue(
                                                                                    interview,
                                                                                    "clientCompanyName",
                                                                                    "clientName"
                                                                                ) || "—"}
                                                                            </td>

                                                                            <td>
                                                                                {formatDateTime(
                                                                                    getValue(
                                                                                        interview,
                                                                                        "scheduledStart",
                                                                                        "scheduledStartTime",
                                                                                        "interviewDateTime"
                                                                                    )
                                                                                )}
                                                                            </td>

                                                                            <td>
                                                                                {getValue(
                                                                                    interview,
                                                                                    "status",
                                                                                    "interviewStatus"
                                                                                ) || "—"}
                                                                            </td>

                                                                            <td>
                                                                                {getValue(
                                                                                    interview,
                                                                                    "result",
                                                                                    "interviewResult"
                                                                                ) || "Pending"}
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <p className="sales-no-interviews">
                                                        No interview records were
                                                        returned for this candidate.
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}

function MiniMetric({ label, value }) {
    return (
        <div className="sales-mini-metric">
            <span>{label}</span>
            <strong>{value}</strong>
        </div>
    );
}

export default SalesAssignmentPage;