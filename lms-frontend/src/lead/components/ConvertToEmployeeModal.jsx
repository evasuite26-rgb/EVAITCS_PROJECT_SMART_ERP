import React, { useEffect, useState } from "react";
import meetingService from "../../shared/services/meetingService";
import { useToast } from "../../shared/components/ToastContext";
import { parseUtcDateTime } from "../../shared/utils/formatDate";

// Same minimum date/time helper used by the existing schedule-meeting form.
const getUtcDateTimeMin = () => new Date().toISOString().slice(0, 16);

/**
 * "Convert to Employee" request.
 * Reuses the existing meeting scheduling flow (Admin participant list,
 * date/time + mode rules, /api/meetings validations). The request and the
 * meeting details go to the Admin, who approves or rejects it from
 * My Meetings.
 */
const ConvertToEmployeeModal = ({ student, onClose, onSuccess }) => {
    const { showToast } = useToast();

    const [participants, setParticipants] = useState([]);
    const [participantPersonId, setParticipantPersonId] = useState("");
    const [scheduledAt, setScheduledAt] = useState("");
    const [meetingMode, setMeetingMode] = useState("");
    const [participantLoading, setParticipantLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const loadAdmins = async () => {
            try {
                setParticipantLoading(true);

                const response = await meetingService.getParticipants("ADMIN");

                setParticipants(
                    Array.isArray(response.data) ? response.data : []
                );
            } catch (error) {
                console.error("Meeting Participants Error:", error);
                setParticipants([]);
                showToast(
                    "Unable to load meeting participants.",
                    "error",
                    "Participants Error"
                );
            } finally {
                setParticipantLoading(false);
            }
        };

        loadAdmins();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSubmit = async () => {
        if (!participantPersonId) {
            showToast(
                "Please select a participant.",
                "error",
                "Participant Required"
            );
            return;
        }

        if (!scheduledAt) {
            showToast(
                "Please select meeting date and time.",
                "error",
                "Date & Time Required"
            );
            return;
        }

        const selectedDateTime = parseUtcDateTime(scheduledAt);

        if (!selectedDateTime || selectedDateTime.getTime() <= Date.now()) {
            showToast(
                "Meeting date and time cannot be in the past. Please select the current or a future date and time.",
                "error",
                "Invalid Meeting Date & Time"
            );
            return;
        }

        if (!meetingMode) {
            showToast(
                "Please select meeting mode.",
                "error",
                "Meeting Mode Required"
            );
            return;
        }

        try {
            setSubmitting(true);

            await meetingService.scheduleEmployeeConversion({
                studentPersonId: student.personId,
                participantType: "ADMIN",
                participantPersonId: Number(participantPersonId),
                scheduledAt,
                meetingMode
            });

            showToast(
                "Conversion request and meeting details sent to Admin for approval.",
                "success",
                "Request Sent"
            );

            onSuccess();
        } catch (error) {
            console.error("Convert To Employee Error:", error);

            const message =
                error?.response?.data?.message ||
                error?.response?.data?.error ||
                "Unable to send conversion request. Please try again.";

            showToast(message, "error", "Conversion Request Failed");
        } finally {
            setSubmitting(false);
        }
    };

    const visibleParticipants = participants.filter((participant) => {
        // Hide Super Admin, same as the existing meeting participant dropdown.
        const name = String(participant?.name || "").trim().toLowerCase();
        return (
            name !== "super administrator" &&
            name !== "super admin" &&
            name !== "super_admin"
        );
    });

    return (
        <div className="convert-modal-overlay" onClick={onClose}>
            <div
                className="convert-modal"
                onClick={(event) => event.stopPropagation()}
            >
                <h5 className="convert-modal-title">Convert to Employee</h5>

                <p className="convert-modal-subtitle">
                    Schedule a meeting with an Admin for{" "}
                    <strong>{student?.studentName || "this student"}</strong>.
                    The request will be sent to the Admin for approval.
                </p>

                <div className="convert-modal-field">
                    <label htmlFor="convertParticipant">Meeting With (Admin)</label>

                    <select
                        id="convertParticipant"
                        value={participantPersonId}
                        onChange={(event) =>
                            setParticipantPersonId(event.target.value)
                        }
                        disabled={participantLoading || submitting}
                    >
                        <option value="">
                            {participantLoading ? "Loading..." : "Select Admin"}
                        </option>

                        {visibleParticipants.map((participant) => (
                            <option
                                key={participant.personId}
                                value={participant.personId}
                            >
                                {participant.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="convert-modal-field">
                    <label htmlFor="convertScheduledAt">Date & Time</label>

                    <input
                        id="convertScheduledAt"
                        type="datetime-local"
                        value={scheduledAt}
                        min={getUtcDateTimeMin()}
                        onChange={(event) => setScheduledAt(event.target.value)}
                        disabled={submitting}
                    />
                </div>

                <div className="convert-modal-field">
                    <label htmlFor="convertMeetingMode">Meeting Mode</label>

                    <select
                        id="convertMeetingMode"
                        value={meetingMode}
                        onChange={(event) => setMeetingMode(event.target.value)}
                        disabled={submitting}
                    >
                        <option value="">-- Select Meeting Mode --</option>
                        <option value="IN_PERSON">In Person</option>
                        <option value="TEAMS">Microsoft Teams</option>
                    </select>
                </div>

                <div className="convert-modal-actions">
                    <button
                        type="button"
                        className="convert-cancel-btn"
                        onClick={onClose}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="convert-submit-btn"
                        onClick={handleSubmit}
                        disabled={submitting || participantLoading}
                    >
                        {submitting ? "Sending..." : "Send for Admin Approval"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConvertToEmployeeModal;
