import { useEffect, useMemo, useState } from "react";
import StudentListModal from "../components/StudentListModal";
import Sidebar from "../../shared/components/Sidebar";
import Navbar from "../../shared/components/Navbar";
import DropStudentModal from "../components/DropStudentModal";
import api from "../../api/axios";
import trainerService from "../services/trainerService";
import "../../shared/styles/sidebar.css";
import "../styles/trainer-batches.css";
import { formatUtcDate } from "../../shared/utils/formatDate";
// Added by Shweta - 2026-11-02
const formatDate = (value) => {
    if (!value) return "-";
    return formatUtcDate(value);
};
const statusFilterStyles = {
    ALL: {
        border: "1px solid #94a3b8",
        background: "#f8fafc",
        color: "#334155"
    },
    UPCOMING: {
        border: "1px solid #60a5fa",
        background: "#eff6ff",
        color: "#1d4ed8"
    },
    ONGOING: {
        border: "1px solid #34d399",
        background: "#ecfdf5",
        color: "#047857"
    },
    COMPLETED: {
        border: "1px solid #a78bfa",
        background: "#f5f3ff",
        color: "#6d28d9"
    }
};

// Updated by: <SRISHTI NIGAM> | 25/11/2026
// "My Batches" + "Schedule": completed batches are hidden and the list is
// ordered ONGOING first, then UPCOMING (nearest start date first).
// Set HIDE_COMPLETED_BATCHES to false to bring completed batches back.
const HIDE_COMPLETED_BATCHES = true;

const toTime = (value) => {
    if (!value) return null;
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
};

// Backend status wins when it is ONGOING / UPCOMING / COMPLETED. For anything
// else (SCHEDULED, empty, ...) the status is worked out from start/end dates.
const getEffectiveStatus = (rawStatus, startDate, endDate) => {
    const status = String(rawStatus || "").toUpperCase();
    if (["ONGOING", "UPCOMING", "COMPLETED"].includes(status)) return status;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const start = toTime(startDate);
    const end = toTime(endDate);

    if (end !== null && end < today) return "COMPLETED";
    if (start !== null && start > today) return "UPCOMING";
    if (start !== null) return "ONGOING";
    return status || "UPCOMING";
};

const STATUS_RANK = { ONGOING: 0, UPCOMING: 1 };

// ONGOING -> next UPCOMING -> following UPCOMING ... (anything else last)
const compareByStatusThenStart = (a, b) => {
    const rankA = STATUS_RANK[a.status] ?? 2;
    const rankB = STATUS_RANK[b.status] ?? 2;
    if (rankA !== rankB) return rankA - rankB;

    const startA = toTime(a.startDate);
    const startB = toTime(b.startDate);
    if (startA === null && startB === null) return 0;
    if (startA === null) return 1;
    if (startB === null) return -1;
    return startA - startB;
};

const pick = (item, keys, fallback = "") => {
    for (const key of keys) {
        if (item?.[key] !== undefined && item?.[key] !== null && item?.[key] !== "") {
            return item[key];
        }
    }
    return fallback;
};

const normalizeSchedules = (payload) => {
    const schedules = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload?.schedules)
                ? payload.schedules
                : Array.isArray(payload?.content)
                    ? payload.content
                    : [];

    // Backend returns one TrainerBatchSchedule containing a `batches`
    // array. The UI needs one row/card per generated batch (B1, B2, ...).
    return schedules.flatMap((schedule) => {
        const items = Array.isArray(schedule?.batches)
            ? schedule.batches
            : [];

        if (!items.length) {
            return [schedule];
        }

        return items.map((batch) => ({
            ...schedule,
            ...batch,
            scheduleId: schedule.scheduleId,
            trainerId: schedule.trainerId,
            trainerName: schedule.trainerName || "My Schedule",
            programId: schedule.programId,
            programName: schedule.programName || "-",
            sequenceNumber: batch.sequenceNumber,
            plannedStartDate: batch.plannedStartDate,
            plannedEndDate: batch.plannedEndDate,
            batchStatus: batch.status
        }));
    });
};

