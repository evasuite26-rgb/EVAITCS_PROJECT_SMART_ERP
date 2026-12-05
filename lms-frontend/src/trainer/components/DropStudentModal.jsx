
import React, { useState } from "react";
import dropRequestService from "../services/dropRequestService";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/dropsRequests.css";

function DropStudentModal({
                              student,
                              batchName,
                              onClose,
                              onSuccess,
                          }) {
    const [trainerReason, setTrainerReason] = useState("");
    const [trainerRemarks, setTrainerRemarks] = useState("");
    const [saving, setSaving] = useState(false);
    const { showToast } = useToast();

    const handleSubmit = async () => {
        if (!trainerReason.trim()) {
            showToast(
                "Drop reason is required.",
                "error",
                "Validation Error"
            );
            return;
        }

        if (saving) return;

        try {
            setSaving(true);

            await dropRequestService.createDropRequest(
                student.studentBatchId,
                {
                    dropReason: trainerReason.trim(),
                    trainerRemarks: trainerRemarks.trim(),
                }
            );

            showToast(
                "Drop request submitted successfully.",
                "success",
                "Success"
            );

            onSuccess?.();
            onClose();
        } catch (error) {
            console.error("Drop Request Error:", error);

            const status = error?.response?.status;
            const responseData = error?.response?.data;

            const message =
                responseData?.detail ||
                responseData?.message ||
                (status === 409
                    ? "Already applied for drop request."
                    : "Failed to submit drop request. Please try again.");

            showToast(
                message,
                "error",
                status === 409 ? "Already Applied" : "Submission Failed"
            );
        } finally {
            setSaving(false);
        }
    };

    if (!student) return null;

    return (
        <div className="modal-overlay">
            <div className="drop-modal">
                <h2>Student Drop Request</h2>
                <hr />

                <div className="drop-form">
                    <label>Student</label>
                    <input
                        value={student.studentName || "-"}
                        readOnly
                    />

                    <label>Batch</label>
                    <input
                        value={batchName || "-"}
                        readOnly
                    />

                    <label>Reason *</label>
                    <textarea
                        rows="4"
                        value={trainerReason}
                        onChange={(e) =>
                            setTrainerReason(e.target.value)
                        }
                        disabled={saving}
                    />
                </div>

                <div className="drop-actions">
                    <button
                        type="button"
                        className="save-btn"
                        disabled={saving}
                        onClick={handleSubmit}
                    >
                        {saving ? "Submitting..." : "Submit Request"}
                    </button>

                    <button
                        type="button"
                        className="cancel-btn"
                        onClick={onClose}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DropStudentModal;
