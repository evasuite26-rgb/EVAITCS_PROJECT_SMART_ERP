import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import api from "../api/axios";
import SessionIdleManager from "./components/SessionIdleManager";
// Added by Srishti Nigam | 04-Dec-2026 - tells every open tab when a new version of the portal has been deployed.
import AppVersionWatcher from "../shared/components/AppVersionWatcher";
/*
 * ProtectedRoute
 *
 * FIX (SUPER_ADMIN dashboards not opening):
 * React Router re-uses the same <ProtectedRoute> instance when you move from
 * one protected route to another (e.g. /super-admin/select-role -> /admin),
 * because it sits at the same position in the element tree. The old version
 * ran its /auth/me check only once ([] deps) and kept the stale
 * role = "SUPER_ADMIN" in state, so every dashboard bounced straight back to
 * the role selection page.
 *
 * Now the auth check is keyed on the current token + activeRole. Whenever
 * either changes (login, select-role, logout) the check re-runs, and until it
 * finishes for the *current* key we show the loading state instead of using
 * stale data.
 */
function ProtectedRoute({ children, allowedRole }) {
    const location = useLocation();

    const token = localStorage.getItem("token") || "";
    const activeRole = localStorage.getItem("activeRole") || "";
    const sessionKey = `${token}|${activeRole}`;

    const [result, setResult] = useState({
        key: null,
        authenticated: false,
        serverRole: null,
        mustChangePassword: false,
    });

    // Added by Srishti Nigam | 04-Dec-2026 - live sync of the logged-in user's profile / role.
    // Name, designation, roles and password flags used to be read only once at login, so an update made by
    // someone else (e.g. Admin changes a designation or role) stayed invisible until the user logged out.
    // /auth/me is now re-checked quietly every minute and whenever the tab becomes active again.
    const PROFILE_SYNC_INTERVAL_MS = 60 * 1000;

    useEffect(() => {
        let cancelled = false;

        const checkLogin = async (silent) => {
            try {
                const response = await api.get("/auth/me");
                if (cancelled) return;

                const data = response.data || {};
                const mustChange = data.mustChangePassword === true;

                // Keep the cached profile in step with the database.
                const profile = {
                    mustChangePassword: String(mustChange),
                    fullName: data.fullName || "",
                    firstName: data.firstName || "",
                    designation: data.designation || "",
                    userId: data.userId != null ? String(data.userId) : "",
                    personId: data.personId != null ? String(data.personId) : "",
                    availableRoles: Array.isArray(data.roles)
                        ? JSON.stringify(data.roles)
                        : localStorage.getItem("availableRoles") || "",
                };

                let profileChanged = false;

                Object.entries(profile).forEach(([key, value]) => {
                    if (value === "" && key !== "mustChangePassword"
                        && localStorage.getItem(key) == null) {
                        return;
                    }
                    if (localStorage.getItem(key) !== value) {
                        localStorage.setItem(key, value);
                        profileChanged = true;
                    }
                });

                if (profileChanged) {
                    window.dispatchEvent(new Event("profile-updated"));
                }

                // Background re-checks only update state when something really changed (no needless re-render).
                setResult((previous) => {
                    const next = {
                        key: sessionKey,
                        authenticated: true,
                        serverRole: data.role || null,
                        mustChangePassword: mustChange,
                    };

                    return previous.key === next.key
                        && previous.authenticated === next.authenticated
                        && previous.serverRole === next.serverRole
                        && previous.mustChangePassword === next.mustChangePassword
                        ? previous
                        : next;
                });
            } catch (error) {
                if (cancelled) return;

                // A failed background check (network blip, server restart) must never log the person out.
                // A real expired session is already handled by the axios 401 SESSION_EXPIRED interceptor.
                if (silent) return;

                console.error("Authentication check failed:", error);
                setResult({
                    key: sessionKey,
                    authenticated: false,
                    serverRole: null,
                    mustChangePassword: false,
                });
            }
        };

        checkLogin(false);

        const intervalId = window.setInterval(() => {
            if (document.visibilityState === "visible") {
                checkLogin(true);
            }
        }, PROFILE_SYNC_INTERVAL_MS);

        const onVisible = () => {
            if (document.visibilityState === "visible") {
                checkLogin(true);
            }
        };

        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("focus", onVisible);

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("focus", onVisible);
        };
    }, [sessionKey]);

    // Added by Srishti Nigam | 04-Dec-2026 - a role change coming from the server also refreshes the Navbar.
    useEffect(() => {
        window.dispatchEvent(new Event("profile-updated"));
    }, [result.serverRole]);

    // Result belongs to an older token/role -> still loading for the current one.
    if (result.key !== sessionKey) {
        return <div>Loading...</div>;
    }

    if (!result.authenticated) {
        return <Navigate to="/" replace />;
    }

    if (result.mustChangePassword) {
        return <Navigate to="/change-password" replace />;
    }

    // The selected dashboard role (stored only after /auth/select-role returned
    // a new signed token) is authoritative; otherwise use what /auth/me says.
    const role = activeRole || result.serverRole;
    if (role) localStorage.setItem("role", role);

    // SUPER_ADMIN who has not picked a dashboard yet must choose one first.
    if (role === "SUPER_ADMIN" && location.pathname !== "/super-admin/select-role") {
        return <Navigate to="/super-admin/select-role" replace />;
    }

    if (
        allowedRole &&
        !(Array.isArray(allowedRole)
            ? allowedRole.includes(role)
            : role === allowedRole)
    ) {
        return <Navigate to="/" replace />;
    }

    return (
        <>
            <SessionIdleManager />
            <AppVersionWatcher />
            {children}
        </>
    );
}

export default ProtectedRoute;