export default function TrainerBatchesPage() {
    const [batches, setBatches] = useState([]);
    const [schedules, setSchedules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [scheduleLoading, setScheduleLoading] = useState(false);
    const [scheduleError, setScheduleError] = useState("");
    const [viewMode, setViewMode] = useState("BATCHES");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [students, setStudents] = useState([]);
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [studentType, setStudentType] = useState("");
    const [showStudentModal, setShowStudentModal] = useState(false);
    const [showDropModal, setShowDropModal] = useState(false);
    const [selectedDropStudent, setSelectedDropStudent] = useState(null);
    const [attendanceHistoryStudent, setAttendanceHistoryStudent] = useState(null);
    const [attendanceHistory, setAttendanceHistory] = useState([]);
    const [attendanceHistoryFrom, setAttendanceHistoryFrom] = useState("");
    const [attendanceHistoryTo, setAttendanceHistoryTo] = useState("");
    const [attendanceHistoryMonth, setAttendanceHistoryMonth] = useState("");
    const [attendanceHistoryYear, setAttendanceHistoryYear] = useState("");
    const [attendanceHistoryLoading, setAttendanceHistoryLoading] = useState(false);
    const [attendanceHistoryError, setAttendanceHistoryError] = useState("");

    const openAttendanceHistory = async (student) => {
        if (student?.studentBatchId == null) {
            setAttendanceHistoryError("This student record does not contain a student enrollment ID.");
            setAttendanceHistoryStudent(student);
            setAttendanceHistory([]);
            return;
        }
        setAttendanceHistoryStudent(student);
        setAttendanceHistoryError("");
        setAttendanceHistoryFrom("");
        setAttendanceHistoryTo("");
        setAttendanceHistoryMonth("");
        setAttendanceHistoryYear("");
        await fetchAttendanceHistory(student, "", "");
    };

    const fetchAttendanceHistory = async (student, from, to) => {
        try {
            setAttendanceHistoryLoading(true);
            setAttendanceHistoryError("");
            const params = new URLSearchParams();
            if (from) params.set("from", from);
            if (to) params.set("to", to);
            const suffix = params.toString() ? `?${params.toString()}` : "";
            const response = await api.get(`/api/trainer-attendance/student-batch/${student.studentBatchId}/history${suffix}`);
            setAttendanceHistory(Array.isArray(response.data) ? response.data : []);
        } catch (error) {
            setAttendanceHistory([]);
            setAttendanceHistoryError(error?.response?.data?.message || "Unable to load attendance history.");
        } finally {
            setAttendanceHistoryLoading(false);
        }
    };

    const loadBatches = async () => {
        try {
            setLoading(true);
            const res = await api.get("/api/trainer-batches/batch-page");
            setBatches(res.data || []);
        } catch (err) {
            console.log("Failed to load trainer batches", err);
        } finally {
            setLoading(false);
        }
    };

    const loadSchedules = async () => {
        try {
            setScheduleLoading(true);
            setScheduleError("");
            const data = await trainerService.getTrainerSchedules();
            setSchedules(normalizeSchedules(data));
        } catch (err) {
            console.error("Failed to load trainer schedule", err);
            setSchedules([]);
            setScheduleError(
                err?.response?.status === 403
                    ? "You need an authenticated TRAINER session to view this schedule."
                    : "Unable to load trainer schedule. Please check the batch-schedule API."
            );
        } finally {
            setScheduleLoading(false);
        }
    };

    useEffect(() => {
        loadBatches();
    }, []);

    useEffect(() => {
        if (viewMode === "SCHEDULE") {
            loadSchedules();
        }
    }, [viewMode]);

    const getStatusStyle = (status) => {
        switch (String(status || "").toUpperCase()) {
            case "ONGOING":
                return { background: "#e0f2fe", color: "#0369a1", border: "1px solid #bae6fd" };
            case "UPCOMING":
                return { background: "#e0e7ff", color: "#4338ca", border: "1px solid #c7d2fe" };
            case "COMPLETED":
            case "IN_CLASS":
                return { background: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0" };
            default:
                return { background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1" };
        }
    };

    const filteredBatches = useMemo(() => {
        const query = search.toLowerCase();

        return batches
            .map((batch) => ({
                ...batch,
                batchStatus: getEffectiveStatus(
                    batch.batchStatus,
                    batch.startDate,
                    batch.endDate
                )
            }))
            .filter((batch) => {
                const batchName = String(batch.batchName || "").toLowerCase();
                const programName = String(batch.programName || "").toLowerCase();

                const matchesSearch =
                    batchName.includes(query) ||
                    programName.includes(query);

                const matchesStatus =
                    statusFilter === "ALL" ||
                    batch.batchStatus === statusFilter;

                const isHidden =
                    HIDE_COMPLETED_BATCHES && batch.batchStatus === "COMPLETED";

                return matchesSearch && matchesStatus && !isHidden;
            })
            .sort((a, b) =>
                compareByStatusThenStart(
                    { status: a.batchStatus, startDate: a.startDate },
                    { status: b.batchStatus, startDate: b.startDate }
                )
            );
    }, [batches, search, statusFilter]);

    const scheduleRows = useMemo(() => {
        const rows = schedules.map((schedule, index) => {
            const startDate = pick(schedule, [
                "plannedStartDate", "scheduleStartDate", "startDate", "batchStartDate"
            ]);
            const endDate = pick(schedule, [
                "plannedEndDate", "scheduleEndDate", "endDate", "batchEndDate"
            ]);

            // The schedule entity stores the recurring duration, while each
            // generated batch normally represents one 9-week batch.
            const weeks = pick(schedule, [
                "weeks", "durationWeeks", "numberOfWeeks", "weekCount"
            ], schedule.sequenceNumber === 1 ? schedule.batchDurationWeeks : 9);

            return {
                ...schedule,
                sequence: pick(schedule, [
                    "sequenceNumber", "scheduleNumber", "batchNumber", "sequence"
                ], index + 1),
                batchName: pick(schedule, [
                    "batchName", "batchCode", "generatedBatchName"
                ], `Batch ${index + 1}`),
                programName: pick(schedule, ["programName", "program"], "-"),
                startDate,
                endDate,
                weeks,
                status: getEffectiveStatus(
                    pick(schedule, ["status", "scheduleStatus", "batchStatus"], ""),
                    startDate,
                    endDate
                )
            };
        });

        return rows
            .filter((row) => !(HIDE_COMPLETED_BATCHES && row.status === "COMPLETED"))
            .sort(compareByStatusThenStart);
    }, [schedules]);

    const scheduleSummary = useMemo(() => {
        if (!scheduleRows.length) return null;
        const starts = scheduleRows.map((s) => s.startDate).filter(Boolean).sort();
        const ends = scheduleRows.map((s) => s.endDate).filter(Boolean).sort();
        return {
            total: scheduleRows.length,
            start: starts[0],
            end: ends[ends.length - 1]
        };
    }, [scheduleRows]);

    const loadStudents = async (batchId, type) => {
        try {
            const res = await api.get(`/api/trainer-batches/batch/${batchId}/students?type=${type}`);
            setStudents(res.data || []);
            setSelectedBatch(batchId);
            setStudentType(type);
            setShowStudentModal(true);
        } catch (err) {
            console.log("API Error", err);
        }
    };

    const handleDropStudent = (student) => {
        setSelectedDropStudent(student);
        setShowDropModal(true);
    };

    // Added by Shweta - 2026-11-05
    const modalTitle =
        studentType === "ENROLLED" ? "Enrolled / In-Class Students" :
            studentType === "GRADUATED" ? "Course Completed Students" :
                studentType === "PLACED" ? "Placed Students" :
                    studentType === "DROPPED" ? "Dropped Students" :
                        "Students";

    return (
        <div className="trainer-layout">
            <Sidebar role="TRAINER" />
            <div className="trainer-main">
                <Navbar />
                <div className="trainer-content">
                    <div className="trainer-batches-header">
                        <div>
                            <h2 className="trainer-batches-title">My Batches</h2>
                            <p className="trainer-batches-subtitle">
                                View your assigned batches and the generated training schedule.
                            </p>
                        </div>

                        <div className="trainer-batches-view-switcher" style={{ display: "flex", alignItems: "center", gap: "10px", background: "transparent", padding: 0, border: 0 }}>
                            <button
                                type="button"
                                className={viewMode === "BATCHES" ? "active" : ""}
                                onClick={() => setViewMode("BATCHES")}
                                style={{ padding: "10px 18px", borderRadius: "10px", border: `1px solid ${viewMode === "BATCHES" ? "#2563eb" : "#bfdbfe"}`, background: viewMode === "BATCHES" ? "#2563eb" : "#ffffff", color: viewMode === "BATCHES" ? "#ffffff" : "#1d4ed8", fontWeight: 700, boxShadow: viewMode === "BATCHES" ? "0 3px 8px rgba(37,99,235,.18)" : "none", cursor: "pointer", transition: "all 160ms ease" }}
                            >
                                My Batches
                            </button>
                            <button
                                type="button"
                                className={viewMode === "SCHEDULE" ? "active" : ""}
                                onClick={() => setViewMode("SCHEDULE")}
                                style={{ padding: "10px 18px", borderRadius: "10px", border: `1px solid ${viewMode === "SCHEDULE" ? "#0d9488" : "#99f6e4"}`, background: viewMode === "SCHEDULE" ? "#0d9488" : "#ffffff", color: viewMode === "SCHEDULE" ? "#ffffff" : "#0f766e", fontWeight: 700, boxShadow: viewMode === "SCHEDULE" ? "0 3px 8px rgba(13,148,136,.18)" : "none", cursor: "pointer", transition: "all 160ms ease" }}
                            >
                                Schedule
                            </button>
                        </div>
                    </div>

                    {viewMode === "SCHEDULE" ? (
                        <section className="trainer-schedule-panel">
                            <div className="trainer-schedule-panel-header">
                                <div>
                                    <h3>Training Schedule</h3>
                                </div>
                                <button
                                    className="schedule-refresh-button"
                                    onClick={loadSchedules}
                                    disabled={scheduleLoading}
                                >
                                    {scheduleLoading ? "Refreshing..." : "Refresh"}
                                </button>
                            </div>

                            {scheduleLoading ? (
                                <div className="trainer-schedule-state">Loading schedule...</div>
                            ) : scheduleError ? (
                                <div className="trainer-schedule-state trainer-schedule-error">
                                    {scheduleError}
                                </div>
                            ) : scheduleRows.length === 0 ? (
                                <div className="trainer-schedule-state">
                                    No generated schedule found for this trainer yet.
                                </div>
                            ) : (
                                <>
                                    <div className="trainer-schedule-summary" style={{ gap: "12px" }}>
                                        <div style={{ background: "#fff", border: "1px solid #3b82f6", borderRadius: "10px", boxShadow: "none", padding: "14px 18px" }}>
                                            <span>Total Batches</span>
                                            <strong>{scheduleSummary?.total}</strong>
                                        </div>
                                        <div style={{ background: "#fff", border: "1px solid #ec4899", borderRadius: "10px", boxShadow: "none", padding: "14px 18px" }}>
                                            <span>Schedule Starts</span>
                                            <strong>{formatDate(scheduleSummary?.start)}</strong>
                                        </div>
                                        <div style={{ background: "#fff", border: "1px solid #8b5cf6", borderRadius: "10px", boxShadow: "none", padding: "14px 18px" }}>
                                            <span>Schedule Ends</span>
                                            <strong>{formatDate(scheduleSummary?.end)}</strong>
                                        </div>
                                    </div>

                                    <div className="trainer-schedule-timeline">
                                        {scheduleRows.map((schedule, index) => (
                                            <div
                                                className="trainer-schedule-card"
                                                key={schedule.batchId || `${schedule.scheduleId || "schedule"}-${schedule.sequence}-${index}`}
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "14px",
                                                    padding: "12px 16px",
                                                    marginBottom: "12px",
                                                    borderRadius: "12px",
                                                    border: `1px solid ${["#3b82f6", "#ec4899", "#8b5cf6", "#10b981", "#f97316"][index % 5]}`,
                                                    borderLeft: `5px solid ${["#3b82f6", "#ec4899", "#8b5cf6", "#10b981", "#f97316"][index % 5]}`,
                                                    background: "#ffffff",
                                                    boxShadow: "0 3px 10px rgba(15, 23, 42, 0.04)",
                                                    transition: "transform 180ms ease, box-shadow 180ms ease",
                                                    boxSizing: "border-box",
                                                    width: "100%"
                                                }}
                                            >
                                                <div
                                                    className="trainer-schedule-number"
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        flex: "0 0 46px",
                                                        width: "46px",
                                                        height: "46px",
                                                        borderRadius: "12px",
                                                        background: "#ffffff",
                                                        border: `1px solid ${["#3b82f6", "#ec4899", "#8b5cf6", "#10b981", "#f97316"][index % 5]}`,
                                                        color: ["#1d4ed8", "#be185d", "#6d28d9", "#047857", "#c2410c"][index % 5],
                                                        fontSize: "16px",
                                                        fontWeight: 800,
                                                        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.8)"
                                                    }}
                                                >
                                                    B{schedule.sequence}
                                                </div>
                                                <div className="trainer-schedule-card-main" style={{ flex: 1, minWidth: 0 }}>
                                                    <div className="trainer-schedule-card-top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "10px" }}>
                                                        <div>
                                                            <h4 style={{ margin: 0, color: "#0f172a", fontSize: "16px", fontWeight: 750, lineHeight: 1.35 }}>{schedule.batchName}</h4>
                                                        </div>
                                                        <span
                                                            className="schedule-status-badge"
                                                            style={{ ...getStatusStyle(schedule.status), padding: "5px 10px", borderRadius: "999px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.05em", whiteSpace: "nowrap" }}
                                                        >
                                                            {schedule.status}
                                                        </span>
                                                    </div>

                                                    <div className="trainer-schedule-meta" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: "12px" }}>
                                                        <div style={{ background: "#ffffff", padding: "7px 10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                                                            <span style={{ display: "block", marginBottom: "3px", color: "#64748b", fontSize: "10px", fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase" }}>Start</span>
                                                            <strong style={{ color: "#334155", fontSize: "12px" }}>{formatDate(schedule.startDate)}</strong>
                                                        </div>
                                                        <div style={{ background: "#ffffff", padding: "7px 10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                                                            <span style={{ display: "block", marginBottom: "3px", color: "#64748b", fontSize: "10px", fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase" }}>End</span>
                                                            <strong style={{ color: "#334155", fontSize: "12px" }}>{formatDate(schedule.endDate)}</strong>
                                                        </div>
                                                        <div style={{ background: "#ffffff", padding: "7px 10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                                                            <span style={{ display: "block", marginBottom: "3px", color: "#64748b", fontSize: "10px", fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase" }}>Duration</span>
                                                            <strong style={{ color: "#334155", fontSize: "12px" }}>{schedule.weeks ? `${schedule.weeks} weeks` : "-"}</strong>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </section>
                    ) : loading ? (
                        <div className="trainer-batches-loading">Loading...</div>
                    ) : (
                        <div className="table-responsive-wrapper">
                            <div className="trainer-batches-toolbar">
                                <input
                                    className="trainer-search-input"
                                    type="text"
                                    placeholder="Search Batch..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />

                                <select
                                    className="trainer-select-filter"
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    style={{
                                        ...statusFilterStyles[statusFilter],
                                        borderRadius: "10px",
                                        fontWeight: 700,
                                        padding: "10px 14px",
                                        outline: "none"
                                    }}
                                >
                                    <option value="ALL" style={{ background: "#f8fafc", color: "#334155" }}>All Status</option>
                                    <option value="UPCOMING" style={{ background: "#eff6ff", color: "#1d4ed8" }}>Upcoming</option>
                                    <option value="ONGOING" style={{ background: "#ecfdf5", color: "#047857" }}>Ongoing</option>
                                    {!HIDE_COMPLETED_BATCHES && (
                                        <option value="COMPLETED" style={{ background: "#f5f3ff", color: "#6d28d9" }}>Completed</option>
                                    )}
                                </select>
                            </div>

                            <table className="trainer-batches-table">
                                <thead>
                                <tr>
                                    {[
                                        "Batch Name",
                                        "Attendance",
                                        "Start Date",
                                        "End Date",
                                        "Status",
                                        "Active / Enrolled",
                                        "Course Completed",
                                        "Placed",
                                        "Dropped"
                                    ].map((head) => (
                                        <th key={head}>{head}</th>
                                    ))}
                                </tr>
                                </thead>
                                <tbody>
                                {filteredBatches.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="trainer-table-empty">No batches assigned yet</td>
                                    </tr>
                                ) : (
                                    filteredBatches.map((batch, index) => (
                                        <tr key={batch.batchId || index} style={{ borderBottom: "1px solid #dbeafe", borderLeft: `4px solid ${["#3b82f6", "#ec4899", "#8b5cf6", "#10b981", "#f97316"][index % 5]}`, background: "#ffffff" }}>
                                            <td className="col-batch-name" style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderLeft: `4px solid ${["#3b82f6", "#ec4899", "#8b5cf6", "#10b981", "#f97316"][index % 5]}` }}>{batch.batchName || "-"}</td>
                                            <td style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}` }}><button type="button" onClick={() => loadStudents(batch.batchId, "ENROLLED")} style={{ border: "1px solid #bfdbfe", borderRadius: 8, padding: "7px 12px", background: "#eff6ff", color: "#1d4ed8", fontWeight: 700, cursor: "pointer" }}>Attendance</button></td>
                                            <td className="col-date" style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}` }}>{formatDate(batch.startDate)}</td>
                                            <td className="col-date" style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}` }}>{formatDate(batch.endDate)}</td>
                                            <td style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}` }}>
                                                    <span className="status-badge" style={getStatusStyle(batch.batchStatus)}>
                                                        {batch.batchStatus || "-"}
                                                    </span>
                                            </td>
                                            <td className="col-count" style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}` }}>
                                                    <span className="count-pill count-enrolled" onClick={() => loadStudents(batch.batchId, "ENROLLED")}>
                                                        {batch.enrolledStudentCount ?? 0}
                                                    </span>
                                            </td>
                                            <td className="col-count" style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}` }}>
                                                    <span className="count-pill count-graduated" onClick={() => loadStudents(batch.batchId, "GRADUATED")}>
                                                        {batch.graduatedStudentCount ?? 0}
                                                    </span>
                                            </td>
                                            {/* Added by Shweta - 2026-11-05 */}
                                            <td className="col-count">
    <span
        className="count-pill"
        onClick={() => loadStudents(batch.batchId, "PLACED")}
        style={{
            cursor: "pointer",
            background: "#ecfdf5",
            color: "#047857"
        }}
    >
        {batch.placedStudentCount ?? 0}
    </span>
                                            </td>
                                            <td className="col-count" style={{ borderTop: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderBottom: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}`, borderRight: `1px solid ${["#93c5fd", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#fdba74"][index % 5]}` }}>
                                                    <span className="count-pill count-dropped" onClick={() => loadStudents(batch.batchId, "DROPPED")}>
                                                        {batch.droppedStudentCount ?? 0}
                                                    </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <StudentListModal
                open={showStudentModal}
                onClose={() => setShowStudentModal(false)}
                students={students}
                title={modalTitle}
                onStudentClick={openAttendanceHistory}
                onDropStudent={handleDropStudent}
            />

            {attendanceHistoryStudent && (
                <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(15,23,42,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
                    <div style={{ background: "#fff", borderRadius: 12, width: "min(900px, 96vw)", maxHeight: "85vh", overflow: "auto", padding: 24 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                            <div><h2 style={{ margin: 0 }}>Attendance History</h2><p style={{ margin: "6px 0 16px", color: "#64748b" }}>{attendanceHistoryStudent.studentName || "Student"}</p></div>
                            <button type="button" onClick={() => setAttendanceHistoryStudent(null)}>Close</button>
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "end", marginBottom: 16 }}>
                            <label>Month<br/><input type="month" value={attendanceHistoryMonth} onChange={(e) => { const value = e.target.value; setAttendanceHistoryMonth(value); if (value) { setAttendanceHistoryYear(value.slice(0, 4)); setAttendanceHistoryFrom(`${value}-01`); const [year, month] = value.split("-").map(Number); setAttendanceHistoryTo(new Date(year, month, 0).toISOString().slice(0, 10)); } }} /></label>
                            <label>Year<br/><input type="number" min="2000" max="2100" placeholder="YYYY" value={attendanceHistoryYear} onChange={(e) => { const value = e.target.value; setAttendanceHistoryYear(value); setAttendanceHistoryMonth(""); if (/^\d{4}$/.test(value)) { setAttendanceHistoryFrom(`${value}-01-01`); setAttendanceHistoryTo(`${value}-12-31`); } }} style={{ width: 100 }} /></label>
                            <label>From date<br/><input type="date" value={attendanceHistoryFrom} onChange={(e) => { setAttendanceHistoryFrom(e.target.value); setAttendanceHistoryMonth(""); setAttendanceHistoryYear(""); }} /></label>
                            <label>To date<br/><input type="date" value={attendanceHistoryTo} onChange={(e) => { setAttendanceHistoryTo(e.target.value); setAttendanceHistoryMonth(""); setAttendanceHistoryYear(""); }} /></label>
                            <button type="button" onClick={() => fetchAttendanceHistory(attendanceHistoryStudent, attendanceHistoryFrom, attendanceHistoryTo)}>Apply Filter</button>
                            <button type="button" onClick={() => { setAttendanceHistoryFrom(""); setAttendanceHistoryTo(""); setAttendanceHistoryMonth(""); setAttendanceHistoryYear(""); fetchAttendanceHistory(attendanceHistoryStudent, "", ""); }}>All Dates</button>
                        </div>
                        {attendanceHistoryError && <p role="alert" style={{ color: "#b91c1c" }}>{attendanceHistoryError}</p>}
                        {attendanceHistoryLoading ? <p>Loading attendance history...</p> : attendanceHistory.length === 0 ? <p>
                            No attendance records found for the selected period.</p> : (
                            <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Date</th><th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Status</th><th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e2e8f0" }}>Absence Notice</th></tr></thead><tbody>{attendanceHistory.map((record) => <tr key={`${record.studentBatchId}-${record.attendanceDate}`}><td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{record.attendanceDate}</td><td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{record.attendanceStatus}</td><td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>{record.absenceNotice || "—"}</td></tr>)}</tbody></table></div>
                        )}
                    </div>
                </div>
            )}

            <DropStudentModal
                student={selectedDropStudent}
                batchName={batches.find((batch) => batch.batchId === selectedBatch)?.batchName}
                onClose={() => {
                    setShowDropModal(false);
                    setSelectedDropStudent(null);
                }}
                onSuccess={() => {
                    loadStudents(selectedBatch, studentType);
                    loadBatches();
                }}
            />
        </div>
    );
}
