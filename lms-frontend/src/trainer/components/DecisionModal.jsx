
import { useState } from "react";

import { adminDecision } from "../services/dropRequestService";

import "../styles/dropsRequests.css";

function DecisionModal({
  request,
  adminEmployeeId,
  onClose,
  onSuccess,
}) {
  const [approved, setApproved] = useState(true);
  const [decisionReason, setDecisionReason] = useState("");
  const [loading, setLoading] = useState(false);

  // Student Drop Status Master
  // APPROVED = 4
  // REJECTED = 5
  const APPROVED_STATUS_ID = 4;
  const REJECTED_STATUS_ID = 5;

  const handleSubmit = async () => {
    if (!decisionReason.trim()) {
      alert("Decision reason is required.");
      return;
    }

    try {
      setLoading(true);

      await adminDecision(
        request.dropRequestId,
        adminEmployeeId,
        {
          approved,
          dropStatusId: approved
            ? APPROVED_STATUS_ID
            : REJECTED_STATUS_ID,
          reviewRemarks: decisionReason.trim(),
        }
      );

      alert("Decision submitted successfully.");

      onSuccess();
      onClose();

    } catch (error) {
      console.error("Admin decision error:", error);

      const message =
        error?.response?.data?.message ||
        "Failed to submit decision.";

      alert(message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">

        <h2>Final Decision</h2>

        <div className="drop-request-details">

          <p>
            <strong>Student:</strong>{" "}
            {request.studentName || "-"}
          </p>

          <p>
            <strong>Batch:</strong>{" "}
            {request.batchCode || "-"}
          </p>

          <p>
            <strong>Trainer:</strong>{" "}
            {request.requestedByName || "-"}
          </p>

          <p>
            <strong>Trainer's Initial Reason:</strong>{" "}
            {request.dropReason || "-"}
          </p>

          <p>
            <strong>Counsellor Recommendation:</strong>{" "}
            {request.recommendation || "-"}
          </p>

          <p>
            <strong>Counsellor's Review / Actual Reason:</strong>{" "}
            {request.reviewRemarks || "-"}
          </p>

        </div>

        <hr />

        <h3>Admin Final Decision</h3>

        <div className="decision-options">

          <label>
            <input
              type="radio"
              name="decision"
              checked={approved}
              onChange={() => setApproved(true)}
            />

            Approve Drop
          </label>

          <label style={{ marginLeft: "20px" }}>
            <input
              type="radio"
              name="decision"
              checked={!approved}
              onChange={() => setApproved(false)}
            />

            Reject Drop
          </label>

        </div>

        <br />

        <textarea
          rows={5}
          placeholder="Enter admin decision remarks..."
          value={decisionReason}
          onChange={(e) =>
            setDecisionReason(e.target.value)
          }
        />

        <div className="modal-actions">

          <button
            type="button"
            className="cancel-btn"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="button"
            className="save-btn"
            disabled={loading}
            onClick={handleSubmit}
          >
            {loading
              ? "Submitting..."
              : "Submit Decision"}
          </button>

        </div>

      </div>
    </div>
  );
}

export default DecisionModal;