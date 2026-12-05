
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    FiUsers,
    FiCheckCircle,
    FiClock,
    FiRefreshCw,
    FiChevronDown,
    FiChevronUp,
    FiAlertCircle,
    FiX
} from "react-icons/fi";
import { formatUtcDate } from "../../shared/utils/formatDate";
import api from "../../api/axios";
import PageTitle from "../../shared/components/PageTitle";
import { useToast } from "../../shared/components/ToastContext";

import "../styles/sales.css";

// Added by Shweta - 2026-10-27
// Admin-controlled batch handover to Sales Team Leads.
// Requires corresponding backend endpoints.

const API = "/api/sales/admin/batch-handover";

const getList = (response) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.items)) return data.items;

    return [];
};

// Added by Shweta - 2026-11-02
const formatDate = (value) => {
    if (!value) return "—";
    return formatUtcDate(String(value).slice(0, 10));
};

const getError = (error) =>
    error?.response?.data?.message ||
    "Unable to complete the request.";

export default function BatchToSalesAssignmentPage() {
    const { showToast } = useToast();

    const [pendingBatches, setPendingBatches] = useState([]);
    const [assignedBatches, setAssignedBatches] = useState([]);
    const [teamLeads, setTeamLeads] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [savingBatchId, setSavingBatchId] = useState(null);

    const [selectedLeads, setSelectedLeads] = useState({});
    const [filterLeadId, setFilterLeadId] = useState("");
    const [expandedBatches, setExpandedBatches] = useState({});
    const [error, setError] = useState("");

    // Added by Shweta - 2026-10-27
    // Custom confirmation modal replaces browser confirmations.
    const [confirmBatch, setConfirmBatch] = useState(null);

    const loadData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);

        try {
            const [pendingResponse, assignedResponse, leadsResponse] =
                await Promise.all([
                    api.get(`${API}/pending`),
                    api.get(`${API}/assigned`),
                    api.get(`${API}/team-leads`)
                ]);

            setPendingBatches(getList(pendingResponse));
            setAssignedBatches(getList(assignedResponse));
            setTeamLeads(getList(leadsResponse));
            setError("");
        } catch (err) {
            setError(getError(err));

            if (silent) {
                showToast(getError(err), "error");
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [showToast]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const sortedPending = useMemo(() => {
        return [...pendingBatches].sort((a, b) => {
            const dateA = String(a.endDate || "");
            const dateB = String(b.endDate || "");

            return (
                dateB.localeCompare(dateA) ||
                Number(b.batchId) - Number(a.batchId)
            );
        });
    }, [pendingBatches]);

    const filteredAssigned = useMemo(() => {
        return assignedBatches
            .filter((batch) =>
                !filterLeadId ||
                String(batch.teamLeadPersonId) ===
                    String(filterLeadId)
            )
            .sort((a, b) =>
                String(b.assignedAt || b.endDate || "")
                    .localeCompare(
                        String(a.assignedAt || a.endDate || "")
                    )
            );
    }, [assignedBatches, filterLeadId]);

    const toggleExpanded = (batchId) => {
        setExpandedBatches((previous) => ({
            ...previous,
            [batchId]: !previous[batchId]
        }));
    };

    // Added by Shweta - 2026-10-27
    // Open one in-app confirmation modal; no browser alerts.
    const assignBatch = (batch) => {
        const teamLeadPersonId = selectedLeads[batch.batchId];

        if (!teamLeadPersonId) {
            showToast("Please select a Team Lead.", "error");
            return;
        }

        const lead = teamLeads.find(
            (item) => String(item.personId) === String(teamLeadPersonId)
        );

        setConfirmBatch({
            batchId: batch.batchId,
            batchName: batch.batchName,
            eligibleStudentCount: batch.eligibleStudentCount ?? 0,
            teamLeadPersonId,
            teamLeadName: lead?.fullName || lead?.name || "Team Lead"
        });
    };

    const confirmAssignment = async () => {
        if (!confirmBatch || savingBatchId !== null) return;

        const { batchId, teamLeadPersonId } = confirmBatch;
        setSavingBatchId(batchId);

        try {
            await api.post(`${API}/${batchId}/assign`, null, {
                params: { teamLeadPersonId }
            });
window.dispatchEvent(new Event("notification-read"));
            setConfirmBatch(null);
            showToast("Batch assigned to Team Lead successfully.", "success");

            setSelectedLeads((previous) => {
                const next = { ...previous };
                delete next[batchId];
                return next;
            });

            await loadData(true);
        } catch (err) {
            showToast(getError(err), "error");
        } finally {
            setSavingBatchId(null);
        }
    };

    const renderStudents = (batch) => {
        const students = Array.isArray(batch.students)
            ? batch.students.filter(
                (student) =>
                    String(student.applicationStage || "")
                        .toUpperCase() !== "DROPPED" &&
                    !student.droppedDate
            )
            : [];

        return (
            <div style={{
                padding: "14px",
                background: "#f8fafc",
                borderRadius: "10px",
                marginTop: "12px"
            }}>
                {students.length === 0 ? (
                    <p style={{ margin: 0, color: "#64748b" }}>
                        No student details available.
                    </p>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table className="sales-table">
                            <thead>
                                <tr>
                                    <th>Person ID</th>
                                    <th>Candidate Name</th>
                                    <th>Stage</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map((student) => (
                                    <tr key={student.personId}>
                                        <td>{student.personId}</td>
                                        <td>{student.studentName}</td>
                                        <td>Course Completed</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        );
    };

    return (
         <div className="sales-page sales-batch-admin">
         
           

            {/* Added by Shweta - 2026-10-27: In-app confirmation modal */}
            {confirmBatch && (
                <div
                    className="sales-handover-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && savingBatchId === null) {
                            setConfirmBatch(null);
                        }
                    }}
                >
                    <div
                        className="sales-handover-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="sales-handover-confirm-title"
                        aria-describedby="sales-handover-confirm-description"
                    >
                        <div className="sales-handover-modal-header">
                            <div>
                                <h2 id="sales-handover-confirm-title">Confirm Batch Assignment</h2>
                                <p id="sales-handover-confirm-description">
                                    Review the handover details before proceeding.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="sales-handover-modal-close"
                                aria-label="Close confirmation"
                                disabled={savingBatchId !== null}
                                onClick={() => setConfirmBatch(null)}
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="sales-handover-modal-details">
                            <div><span>Batch</span><strong>{confirmBatch.batchName}</strong></div>
                            <div><span>Team Lead</span><strong>{confirmBatch.teamLeadName}</strong></div>
                            <div>
                                <span>Eligible Candidates</span>
                                <strong>{confirmBatch.eligibleStudentCount}</strong>
                            </div>
                        </div>


                        <div className="sales-handover-modal-actions">
                            <button
                                type="button"
                                className="sales-handover-modal-cancel"
                                disabled={savingBatchId !== null}
                                onClick={() => setConfirmBatch(null)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="sales-primary-btn"
                                disabled={savingBatchId !== null}
                                onClick={confirmAssignment}
                            >
                                {savingBatchId !== null ? "Assigning..." : "Confirm Assignment"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {error && (
                <div role="alert" style={{
                    display: "flex",
                    gap: 10,
                    padding: 16,
                    marginBottom: 20,
                    border: "1px solid #fecaca",
                    borderRadius: 10,
                    color: "#b91c1c",
                    background: "#fef2f2"
                }}>
                    <FiAlertCircle />
                    <span>{error}</span>
                </div>
            )}

            {loading ? (
                <div className="sales-card" style={{ padding: 24 }}>
                    Loading batch assignments...
                </div>
            ) : (
                <>
                    {/* Pending batch assignment */}

                    <section className="sales-card"
                        style={{ marginBottom: 24, padding: 22 }}>

                        <div style={{ marginBottom: 20 }}>
                            <h2 style={{ margin: 0 , fontSize:"20px" }}>
                                Pending Batch Assignment
                            </h2>
                            <p style={{
                                color: "#64748b",
                                marginTop: 6,
                                fontSize:"15px"
                            }}>
                                Completed batches awaiting Admin handover.
                            </p>
                        </div>

                        {sortedPending.length === 0 ? (
                            <div style={{
                                textAlign: "center",
                                padding: "35px 15px",
                                color: "#64748b"
                            }}>
                                <FiCheckCircle size={28} />
                                <p>No batches pending assignment.</p>
                            </div>
                        ) : (
                            <div style={{
                                display: "grid",
                                gap: 14
                            }}>
                                {sortedPending.map((batch) => (
                                    <article
                                        key={batch.batchId}
                                        style={{
                                            border: "1px solid #e2e8f0",
                                            borderRadius: 12,
                                            padding: 18,
                                            background: "#fff"
                                        }}
                                    >
                                        <div style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            gap: 12,
                                            flexWrap: "wrap"
                                        }}>
                                            <div>
                                                <h3 style={{
                                                    margin: "0 0 6px" , fontSize:"16px"
                                                }}>
                                                    {batch.batchName}
                                                </h3>
                                                <span style={{
                                                    color: "#64748b",
                                                    fontSize: 13
                                                }}>
                                                    {batch.batchCode}
                                                </span>
                                            </div>

                                            <span style={{
                                                color: "#92400e",
                                                background: "#fef3c7",
                                                padding: "5px 12px",
                                                borderRadius: 20,
                                                height: "fit-content",
                                                fontSize: 12
                                            }}>
                                                Pending
                                            </span>
                                        </div>

                                        <div style={{
                                            display: "flex",
                                            gap: 22,
                                            flexWrap: "wrap",
                                            marginTop: 16,
                                            marginBottom: 18,
                                            color: "#475569",
                                            fontSize: 13
                                        }}>
                                            <span>
                                                <FiClock /> Completed:{" "}
                                                {formatDate(batch.endDate)}
                                            </span>

                                            <span>
                                                <FiUsers />{" "}
                                                {batch.eligibleStudentCount ?? 0}
                                                {" "}Eligible Students
                                            </span>
                                        </div>

                                        <div style={{
                                            display: "flex",
                                            gap: 12,
                                            alignItems: "end",
                                            flexWrap: "wrap"
                                        }}>
                                            <label style={{
                                                display: "grid",
                                                gap: 7,
                                                flex: "1 1 240px",
                                                fontSize: 13,
                                                fontWeight: 600
                                            }}>
                                                Assign Team Lead

                                                <select
                                                    value={
                                                        selectedLeads[
                                                            batch.batchId
                                                        ] || ""
                                                    }
                                                    onChange={(event) =>
                                                        setSelectedLeads(
                                                            (previous) => ({
                                                                ...previous,
                                                                [batch.batchId]:
                                                                    event.target.value
                                                            })
                                                        )
                                                    }
                                                    style={{
                                                        padding: 11,
                                                        border: "1px solid #cbd5e1",
                                                        borderRadius: 8,
                                                        background: "#fff"
                                                    }}
                                                >
                                                    <option value="">
                                                        Select Team Lead
                                                    </option>

                                                    {teamLeads.map((lead) => (
                                                        <option
                                                            key={lead.personId}
                                                            value={lead.personId}
                                                        >
                                                            {lead.fullName ||
                                                                lead.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>

                                            <button
                                                type="button"
                                                className="sales-primary-btn"
                                                disabled={
                                                    !selectedLeads[batch.batchId] ||
                                                    savingBatchId !== null ||
                                                    Number(
                                                        batch.eligibleStudentCount
                                                    ) <= 0
                                                }
                                                onClick={() =>
                                                    assignBatch(batch)
                                                }
                                            >
                                                {savingBatchId === batch.batchId
                                                    ? "Assigning..."
                                                    : "Assign Batch"}
                                            </button>
                                        </div>

                                        {Array.isArray(batch.students) && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleExpanded(
                                                            batch.batchId
                                                        )
                                                    }
                                                    style={{
                                                        display: "flex",
                                                        gap: 7,
                                                        alignItems: "center",
                                                        marginTop: 16,
                                                        background: "none",
                                                        border: 0,
                                                        color: "#2563eb",
                                                        cursor: "pointer"
                                                    }}
                                                >
                                                    {expandedBatches[
                                                        batch.batchId
                                                    ]
                                                        ? <FiChevronUp />
                                                        : <FiChevronDown />}
                                                    View Eligible Students
                                                </button>

                                                {expandedBatches[
                                                    batch.batchId
                                                ] && renderStudents(batch)}
                                            </>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Assigned batches */}

                    <section className="sales-card" style={{ padding: 22 }}>
                        <div style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "end",
                            gap: 16,
                            flexWrap: "wrap",
                            marginBottom: 20
                        }}>
                            <div>
                                <h2 style={{ margin: 0 , fontSize:"20px"}}>
                                    Assigned Batches
                                </h2>
                                <p style={{
                                    color: "#64748b",
                                    marginTop: 6,
                                    fontSize:"15px"
                                }}>
                                    View completed batches handed over
                                    to each Team Lead.
                                </p>
                            </div>

                            <label style={{
                                display: "grid",
                                gap: 6,
                                minWidth: 230,
                                fontSize: 13,
                                fontWeight: 600
                            }}>
                                Filter by Team Lead

                                <select
                                    value={filterLeadId}
                                    onChange={(event) =>
                                        setFilterLeadId(event.target.value)
                                    }
                                    style={{
                                        padding: 11,
                                        border: "1px solid #cbd5e1",
                                        borderRadius: 8,
                                        background: "#fff"
                                    }}
                                >
                                    <option value="">All Team Leads</option>

                                    {teamLeads.map((lead) => (
                                        <option
                                            key={lead.personId}
                                            value={lead.personId}
                                        >
                                            {lead.fullName || lead.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        {filteredAssigned.length === 0 ? (
                            <div style={{
                                textAlign: "center",
                                padding: 30,
                                color: "#64748b"
                            }}>
                                No assigned batches found.
                            </div>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table className="sales-table">
                                    <thead>
                                        <tr>
                                            <th>Batch</th>
                                            <th>Completion Date</th>
                                            <th>Eligible Students</th>
                                            <th>Assigned Team Lead</th>
                                            <th>Assigned On</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredAssigned.map((batch) => (
                                            <tr key={batch.batchId}>
                                                <td>
                                                    <strong>
                                                        {batch.batchName}
                                                    </strong>
                                                    <div style={{
                                                        fontSize: 12,
                                                        color: "#64748b"
                                                    }}>
                                                        {batch.batchCode}
                                                    </div>
                                                </td>

                                                <td>
                                                    {formatDate(batch.endDate)}
                                                </td>

                                                <td>
                                                    {batch.eligibleStudentCount ?? 0}
                                                </td>

                                                <td>
                                                    {batch.teamLeadName || "—"}
                                                </td>

                                                <td>
                                                    {formatDate(batch.assignedAt)}
                                                </td>

                                                <td>
                                                    <span style={{
                                                        background: "#dcfce7",
                                                        color: "#166534",
                                                        borderRadius: 20,
                                                        padding: "5px 10px",
                                                        fontSize: 12
                                                    }}>
                                                        Assigned
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
