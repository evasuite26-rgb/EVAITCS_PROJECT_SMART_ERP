import React, { useEffect, useState } from "react";
import NotificationBell from "../../lead/components/NotificationBell";
import EmployeeAttendancePrompt
    from "../../employee/components/EmployeeAttendancePrompt";

// Added by Shweta - 2026-12-04
const employeeAttendanceRoles = [
    "ADMIN",
    "MANAGEMENT",
    "COUNSELLOR",
    "COUNSELLOR_TEAM_LEAD",
    "TEAMLEAD",
    "TEAMSALES",
    "INTERVIEW_COORDINATOR",
    "CANDIDATE_COORDINATOR",
    "PROJECT_COORDINATOR",
    "EXTERNAL_TRAINER"
];

function Navbar() {
    // Added by Srishti Nigam | 04-Dec-2026 - re-read name / role when the live profile sync reports a change.
    const [, setProfileVersion] = useState(0);

    useEffect(() => {
        const onProfileUpdated = () => setProfileVersion((value) => value + 1);

        window.addEventListener("profile-updated", onProfileUpdated);

        return () => window.removeEventListener("profile-updated", onProfileUpdated);
    }, []);

    const role = (
        localStorage.getItem("role") || "USER"
    ).trim().toUpperCase();

    const username =
        localStorage.getItem("fullName") ||
        localStorage.getItem("firstName") ||
        localStorage.getItem("email") ||
        "User";

    const firstName =
        localStorage.getItem("firstName") || username;

    const showNotificationBell = role !== "SUPER_ADMIN";

    return (
        <nav className="navbar">
            {/* LEFT - Welcome Message */}
            <div className="nav-left">
                <h2>
                    Welcome, <span>{firstName}</span>
                </h2>
            </div>

            {/* RIGHT - Notification Bell and Profile */}
            <div className="nav-right">

                {employeeAttendanceRoles.includes(role) && (
                    <EmployeeAttendancePrompt />
                )}
                {/* Show notification bell for authenticated roles */}
                {showNotificationBell && (
                    <NotificationBell />
                )}

                {/* User Profile */}
                <div className="user-card">
                    <div className="user-avatar">
                        {username.charAt(0).toUpperCase()}
                    </div>

                    <div className="user-details">
                        <h4>{username}</h4>
                        <span>{role}</span>
                    </div>
                </div>
            </div>
        </nav>
    );
}

export default Navbar;