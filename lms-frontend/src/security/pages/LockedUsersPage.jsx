
import React, { useEffect, useState, useCallback } from "react";
import securityService from "../services/securityService";
import LockedUsersTable from "../components/LockedUsersTable";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/security.css";

export default function LockedUsersPage() {
    const { showToast } = useToast();

    const [lockedUsers, setLockedUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // ==============================
    // LOAD LOCKED USERS
    // ==============================
    const loadLockedUsers = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await securityService.getLockedUsers();

            setLockedUsers(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Error loading locked users:", err);

            setError("Unable to load locked users.");
            showToast("Unable to load locked users.", "error");
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    // ==============================
    // PAGE LOAD
    // ==============================
    useEffect(() => {
        loadLockedUsers();
    }, [loadLockedUsers]);

    // ==============================
    // UNLOCK USER
    // ==============================
    const handleUnlock = async (userId) => {
        const confirmUnlock = window.confirm(
            "Unlock this account?"
        );

        if (!confirmUnlock) return;

        try {
            await securityService.unlockUser(userId);

            showToast("User unlocked successfully.", "success");

            await loadLockedUsers();
        } catch (err) {
            console.error("Error unlocking user:", err);

            showToast("Unable to unlock user.", "error");
        }
    };

    // ==============================
    // LOADING
    // ==============================
    if (loading) {
        return (
            <div className="security-page">
                <h2>Security Management</h2>
                <p>Loading Locked Users...</p>
            </div>
        );
    }

    // ==============================
    // ERROR
    // ==============================
    if (error) {
        return (
            <div className="security-page">
                <h2>Security Management</h2>

                <p className="security-error">
                    {error}
                </p>

                <button
                    type="button"
                    className="refresh-btn"
                    onClick={loadLockedUsers}
                >
                    Retry
                </button>
            </div>
        );
    }

    // ==============================
    // PAGE
    // ==============================
    return (
        <div className="locked-users-page">
            <div className="security-page">

                <div className="security-header">
                    <div>
                        <h2>Locked User Accounts</h2>

                        <p>
                            Accounts locked after repeated failed logins
                            or by an administrator security policy.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="refresh-btn"
                        onClick={loadLockedUsers}
                        disabled={loading}
                    >
                        Refresh
                    </button>
                </div>

                <div className="security-summary">
                    <div className="summary-card">
                        <h3>{lockedUsers.length}</h3>
                        <span>Locked Accounts</span>
                    </div>
                </div>

                <LockedUsersTable
                    users={lockedUsers}
                    onUnlock={handleUnlock}
                />

            </div>
        </div>
    );
}
