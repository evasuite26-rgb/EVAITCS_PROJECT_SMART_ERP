
import React, { useCallback, useEffect, useState } from "react";

import PageTitle from "../../shared/components/PageTitle";
import DropRequestTable from "../components/DropRequestTable";
import dropRequestService from "../services/dropRequestService";
import { useToast } from "../../shared/components/ToastContext";
import { formatUtcDateTime } from "../../shared/utils/formatDate";
import "../styles/dropsRequests.css";

function TrainerDropRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const { showToast } = useToast();

  const trainerEmployeeId = localStorage.getItem("employeeId");

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);

      if (!trainerEmployeeId) {
        throw new Error("Trainer information not found. Please log in again.");
      }

      const response =
          await dropRequestService.getTrainerRequests(trainerEmployeeId);

      setRequests(
          Array.isArray(response?.data) ? response.data : []
      );
    } catch (error) {
      console.error("Failed to load trainer drop requests:", error);

      showToast(
          error?.response?.data?.message ||
          error?.message ||
          "Unable to load drop requests. Please try again.",
          "error",
          "Loading Failed"
      );
    } finally {
      setLoading(false);
    }
  }, [trainerEmployeeId, showToast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  return (
      <div className="trainer-drop-request-page">
        <PageTitle title="Student Drop Requests" />

        {loading ? (
            <p>Loading drop requests...</p>
        ) : (
            <DropRequestTable
                requests={requests}
                actionLabel="View"
                onAction={(request) => setSelectedRequest(request)}
            />
        )}

        {selectedRequest && (
            <div className="modal-overlay">
              <div className="drop-details-modal">
                <h2>Drop Request Details</h2>
                <hr />

                <p>
                  <strong>Student: </strong>
                  {selectedRequest.studentName || "-"}
                </p>

                <p>
                  <strong>Batch: </strong>
                  {selectedRequest.batchName ||
                      selectedRequest.batchCode ||
                      "-"}
                </p>

                <p>
                  <strong>Trainer: </strong>
                  {selectedRequest.trainerName ||
                      selectedRequest.requestedByName ||
                      "-"}
                </p>

                <p>
                  <strong>COUNSELLOR: </strong>
                  {selectedRequest.COUNSELLORName ||
                      selectedRequest.assignedToName ||
                      "-"}
                </p>

                <p>
                  <strong>Status: </strong>
                  {selectedRequest.status ||
                      selectedRequest.dropStatus ||
                      "-"}
                </p>

                <p>
                  <strong>Trainer Reason: </strong>
                  {selectedRequest.trainerReason ||
                      selectedRequest.dropReason ||
                      "-"}
                </p>

                <p>
                  <strong>COUNSELLOR Recommendation: </strong>
                  {selectedRequest.COUNSELLORRecommendation ||
                      selectedRequest.recommendation ||
                      "-"}
                </p>

                <p>
                  <strong>COUNSELLOR Notes: </strong>
                  {selectedRequest.COUNSELLORNotes ||
                      selectedRequest.reviewRemarks ||
                      "-"}
                </p>

                <p>
                  <strong>Admin Decision: </strong>
                  {selectedRequest.adminDecisionReason || "-"}
                </p>

                <p>
                  <strong>Requested On: </strong>
                {selectedRequest.requestedAt
    ? formatUtcDateTime(selectedRequest.requestedAt)
    : "-"}
                </p>

                <button
                    type="button"
                    className="close-btn"
                    onClick={() => setSelectedRequest(null)}
                >
                  Close
                </button>
              </div>
            </div>
        )}
      </div>
  );
}

export default TrainerDropRequestsPage;
