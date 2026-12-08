import React, { useState } from "react";
import api from "../../api/axios";

export default function AdminStudentList() {
    const [students, setStudents] = useState([]);
    const [search, setSearch] = useState("");
    const [admissionDate, setAdmissionDate] = useState("");
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    const handleSearch = async () => {
        const keyword = search.trim();

        if (!keyword && !admissionDate) {
            setStudents([]);
            setHasSearched(false);
            return;
        }

        setLoading(true);
        setHasSearched(true);

        try {
            const params = {};

            if (keyword) {
                params.search = keyword;
            }

            if (admissionDate) {
                params.admissionDate = admissionDate;
            }

            const res = await api.get("/admin/students", {
                params
            });

            setStudents(res.data || []);
        } catch (error) {
            console.error("Error fetching enrolled students:", error);
            setStudents([]);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setSearch("");
        setAdmissionDate("");
        setStudents([]);
        setHasSearched(false);
    };

    return (
        <div className="admin-list-container">
            <h2>Enrolled Students</h2>

            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    marginBottom: "24px",
                    flexWrap: "wrap"
                }}
            >
                <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                        width: "360px",
                        height: "36px",
                        boxSizing: "border-box",
                        padding: "0 16px",
                        fontSize: "14px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        outline: "none",
                        backgroundColor: "#ffffff",
                        color: "#334155"
                    }}
                />

                <input
                    type="date"
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                    style={{
                        width: "180px",
                        height: "36px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        fontSize: "14px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        outline: "none",
                        backgroundColor: "#ffffff",
                        color: "#334155",
                        cursor: "pointer"
                    }}
                />

                <button
                    type="button"
                    onClick={handleSearch}
                    style={{
                        height: "36px",
                        padding: "0 24px",
                        border: "1px solid #2563eb",
                        borderRadius: "8px",
                        backgroundColor: "#2563eb",
                        color: "#ffffff",
                        fontSize: "14px",
                        fontWeight: "600",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                        boxSizing: "border-box"
                    }}
                >
                    Search
                </button>

                <button
                    type="button"
                    onClick={handleClear}
                    style={{
                        height: "36px",
                        padding: "0 24px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        backgroundColor: "#ffffff",
                        color: "#334155",
                        fontSize: "14px",
                        fontWeight: "600",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                        boxSizing: "border-box"
                    }}
                >
                    Clear
                </button>
            </div>

            {loading && (
                <div className="loading-container">
                    Searching Enrolled Students...
                </div>
            )}

            {!loading && !hasSearched && (
                <div className="no-student-data">
                    Use the search filters to view enrolled students.
                </div>
            )}

            {!loading && hasSearched && (
                <table className="student-table">
                    <thead>
                    <tr>
                        <th>Person ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Batch</th>
                        <th>Status</th>
                    </tr>
                    </thead>

                    <tbody>
                    {students.length === 0 ? (
                        <tr>
                            <td
                                colSpan="5"
                                className="no-student-data"
                            >
                                No matching student records found.
                            </td>
                        </tr>
                    ) : (
                        students.map(student => (
                            <tr key={student.personId}>
                                <td>
                                    {student.personId}
                                </td>

                                <td>
                                    {student.studentName || "N/A"}
                                </td>

                                <td>
                                    {student.email || "N/A"}
                                </td>

                                <td>
                                    {student.batchName || "Not Assigned"}
                                </td>

                                <td>
                                        <span className="status-badge enrolled">
                                           {student.applicationStage || "ENROLLED"}
                                        </span>
                                </td>
                            </tr>
                        ))
                    )}
                    </tbody>
                </table>
            )}
        </div>
    );
}