
import { useCallback, useEffect, useState } from "react";

import DecisionModal from "../components/DecisionModal";
import dropRequestService from "../services/dropRequestService";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/app-theme.css";

function AdminCounsellorReviewedRequestsPage() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [showDecisionModal, setShowDecisionModal] = useState(false);

    const adminEmployeeId = Number(localStorage.getItem("personId"));
    const { showToast } = useToast();

    const loadCounsellorReviewedRequests = useCallback(async () => {
        try {
            setLoading(true);

            const response =
                await dropRequestService.getCounselorCompletedRequests();

            const data = response?.data;
            setRequests(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error(
                "Failed to load counsellor reviewed requests:",
                error
            );

            showToast(
                error?.response?.data?.message ||
                "Failed to load counsellor reviewed drop requests.",
                "error",
                "Loading Failed"
            );
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        loadCounsellorReviewedRequests();
    }, [loadCounsellorReviewedRequests]);

    const openDecisionModal = (request) => {
        setSelectedRequest(request);
        setShowDecisionModal(true);
    };

    const closeDecisionModal = () => {
        setShowDecisionModal(false);
        setSelectedRequest(null);
    };

    const handleDecisionSuccess = async () => {
        closeDecisionModal();
        await loadCounsellorReviewedRequests();
    };

    if (loading) {
        return (
            <div className="page">
                <h2>Counsellor Reviewed Drop Requests</h2>
                <p>Loading requests...</p>
            </div>
        );
    }

    return (
        <div className="page">
            <div className="page-header">
                <h2>Counsellor Reviewed Drop Requests</h2>

                <button
                    type="button"
                    className="save-btn"
                    onClick={loadCounsellorReviewedRequests}
                    disabled={loading}
                >
                    Refresh
                </button>
            </div>

            {requests.length === 0 ? (
                <div className="empty-state">
                    <h3>No Counsellor Reviewed Requests</h3>
                    <p>
                        There are currently no drop requests waiting
                        for your final decision.
                    </p>
                </div>
            ) : (
                <div className="table-container">
                    <table className="drop-request-table">
                        <thead>
                        <tr>
                            <th>Student</th>
                            <th>Batch</th>
                            <th>Trainer</th>
                            <th>Counsellor</th>
                            <th>Counsellor Recommendation</th>
                            <th>Counsellor Remarks / Actual Reason</th>
                            <th>Action</th>
                        </tr>
                        </thead>

                        <tbody>
                        {requests.map((request) => (
                            <tr key={request.dropRequestId}>
                                <td>{request.studentName || "-"}</td>
                                <td>{request.batchCode || "-"}</td>
                                <td>{request.requestedByName || "-"}</td>
                                <td>{request.assignedToName || "-"}</td>

                                <td>
                                        <span
                                            className={
                                                request.recommendation === "APPROVE"
                                                    ? "status-badge approved"
                                                    : request.recommendation === "REJECT"
                                                        ? "status-badge rejected"
                                                        : "status-badge"
                                            }
                                        >
                                            {request.recommendation || "-"}
                                        </span>
                                </td>

                                <td>
                                    {request.reviewRemarks ? (
                                        <span
                                            title={request.reviewRemarks}
                                            style={{
                                                display: "inline-block",
                                                maxWidth: "300px",
                                                whiteSpace: "nowrap",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                            }}
                                        >
                                                {request.reviewRemarks}
                                            </span>
                                    ) : (
                                        "-"
                                    )}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        className="save-btn"
                                        onClick={() =>
                                            openDecisionModal(request)
                                        }
                                    >
                                        View &amp; Decide
                                    </button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showDecisionModal && selectedRequest && (
                <DecisionModal
                    request={selectedRequest}
                    adminEmployeeId={adminEmployeeId}
                    onClose={closeDecisionModal}
                    onSuccess={handleDecisionSuccess}
                />
            )}
        </div>
    );
}

export default AdminCounsellorReviewedRequestsPage;
