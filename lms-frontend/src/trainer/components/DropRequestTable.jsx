
import React from "react";
import DropStatusBadge from "./DropStatusBadge";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/dropsRequests.css";
import { formatUtcDateTime } from "../../shared/utils/formatDate";
function DropRequestTable({
                              requests = [],
                              onAction,
                              actionLabel = "View",
                              onRecommend,
                              showRecommend = false,
                          }) {
    const { showToast } = useToast();

    const handleAction = async (request) => {
        try {
            if (typeof onAction !== "function") {
                showToast(
                    "The view action is not configured.",
                    "error",
                    "Action Unavailable"
                );
                return;
            }

            await onAction(request);
        } catch (error) {
            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to process this drop request.",
                "error",
                "Action Failed"
            );
        }
    };

    const handleRecommend = async (request) => {
        if (typeof onRecommend !== "function") {
            showToast(
                "Recommendation action is not configured.",
                "error",
                "Error"
            );
            return;
        }

        try {
            // Parent handler may open the recommendation form.
            // Do not show success toast just because the button was clicked.
            await onRecommend(request);
        } catch (error) {
            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to open the recommendation form.",
                "error",
                "Error"
            );
        }
    };

    return (
        <table className="drop-request-table">
            <thead>
            <tr>
                <th>Student</th>
                <th>Batch</th>
                <th>Trainer</th>
                <th>COUNSELLOR</th>
                <th>Status</th>
                <th>Reason</th>
                <th>Requested On</th>
                <th>Action</th>
            </tr>
            </thead>

            <tbody>
            {requests.length > 0 ? (
                requests.map((request) => (
                    <tr key={request.dropRequestId}>
                        <td>{request.studentName || "-"}</td>

                        <td>{request.batchCode || "-"}</td>

                        <td>{request.requestedByName || "-"}</td>

                        <td>{request.assignedToName || "-"}</td>

                        <td>
                            <DropStatusBadge
                                status={request.dropStatus}
                            />
                        </td>

                        <td>{request.dropReason || "-"}</td>

                        <td>
                          {request.requestedAt
    ? formatUtcDateTime(request.requestedAt)
    : "-"}
                        </td>

                        <td>
                            <button
                                type="button"
                                className="view-btn"
                                onClick={() =>
                                    handleAction(request)
                                }
                            >
                                {actionLabel}
                            </button>

                            {showRecommend &&
                                request.dropStatus ===
                                "COUNSELLOR_ASSIGNED" && (
                                    <button
                                        type="button"
                                        className="save-btn"
                                        style={{ marginLeft: "8px" }}
                                        onClick={() =>
                                            handleRecommend(request)
                                        }
                                    >
                                        Recommend
                                    </button>
                                )}
                        </td>
                    </tr>
                ))
            ) : (
                <tr>
                    <td
                        colSpan={8}
                        style={{
                            textAlign: "center",
                            padding: "20px",
                        }}
                    >
                        No Drop Requests Found
                    </td>
                </tr>
            )}
            </tbody>
        </table>
    );
}

export default DropRequestTable;
