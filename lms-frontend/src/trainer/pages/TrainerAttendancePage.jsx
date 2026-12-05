import { useEffect, useState } from "react";
import api from "../../api/axios";
import { formatUtcDate } from "../../shared/utils/formatDate";
import "../styles/trainer-attendance.css";

const cutoffPassed = () => {
    const now = new Date();

    return now.getUTCHours() >= 11;
};


const dateLabel = (value) => {
    if (!value) return "-";
    return formatUtcDate(value);
};
export default function TrainerAttendancePage() {
    const [batches, setBatches] = useState([]);
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [historyStudent, setHistoryStudent] = useState(null);
   const [history, setHistory] = useState([]);


const [locked, setLocked] = useState(cutoffPassed());

    const loadBatches = async () => {
        setLoading(true); setError("");
        try {
            const response = await api.get("/api/trainer-attendance/batches");
            setBatches(response.data || []);
        } catch (e) {
            setError(e?.response?.data?.message || "Unable to load your batches.");
        } finally { setLoading(false); }
    };

    const openBatch = async (batch) => {
        setSelectedBatch(batch); setError(""); setNotice(""); setHistoryStudent(null);
        try {
            const response = await api.get(`/api/trainer-attendance/batch/${batch.batchId}/students`);
            setStudents(response.data || []);
        } catch (e) {
            setError(e?.response?.data?.message || "Unable to load students for this batch.");
        }
    };

    const mark = async (student, status, absenceNotice = null) => {
      if (locked) {
    setError("Attendance marking closes at 11:00 AM UTC.");
    return;
}
        setSavingId(student.studentBatchId); setError(""); setNotice("");
        try {
            await api.post("/api/trainer-attendance/mark", {
                studentBatchId: student.studentBatchId,
                attendanceStatus: status,
                absenceNotice
            });
            const response = await api.get(`/api/trainer-attendance/batch/${selectedBatch.batchId}/students`);
            setStudents(response.data || []);
            setNotice(`Attendance saved for ${student.studentName}.`);
        } catch (e) {
            setError(e?.response?.data?.message || "Attendance could not be saved.");
        } finally { setSavingId(null); }
    };

    const openHistory = async (student) => {
        setHistoryStudent(student); setHistory([]);
        try {
            const response = await api.get(`/api/trainer-attendance/student-batch/${student.studentBatchId}/history`);
            setHistory(response.data || []);
        } catch (e) {
            setError(e?.response?.data?.message || "Unable to load attendance history.");
        }
    };


useEffect(() => {
    loadBatches();
}, []);


useEffect(() => {
    const updateCutoffStatus = () => {
        setLocked(cutoffPassed());
    };

    updateCutoffStatus();

    const intervalId = setInterval(updateCutoffStatus, 30 * 1000);

    return () => clearInterval(intervalId);
}, []);

    return (
        <main className="trainer-content attendance-page">
                    <header className="attendance-header">
                        <div>
                            <h1>Student Attendance</h1>
                            <p>Mark daily attendance for students in your assigned batches.</p>
                        </div>
                        <div className={`attendance-cutoff ${locked ? "is-locked" : ""}`}>
                           {locked
    ? "Marking closed · 11:00 AM UTC"
    : "Mark before 11:00 AM UTC"}
                        </div>
                    </header>

                    {error && <div className="attendance-alert error" role="alert">{error}</div>}
                    {notice && <div className="attendance-alert success" role="status">{notice}</div>}

                    {!selectedBatch ? (
                        loading ? <p>Loading your batches…</p> : batches.length === 0 ? (
                            <div className="attendance-empty">No batches are currently assigned to you.</div>
                        ) : (
                            <div className="attendance-batch-grid">
                                {batches.map(batch => (
                                    <article className="attendance-batch-card" key={batch.batchId}>
                                        <span className="attendance-batch-code">{batch.batchCode}</span>
                                        <h2>{batch.batchName}</h2>
                                        <p>{batch.programName || "Training program"}</p>
                                        <div className="attendance-date-range">
                                            {dateLabel(batch.startDate)} – {dateLabel(batch.endDate)}
                                        </div>
                                        <button className="attendance-primary" onClick={() => openBatch(batch)}>Mark Attendance</button>
                                    </article>
                                ))}
                            </div>
                        )
                    ) : (
                        <section className="attendance-roster">
                            <div className="attendance-roster-header">
                                <div>
                                    <button className="attendance-back" onClick={() => { setSelectedBatch(null); setStudents([]); setError(""); setNotice(""); }}>← All batches</button>
                                    <h2>{selectedBatch.batchName}</h2>
                                    <p>{selectedBatch.programName || "Training program"} · Today: {dateLabel(students[0]?.attendanceDate || new Date().toISOString().slice(0, 10))}</p>
                                </div>
                                <button className="attendance-secondary" onClick={() => openBatch(selectedBatch)}>Refresh</button>
                            </div>
                          {locked && (
    <div className="attendance-alert warning">
        The 11:00 AM UTC cutoff has passed. Attendance buttons are disabled.
    </div>
)}{students.length === 0 ? <div className="attendance-empty">No active students found in this batch.</div> : (
                                <div className="attendance-table-wrap">
                                    <table className="attendance-table">
                                        <thead><tr><th>Student</th><th>Today's status</th><th>Mark attendance</th><th>History</th></tr></thead>
                                        <tbody>
                                            {students.map(student => (
                                                <tr key={student.studentBatchId}>
                                                    <td><strong>{student.studentName}</strong><small>Student ID: {student.studentPersonId}</small></td>
                                                    <td>
                                                        {student.attendanceStatus ? <span className={`attendance-status ${student.attendanceStatus.toLowerCase()}`}>{student.attendanceStatus}</span> : <span className="attendance-not-marked">Not marked</span>}
                                                        {student.attendanceStatus === "ABSENT" && <small>{student.absenceNotice === "INFORMED" ? "Informed" : "NOT_INFORMED" === student.absenceNotice ? "Not informed" : ""}</small>}
                                                    </td>
                                                    <td>
                                                        <div className="attendance-actions">
                                                            <button disabled={locked || savingId === student.studentBatchId} className={`attendance-present ${student.attendanceStatus === "PRESENT" ? "selected" : ""}`} onClick={() => mark(student, "PRESENT")}>Present</button>
                                                            <button disabled={locked || savingId === student.studentBatchId} className={`attendance-absent ${student.attendanceStatus === "ABSENT" ? "selected" : ""}`} onClick={() => mark(student, "ABSENT", "INFORMED")}>Absent</button>
                                                        </div>
                                                        {student.attendanceStatus === "ABSENT" && (
                                                            <div className="attendance-actions attendance-notice-actions">
                                                                <button disabled={locked || savingId === student.studentBatchId} className={student.absenceNotice === "INFORMED" ? "selected" : ""} onClick={() => mark(student, "ABSENT", "INFORMED")}>Informed</button>
                                                                <button disabled={locked || savingId === student.studentBatchId} className={student.absenceNotice === "NOT_INFORMED" ? "selected" : ""} onClick={() => mark(student, "ABSENT", "NOT_INFORMED")}>Not Informed</button>
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td><button className="attendance-history-button" onClick={() => openHistory(student)}>View history</button></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            {historyStudent && (
                                <div className="attendance-history-panel">
                                    <div className="attendance-history-heading">
                                        <h3>Attendance history · {historyStudent.studentName}</h3>
                                        <button className="attendance-secondary" onClick={() => setHistoryStudent(null)}>Close</button>
                                    </div>
                                    {history.length === 0 ? <p>No attendance records found.</p> : (
                                        <div className="attendance-table-wrap">
                                            <table className="attendance-table">
                                                <thead><tr><th>Date</th><th>Status</th><th>Absence notice</th></tr></thead>
                                                <tbody>{history.map((item, index) => <tr key={`${item.attendanceDate}-${index}`}><td>{dateLabel(item.attendanceDate)}</td><td><span className={`attendance-status ${(item.attendanceStatus || "").toLowerCase()}`}>{item.attendanceStatus}</span></td><td>{item.absenceNotice === "INFORMED" ? "Informed" : item.absenceNotice === "NOT_INFORMED" ? "Not informed" : "—"}</td></tr>)}</tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}
                        </section>
                    )}
                </main>

    );
}
