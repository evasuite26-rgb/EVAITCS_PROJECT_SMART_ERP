import React, { useEffect, useRef, useState } from "react";

import Sidebar from "../../shared/components/Sidebar";
import Navbar from "../../shared/components/Navbar";
import api from "../../api/axios";
import trainerService from "../services/trainerService";
import DayZeroAssessmentModal from "../components/DayZeroAssessmentModal";
import TrainerCurriculumSection from "../components/TrainerCurriculumSection";
import "../../shared/styles/sidebar.css";
import "../styles/trainers.css";
import "../styles/attendance-modal.css";

import { formatUtcDate } from "../../shared/utils/formatDate";


// NORMAL CLASS TRAINER DASH
function NormalTrainerDashboard() {
    const [dashboard, setDashboard] = useState(null);
    const [batches, setBatches] = useState([]);
    const [assessmentBatches, setAssessmentBatches] = useState([]);
    const [students, setStudents] = useState([]);

    // Complete selected batch object
    const [selectedBatch, setSelectedBatch] = useState(null);

    const [loading, setLoading] = useState(true);
    const [studentsLoading, setStudentsLoading] = useState(false);

    const [selectedStudent, setSelectedStudent] = useState(null);
    const [showDayZeroModal, setShowDayZeroModal] = useState(false);
    const [dayZeroCompletedStudents, setDayZeroCompletedStudents] = useState(new Set());
    const [attendanceMode, setAttendanceMode] = useState(false);
    const [attendanceStudents, setAttendanceStudents] = useState([]);
    const [attendanceRows, setAttendanceRows] = useState({});
    const [attendanceBusyId, setAttendanceBusyId] = useState(null);
    const [attendanceRecordsLoading, setAttendanceRecordsLoading] = useState(false);
    const [attendanceDataLoaded, setAttendanceDataLoaded] = useState(false);
    const autoAttendanceOpenedRef = useRef(false);
    const openAttendanceRef = useRef(null);
    const [pendingAbsentId, setPendingAbsentId] = useState(null);
    const [attendanceError, setAttendanceError] = useState("");
    const [historyStudent, setHistoryStudent] = useState(null);
    const [historyRows, setHistoryRows] = useState([]);
    const [historyFrom, setHistoryFrom] = useState("");
    const [historyTo, setHistoryTo] = useState("");
    const [historyLoading, setHistoryLoading] = useState(false);
    // =====================================================
    // INITIAL LOAD
    // =====================================================

    useEffect(() => {
        loadDashboard();
    }, []);

    const formatEnrollmentNumber = (personId) => {
        if (personId == null) return "—";

        return `ENR${personId}`;
    };
    // =====================================================
    // LOAD DASHBOARD + TRAINER BATCHES
    // =====================================================

    const loadDashboard = async () => {
        try {

            // -------------------------------------------------
            // Trainer Dashboard
            // -------------------------------------------------

            const dashboardRes = await api.get(
                "/api/trainers/dashboard"
            );

            setDashboard(dashboardRes.data);


            // -------------------------------------------------
            // Trainer Assigned Batches
            // -------------------------------------------------

            const batchRes = await api.get(
                "/api/trainer-batches"
            );

            const allBatches = batchRes.data || [];


            // Keep the existing teaching/attendance list unchanged.
            const ongoingBatches = allBatches.filter(
                (batch) =>
                    String(batch.batchStatus || "").trim().toUpperCase() === "ONGOING"
            );
            setBatches(ongoingBatches);

            // Preserve completed batches separately for post-training assessments.
            const completedAssessmentBatches = allBatches.filter(
                (batch) =>
                    String(batch.batchStatus || "").trim().toUpperCase() === "COMPLETED"
            );
            setAssessmentBatches(completedAssessmentBatches);

        } catch (error) {

            console.error(
                "Dashboard Loading Error:",
                error
            );

        } finally {

            setLoading(false);

        }
    };


    // =====================================================
    // LOAD STUDENTS FOR SELECTED BATCH
    // =====================================================

    const loadBatchStudents = async (batchId) => {

        if (!batchId) {
            setStudents([]);
            return;
        }

        try {

            setStudentsLoading(true);

            // Clear previous batch students
            setStudents([]);


            const response = await api.get(
                `/api/trainer-batches/batch/${batchId}/students?type=ENROLLED`
            );


            const loadedStudents = Array.isArray(response.data)
                ? response.data
                : [];

            setStudents(loadedStudents);

            // Keep the button state synchronized with the persisted Day Zero
            // assessment records. This also makes the state survive a refresh
            // or a batch re-selection.
            const statusResults = await Promise.all(
                loadedStudents
                    .filter((student) => student?.studentBatchId != null)
                    .map(async (student) => {
                        try {
                            const assessmentResponse =
                                await trainerService.getDayZeroAssessment(
                                    student.studentBatchId
                                );

                            return {
                                studentBatchId: String(student.studentBatchId),
                                completed: Boolean(assessmentResponse?.data)
                            };
                        } catch (error) {
                            if (error?.response?.status === 404) {
                                return {
                                    studentBatchId: String(student.studentBatchId),
                                    completed: false
                                };
                            }

                            console.error(
                                "Day Zero status loading error:",
                                error
                            );

                            return {
                                studentBatchId: String(student.studentBatchId),
                                completed: false
                            };
                        }
                    })
            );

            setDayZeroCompletedStudents(
                new Set(
                    statusResults
                        .filter((item) => item.completed)
                        .map((item) => item.studentBatchId)
                )
            );
            return loadedStudents;

        } catch (error) {

            console.error(
                "Batch Students Loading Error:",
                error
            );

            setStudents([]);
            return null;

        } finally {

            setStudentsLoading(false);

        }
    };
    const openAttendance = async (batch) => {
        setSelectedBatch(batch);
        setAttendanceMode(true);
        setAttendanceError("");
        setAttendanceStudents([]);
        setAttendanceRows({});
        setAttendanceDataLoaded(false);
        setAttendanceRecordsLoading(true);
        try {
            const response = await api.get(`/api/trainer-attendance/batch/${batch.batchId}/students`);
            const rows = Array.isArray(response.data) ? response.data : [];
            setAttendanceStudents(rows);
            setAttendanceRows(Object.fromEntries(rows.map((row) => [String(row.studentBatchId), row])));
            setAttendanceDataLoaded(true);
        } catch (error) {
            console.error("Attendance list loading error", error);
            setAttendanceError(error?.response?.data?.message || "Could not load attendance records.");
        } finally {
            setAttendanceRecordsLoading(false);
        }
    };

    // Automatically open the existing attendance modal at 11:00 AM IST.
    // If the trainer arrives later, open it as soon as ongoing batches load.
    openAttendanceRef.current = openAttendance;
    useEffect(() => {
        if (autoAttendanceOpenedRef.current || attendanceMode || loading || batches.length === 0) return;

        const now = new Date();
        const indiaNow = new Date(now.getTime() + (5 * 60 + 30) * 60 * 1000);
        const targetIndia = new Date(indiaNow.getTime());
        targetIndia.setUTCHours(11, 0, 0, 0);
        const delay = targetIndia.getTime() - indiaNow.getTime();

        const openAutomatically = async () => {
            if (autoAttendanceOpenedRef.current || attendanceMode) return;
            const firstOngoingBatch = batches.find(
                (batch) => String(batch.batchStatus || "").toUpperCase() === "ONGOING"
            );
            if (!firstOngoingBatch) return;

            // Do not reopen today's popup if there are no eligible students or
            // every currently eligible student already has saved attendance.
            try {
                const response = await api.get(
                    `/api/trainer-attendance/batch/${firstOngoingBatch.batchId}/students`
                );
                const rows = Array.isArray(response.data) ? response.data : null;
                if (rows === null) return; // Keep retrying if the response is invalid.
                const alreadyComplete = rows.length === 0 || rows.every(
                    (student) => Boolean(student?.attendanceStatus)
                );
                if (alreadyComplete) {
                    autoAttendanceOpenedRef.current = true;
                    return;
                }
            } catch (error) {
                // Do not open an empty/unknown popup if the eligibility check failed.
                // Leave the flag unset so the next dashboard render can retry.
                console.error("Could not check today's attendance before auto-opening", error);
                return;
            }

            autoAttendanceOpenedRef.current = true;
            openAttendanceRef.current?.(firstOngoingBatch);
        };

        if (delay <= 0) {
            openAutomatically();
            return undefined;
        }
        const timerId = window.setTimeout(openAutomatically, delay);
        return () => window.clearTimeout(timerId);
    }, [batches, loading, attendanceMode]);

    useEffect(() => {
        if (!attendanceMode || !selectedBatch?.batchId) return undefined;
        let cancelled = false;
        const refreshAttendanceStudents = async () => {
            try {
                const response = await api.get(`/api/trainer-attendance/batch/${selectedBatch.batchId}/students`);
                if (cancelled || !Array.isArray(response.data)) return;
                const rows = response.data;
                setAttendanceStudents(rows);
                setAttendanceRows(previous => {
                    const next = {};
                    rows.forEach(row => {
                        const id = String(row.studentBatchId);
                        next[id] = { ...(previous[id] || {}), ...row };
                    });
                    return next;
                });
                setAttendanceDataLoaded(true);
            } catch (error) {
                // Keep the modal locked if a refresh fails; do not treat missing data as complete.
                console.error("Attendance student refresh error", error);
            }
        };
        const intervalId = window.setInterval(refreshAttendanceStudents, 15000);
        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
        };
    }, [attendanceMode, selectedBatch?.batchId]);

    const attendanceComplete = attendanceDataLoaded
        && !studentsLoading
        && !attendanceRecordsLoading
        && attendanceStudents.length > 0
        && attendanceStudents.every((student) => {
            const saved = attendanceRows[String(student?.studentBatchId)];
            return Boolean(saved?.attendanceStatus);
        });

    // Once today's attendance is complete, close the existing popup and prevent
    // the auto-open effect from showing it again during this dashboard session.
    useEffect(() => {
        if (!attendanceMode || !attendanceDataLoaded) return;
        if (attendanceStudents.length === 0) {
            // No eligible students remain (for example, they were dropped).
            autoAttendanceOpenedRef.current = true;
            setAttendanceMode(false);
            setHistoryStudent(null);
            return;
        }
        if (attendanceComplete) {
            autoAttendanceOpenedRef.current = true;
            setAttendanceMode(false);
            setHistoryStudent(null);
        }
    }, [attendanceMode, attendanceDataLoaded, attendanceStudents, attendanceComplete]);

    const markStudentAttendance = async (student, status, notice = null) => {
        const studentBatchId = student?.studentBatchId;
        if (studentBatchId == null) {
            setAttendanceError("Student enrollment ID is missing. Attendance cannot be saved.");
            return false;
        }
        try {
            setAttendanceBusyId(String(studentBatchId));
            setAttendanceError("");
            const response = await api.post("/api/trainer-attendance/mark", {
                studentBatchId,
                attendanceStatus: status,
                absenceNotice: status === "ABSENT" ? notice : null
            });
            setAttendanceRows(previous => ({ ...previous, [String(studentBatchId)]: response.data }));
            setAttendanceStudents(previous => previous.map(row => String(row.studentBatchId) === String(studentBatchId) ? { ...row, ...response.data } : row));
            return true;
        } catch (error) {
            // A student may be dropped after the attendance list was loaded.
            // Refresh the eligible list so that stale dropped enrollments are removed
            // instead of leaving the trainer stuck on a 400 error for that student.
            if (error?.response?.status === 400) {
                try {
                    const batchId = selectedBatch?.batchId;
                    if (batchId != null) {
                        const refreshResponse = await api.get(
                            `/api/trainer-attendance/batch/${batchId}/students`
                        );
                        if (Array.isArray(refreshResponse.data)) {
                            const rows = refreshResponse.data;
                            setAttendanceStudents(rows);
                            setAttendanceRows(previous => {
                                const next = {};
                                rows.forEach(row => {
                                    const id = String(row.studentBatchId);
                                    next[id] = { ...(previous[id] || {}), ...row };
                                });
                                return next;
                            });
                            setAttendanceDataLoaded(true);
                            const stillEligible = rows.some(
                                row => String(row.studentBatchId) === String(studentBatchId)
                            );
                            if (!stillEligible) {
                                setAttendanceError("");
                                return false;
                            }
                        }
                    }
                } catch (refreshError) {
                    console.error("Could not refresh eligible attendance students", refreshError);
                }
            }
            setAttendanceError(error?.response?.data?.message || "Attendance could not be saved.");
            return false;
        } finally {
            setAttendanceBusyId(null);
        }
    };


    const loadAttendanceHistory = async (student) => {
        if (student?.studentBatchId == null) {
            setAttendanceError("Student enrollment ID is missing.");
            return;
        }

        // Validate custom date range before calling the API
        if (!student?.__clearDates && ((historyFrom && !historyTo) || (!historyFrom && historyTo))) {
            setAttendanceError("Please select both start and end dates.");
            return;
        }

        if (!student?.__clearDates && historyFrom && historyTo && historyFrom > historyTo) {
            setAttendanceError("Start date cannot be after end date.");
            return;
        }

        try {
            setHistoryLoading(true);
            setHistoryStudent(student);
            setAttendanceError("");

            const params = new URLSearchParams();

            if (!student?.__clearDates && historyFrom && historyTo) {
                params.set("from", historyFrom);
                params.set("to", historyTo);
            }

            const suffix = params.toString()
                ? `?${params.toString()}`
                : "";

            const response = await api.get(
                `/api/trainer-attendance/student-batch/${student.studentBatchId}/history${suffix}`
            );

            setHistoryRows(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (error) {
            const data = error?.response?.data;

            setAttendanceError(
                typeof data === "string"
                    ? data.replace(/^400 BAD_REQUEST\s*/, "")
                    : data?.message ||
                    "Could not load attendance history. Please try again."
            );

            setHistoryRows([]);
        } finally {
            setHistoryLoading(false);
        }
    };
    const formatUSPhone = (phone) => {
        if (phone == null || String(phone).trim() === "") {
            return "—";
        }

        const digits = String(phone).replace(/\D/g, "");

        // Remove the leading US country code when present.
        const nationalNumber =
            digits.length === 11 && digits.startsWith("1")
                ? digits.slice(1)
                : digits;

        if (nationalNumber.length === 10) {
            return `${nationalNumber.slice(0, 3)}-${nationalNumber.slice(3, 6)}-${nationalNumber.slice(6)}`;
        }

        // Keep the original value if it doesn't match the expected format.
        return String(phone);
    };

    const handleDayZeroAction = (student) => {
        setSelectedStudent(student);
        setShowDayZeroModal(true);
    };

    const closeDayZeroModal = () => {
        setShowDayZeroModal(false);
        setSelectedStudent(null);
    };

    // =====================================================
    // STATUS BADGE
    // =====================================================

    const getStatusClass = (status) => {

        if (!status) {
            return "badge-default";
        }

        const value = status.toLowerCase();

        if (
            value.includes("active") ||
            value.includes("ongoing") ||
            value.includes("convert")
        ) {
            return "badge-success";
        }

        if (
            value.includes("pending") ||
            value.includes("interest")
        ) {
            return "badge-warning";
        }

        return "badge-default";
    };


    // =====================================================
    // LOADING STATE
    // =====================================================

    if (loading) {

        return (
            <div className="trainer-layout">

                <Sidebar role="TRAINER"/>

                <div className="trainer-main">

                    <Navbar/>

                    <div className="trainer-content">

                        <div className="trainer-loading-container">

                            <div className="trainer-spinner"></div>

                            <p>
                                Loading Dashboard Analytics...
                            </p>

                        </div>

                    </div>

                </div>

            </div>
        );
    }


    // =====================================================
    // MAIN DASHBOARD
    // =====================================================

    return (
        <div className="trainer-layout">

            <Sidebar role="TRAINER"/>


            <div className="trainer-main">

                <Navbar/>


                <div className="trainer-content">


                    {/* =================================================
                        ASSIGNED BATCHES
                    ================================================= */}

                    <div className="dashboard-card-section">

                        <div className="card-header-panel">

                            <h3>
                                Assigned Batches
                            </h3>


                            <span className="count-pill">

                                {batches.length} Batches Total

                            </span>

                        </div>


                        <div className="table-responsive-wrapper">

                            <table className="premium-trainer-table">

                                <thead>

                                <tr>

                                    <th>
                                        Batch Name
                                    </th>

                                    <th>
                                        Start Date
                                    </th>

                                    <th>
                                        Status
                                    </th>

                                    <th>
                                        Enrolled Students
                                    </th>

                                    <th className="text-right">
                                        Action
                                    </th>

                                </tr>

                                </thead>


                                <tbody>

                                {batches.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan="6"
                                            className="table-empty-state"
                                        >
                                            No batches currently assigned
                                            to your profile.
                                        </td>

                                    </tr>

                                ) : (

                                    batches.map((batch) => {

                                        const isSelected =
                                            selectedBatch?.batchId ===
                                            batch.batchId;


                                        return (
                                            <tr
                                                key={batch.batchId}
                                                className={
                                                    isSelected
                                                        ? "row-selected"
                                                        : ""
                                                }
                                            >

                                                {/* Batch Name */}

                                                <td className="font-weight-medium">

                                                    {batch.batchName || "-"}

                                                </td>


                                                {/* Start Date */}

                                                <td>

                                                    {batch.startDate
                                                        ? formatUtcDate(batch.startDate)
                                                        : "-"}
                                                </td>


                                                {/* Status */}

                                                <td>

                                                        <span
                                                            className={`status-badge ${getStatusClass(
                                                                batch.batchStatus
                                                            )}`}
                                                        >
                                                            {batch.batchStatus ||
                                                                "-"}
                                                        </span>

                                                </td>


                                                {/* Enrolled Students */}

                                                <td>

                                                    <div className="strength-indicator">

                                                            <span className="strength-number">

                                                                {batch.currentStrength ??
                                                                    0}

                                                                {" "}
                                                                Students

                                                            </span>

                                                    </div>

                                                </td>


                                                {/* Action */}

                                                <td className="text-right">

                                                    <button
                                                        type="button"
                                                        className={`action-link-btn ${
                                                            isSelected
                                                                ? "btn-active-state"
                                                                : ""
                                                        }`}
                                                        onClick={() => {

                                                            // -----------------------------------------
                                                            // Hide Students
                                                            // -----------------------------------------

                                                            if (isSelected) {

                                                                setSelectedBatch(
                                                                    null
                                                                );

                                                                setStudents(
                                                                    []
                                                                );

                                                                return;
                                                            }


                                                            // -----------------------------------------
                                                            // Select Batch
                                                            // -----------------------------------------

                                                            setSelectedBatch(
                                                                batch
                                                            );


                                                            // -----------------------------------------
                                                            // Load Students
                                                            // -----------------------------------------

                                                            loadBatchStudents(
                                                                batch.batchId
                                                            );

                                                        }}
                                                    >

                                                        {isSelected
                                                            ? "Hide Students"
                                                            : "View Students"}

                                                    </button>
                                                    {String(batch.batchStatus || "").toUpperCase() === "ONGOING" && (
                                                        <button
                                                            type="button"
                                                            className="action-link-btn"
                                                            style={{ marginLeft: 8, background: attendanceMode && selectedBatch?.batchId === batch.batchId ? "#16a34a" : "#eff6ff", color: attendanceMode && selectedBatch?.batchId === batch.batchId ? "#ffffff" : "#1d4ed8", borderColor: attendanceMode && selectedBatch?.batchId === batch.batchId ? "#15803d" : "#bfdbfe" }}
                                                            onClick={() => openAttendance(batch)}
                                                        >Mark Attendance</button>
                                                    )}

                                                </td>

                                            </tr>
                                        );

                                    })

                                )}

                                </tbody>

                            </table>

                        </div>

                    </div>


                    {/* =================================================
                        SELECTED BATCH STUDENTS
                    ================================================= */}

                    {selectedBatch && (

                        <div className="dashboard-card-section dynamic-fade-in">


                            {/* -----------------------------------------
                                STUDENT HEADER
                            ----------------------------------------- */}

                            <div className="card-header-panel match-split">

                                <div className="header-title-block">

                                    <h3>
                                        Students Enrolled
                                    </h3>


                                    <p className="sub-title-context">

                                        <strong>
                                            {selectedBatch.batchName}
                                        </strong>

                                    </p>

                                </div>


                                <span className="count-pill alternate">

                                    {studentsLoading
                                        ? "Loading..."
                                        : `${students.length} Assigned Enrollment`}

                                </span>

                            </div>


                            {/* -----------------------------------------
                                STUDENT TABLE
                            ----------------------------------------- */}

                            <div className="table-responsive-wrapper">

                                <table className="premium-trainer-table">

                                    <thead>

                                    <tr>

                                        <th>
                                            Enrollment No
                                        </th>

                                        <th>
                                            Student Name
                                        </th>

                                        <th>
                                            Email Address
                                        </th>

                                        <th>
                                            Phone Contact
                                        </th>

                                        <th>
                                            Program Mapping
                                        </th>
                                        <th>Action</th>
                                    </tr>

                                    </thead>


                                    <tbody>


                                    {/* =================================
                                            LOADING
                                        ================================= */}

                                    {studentsLoading ? (

                                        <tr>

                                            <td
                                                colSpan="6"
                                                className="table-empty-state"
                                            >

                                                Loading students...

                                            </td>

                                        </tr>

                                    ) : students.length === 0 ? (


                                        /* =================================
                                            NO STUDENTS
                                        ================================= */

                                        <tr>

                                            <td
                                                colSpan="6"
                                                className="table-empty-state"
                                            >

                                                No students assigned to
                                                this batch.

                                            </td>

                                        </tr>

                                    ) : (


                                        /* =================================
                                            STUDENT LIST
                                        ================================= */

                                        students.map(
                                            (student, index) => (

                                                <tr
                                                    key={
                                                        student.studentBatchId ??
                                                        student.studentPersonId ??
                                                        index
                                                    }
                                                >


                                                    {/* Enrollment No */}

                                                    <td className="app-num-highlight">
                                                        {formatEnrollmentNumber(student.studentPersonId)}
                                                    </td>


                                                    {/* Student Name */}

                                                    <td className="font-weight-medium">

                                                        {student.studentName ||
                                                            "—"}

                                                    </td>


                                                    {/* Email */}

                                                    <td className="text-muted-email">

                                                        {student.email ||
                                                            "—"}

                                                    </td>


                                                    {/* Phone */}

                                                    <td>
                                                        {formatUSPhone(student.phone)}
                                                    </td>


                                                    {/* Program */}

                                                    <td>

                                                        {student.programName ||
                                                            "—"}

                                                    </td>
                                                    <td>
                                                        <button
                                                            type="button"
                                                            className="trainer-action-btn"
                                                            onClick={() => handleDayZeroAction(student)}
                                                        >
                                                            {dayZeroCompletedStudents.has(String(student.studentBatchId))
                                                                ? "View Feedback"
                                                                : "Give Feedback"}
                                                        </button>
                                                    </td>

                                                </tr>

                                            )
                                        )

                                    )}

                                    </tbody>

                                </table>

                            </div>

                        </div>

                    )}


                    {attendanceMode && selectedBatch && (
                        <div role="dialog" aria-modal="true" aria-label="Mark attendance" style={{ position: "fixed", inset: 0, zIndex: 12000, background: "rgba(15,23,42,.58)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
                            <div style={{ width: "min(1050px, 98vw)", maxHeight: "90vh", overflow: "auto", background: "#fff", borderRadius: 16, boxShadow: "0 24px 80px rgba(15,23,42,.28)" }}>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "20px 24px", borderBottom: "1px solid #e2e8f0" }}>
                                    <div><h3 style={{ margin: 0, color: "#0f172a" }}>Mark Attendance — {selectedBatch.batchName}</h3><p style={{ margin: "6px 0 0", color: "#64748b" }}>Complete attendance for every eligible student to unlock Close. Only ongoing batches are eligible.</p></div>
                                    <button type="button" disabled={!attendanceComplete} onClick={() => { if (attendanceComplete) { setAttendanceMode(false); setHistoryStudent(null); } }} style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "9px 14px", background: attendanceComplete ? "#fff" : "#e2e8f0", color: attendanceComplete ? "#0f172a" : "#64748b", cursor: attendanceComplete ? "pointer" : "not-allowed", opacity: attendanceComplete ? 1 : 0.75 }} title={attendanceComplete ? "Attendance is complete" : "Mark attendance for every eligible student before closing"}>Close</button>
                                </div>
                                <div style={{ padding: 20 }}>
                                    {attendanceError && <p role="alert" style={{ color: "#b91c1c", padding: 10, background: "#fef2f2", borderRadius: 8 }}>{attendanceError}</p>}
                                    <div style={{ overflowX: "auto" }}><table className="premium-trainer-table" style={{ width: "100%" }}><thead><tr><th>Student</th><th>Attendance status</th><th>History</th></tr></thead><tbody>
                                    {attendanceStudents.length === 0 ? <tr><td colSpan={3} className="attendance-modal-empty">No eligible students found for this batch.</td></tr> : attendanceStudents.map((student) => { const id = String(student.studentBatchId); const saved = attendanceRows[id]; const busy = attendanceBusyId === id; const hasSavedStatus = Boolean(saved?.attendanceStatus); const statusLabel = saved?.attendanceStatus === "PRESENT" ? "Present" : saved?.absenceNotice === "INFORMED" ? "Absent · Informed" : saved?.absenceNotice === "NOT_INFORMED" ? "Absent · Not Informed" : saved?.attendanceStatus === "ABSENT" ? "Absent" : ""; return <tr key={id}><td><strong className="attendance-student-name">{student.studentName || [student.firstName, student.lastName].filter(Boolean).join(" ") || "Student"}</strong></td><td>
                                        <div className="attendance-choice-cell">
                                            {!hasSavedStatus ? (
                                                <div className="attendance-choice-row">
                                                    {pendingAbsentId === id ? (
                                                        <>
                                                            <button type="button" className="attendance-choice attendance-choice-absent"
                                                                    disabled={busy} onClick={() => setPendingAbsentId(null)}>Absent</button>
                                                            <button type="button" className="attendance-choice attendance-choice-informed"
                                                                    disabled={busy} onClick={async () => {
                                                                const ok = await markStudentAttendance(student, "ABSENT", "INFORMED");
                                                                if (ok) setPendingAbsentId(null);
                                                            }}>Informed</button>
                                                            <button type="button" className="attendance-choice attendance-choice-not-informed"
                                                                    disabled={busy} onClick={async () => {
                                                                const ok = await markStudentAttendance(student, "ABSENT", "NOT_INFORMED");
                                                                if (ok) setPendingAbsentId(null);
                                                            }}>Not Informed</button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button type="button" className="attendance-choice attendance-choice-present"
                                                                    disabled={busy} onClick={() => markStudentAttendance(student, "PRESENT")}>Present</button>
                                                            <button type="button" className="attendance-choice attendance-choice-absent"
                                                                    disabled={busy} onClick={() => setPendingAbsentId(id)}>Absent</button>
                                                        </>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="attendance-saved-status-wrap">
                <span className={`attendance-saved-status ${saved.attendanceStatus === "PRESENT" ? "is-present" : saved.absenceNotice === "INFORMED" ? "is-informed" : "is-not-informed"}`}>
                    <span className="attendance-status-check">✓</span>{statusLabel}
                    <span className="attendance-saved-label">Saved</span>
                </span>
                                                </div>
                                            )}
                                            {busy && <span className="attendance-saving"><span className="attendance-spinner" />Saving...</span>}
                                        </div>
                                    </td><td><button type="button" className="attendance-history-action" onClick={() => loadAttendanceHistory(student)}><span aria-hidden="true">↗</span> View History</button></td></tr>; })}
                                    </tbody></table></div>
                                    {historyStudent && <div className="attendance-history-card"><div className="attendance-history-card-heading"><span className="attendance-history-icon">▦</span><div><h4>Attendance history</h4><p>Daily attendance records for {historyStudent.studentName || "this student"}</p></div></div><h4 className="attendance-history-student">History: {historyStudent.studentName || "Student"}</h4><div className="attendance-history-filters"><label>From date<input type="date" value={historyFrom} onChange={(e) => setHistoryFrom(e.target.value)} /></label><label>To date<input type="date" value={historyTo} onChange={(e) => setHistoryTo(e.target.value)} /></label><button type="button" className="attendance-filter-apply" onClick={() => loadAttendanceHistory(historyStudent)}>Apply filter</button><button type="button" className="attendance-filter-clear" onClick={() => { setHistoryFrom(""); setHistoryTo(""); if (historyStudent) loadAttendanceHistory({ ...historyStudent, __clearDates: true }); }}>Clear</button></div>{historyLoading ? <p>Loading history…</p> : historyRows.length === 0 ? <p>No attendance history found.</p> : <div style={{ overflowX: "auto" }}><table className="premium-trainer-table"><thead><tr><th>Date</th><th>Status</th><th>Absence notice</th></tr></thead><tbody>{historyRows.map((row) => <tr key={`${row.studentBatchId}-${row.attendanceDate}`}><td>{row.attendanceDate}</td><td>{row.attendanceStatus}</td><td>{row.absenceNotice || "—"}</td></tr>)}</tbody></table></div>}</div>}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* =================================================
    ASSIGNED BATCHES CURRICULUM
================================================= */}

                    {batches.length > 0 && (
                        <div className="trainer-all-curriculums">
                            {batches.map((batch) => (
                                <TrainerCurriculumSection
                                    key={batch.batchId}
                                    batchId={batch.batchId}
                                />
                            ))}
                        </div>
                    )}

                    {assessmentBatches.length > 0 && (
                        <section className="trainer-all-curriculums">
                            <h2>Completed Batches — Week 11/12 Assessment Access</h2>
                            {assessmentBatches.map((batch) => (
                                <TrainerCurriculumSection
                                    key={`assessment-${batch.batchId}`}
                                    batchId={batch.batchId}
                                    assessmentOnly
                                />
                            ))}
                        </section>
                    )}

                    {showDayZeroModal && selectedStudent && (
                        <DayZeroAssessmentModal
                            student={selectedStudent}
                            onClose={closeDayZeroModal}
                            onSaved={async () => {
                                if (selectedStudent?.studentBatchId != null) {
                                    setDayZeroCompletedStudents((prev) => {
                                        const updated = new Set(prev);
                                        updated.add(String(selectedStudent.studentBatchId));
                                        return updated;
                                    });
                                }

                                if (selectedBatch?.batchId) {
                                    await loadBatchStudents(selectedBatch.batchId);
                                }
                            }}
                        />
                    )}
                </div>

            </div>

        </div>
    );
}
export default function TrainerDashboardPage() {
    return <NormalTrainerDashboard />;
}