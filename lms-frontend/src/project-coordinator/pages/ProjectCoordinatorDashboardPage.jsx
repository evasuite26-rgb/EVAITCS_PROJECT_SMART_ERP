
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import meetingService from "../../shared/services/meetingService";
import "../styles/project-coordinator-dashboard.css";

// Added by Shweta - 2026-11-28
export default function ProjectCoordinatorDashboardPage() {

    const navigate = useNavigate();

    const [scheduledMeetings, setScheduledMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadMeetings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await meetingService.getMyMeetings("SCHEDULED");

            setScheduledMeetings(
                Array.isArray(response?.data)
                    ? response.data
                    : []
            );

        } catch (err) {
            console.error("Project Coordinator meetings error:", err);

            setScheduledMeetings([]);

            setError(
                err?.response?.data?.message ||
                "Unable to load your scheduled meetings."
            );

        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadMeetings();
    }, [loadMeetings]);

    return (
        <div className="pc-dashboard-page">

          

            {error && (
                <div className="pc-dashboard-error" role="alert">
                    {error}
                </div>
            )}

            <section className="pc-meetings-card">

                <div className="pc-meetings-content">

                    <span className="pc-meetings-label">
                        Scheduled Meetings
                    </span>

                    <h2>
                        {loading
                            ? "Loading meetings..."
                            : (
                                <>
                                    You have{" "}
                                    <strong>
                                        {scheduledMeetings.length}
                                    </strong>{" "}
                                    upcoming meetings
                                </>
                            )
                        }
                    </h2>

                    <p>
                        Review and manage meetings assigned to you.
                    </p>

                </div>

                <button
                    type="button"
                    className="pc-view-meetings-btn"
                    onClick={() =>
                        navigate("/project-coordinator/my-meetings")
                    }
                >
                    View My Meetings
                    <span>→</span>
                </button>

            </section>

            {!loading && !scheduledMeetings.length && !error && (
                <div className="pc-dashboard-empty">
                    <strong>No upcoming meetings</strong>
                    <p>
                        Meetings assigned to you will appear here.
                    </p>
                </div>
            )}

        </div>
    );
}
