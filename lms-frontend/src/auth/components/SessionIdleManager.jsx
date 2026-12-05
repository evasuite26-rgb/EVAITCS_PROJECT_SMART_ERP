import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
const WARNING_BEFORE_MS = 2 * 60 * 1000;
const HEARTBEAT_INTERVAL_MS = 60 * 1000;
const ACTIVITY_KEY = "erp_last_user_activity";

function clearAuthData() {
    [
        "token",
        "role",
        "activeRole",
        "availableRoles",
        "userId",
        "personId",
        "fullName",
        "firstName",
        "designation",
        "mustChangePassword",
    ].forEach((key) => localStorage.removeItem(key));

    localStorage.removeItem(ACTIVITY_KEY);
}

export default function SessionIdleManager() {
    const navigate = useNavigate();

    const [remainingMs, setRemainingMs] = useState(IDLE_TIMEOUT_MS);
    const [warningVisible, setWarningVisible] = useState(false);

    const lastActivityRef = useRef(Date.now());
    const heartbeatInProgress = useRef(false);
    const loggedOutRef = useRef(false);

    const logout = useCallback(async (callServer = true) => {
        if (loggedOutRef.current) return;

        loggedOutRef.current = true;

        if (callServer) {
            try {
                await api.post("/auth/logout");
            } catch (_) {
                // Server may already have expired the session.
            }
        }

        clearAuthData();
        localStorage.setItem("erp_session_logout", String(Date.now()));

        navigate("/", {
            replace: true,
            state: { sessionExpired: true },
        });
    }, [navigate]);

    const registerActivity = useCallback(() => {
        if (loggedOutRef.current) return;

        const now = Date.now();

        lastActivityRef.current = now;
        localStorage.setItem(ACTIVITY_KEY, String(now));
        setRemainingMs(IDLE_TIMEOUT_MS);
        setWarningVisible(false);
    }, []);

    useEffect(() => {
        const activityEvents = [
            "mousemove",
            "mousedown",
            "keydown",
            "scroll",
            "touchstart",
            "pointerdown",
        ];

        const onActivity = () => registerActivity();

        activityEvents.forEach((eventName) => {
            window.addEventListener(eventName, onActivity, {
                passive: true,
            });
        });

        const storedActivity = Number(localStorage.getItem(ACTIVITY_KEY));

        if (Number.isFinite(storedActivity) && storedActivity > 0) {
            lastActivityRef.current = Math.max(
                lastActivityRef.current,
                storedActivity
            );
        } else {
            registerActivity();
        }

        const onStorage = (event) => {
            if (event.key === ACTIVITY_KEY && event.newValue) {
                const value = Number(event.newValue);

                if (Number.isFinite(value)) {
                    lastActivityRef.current = Math.max(
                        lastActivityRef.current,
                        value
                    );
                }
            }

            if (event.key === "erp_session_logout") {
                clearAuthData();
                navigate("/", { replace: true });
            }
        };

        window.addEventListener("storage", onStorage);

        const timer = window.setInterval(async () => {
            if (loggedOutRef.current) return;

            const now = Date.now();
            const lastActivity = lastActivityRef.current;
            const elapsed = now - lastActivity;
            const remaining = IDLE_TIMEOUT_MS - elapsed;

            setRemainingMs(Math.max(0, remaining));

            if (remaining <= 0) {
                await logout(true);
                return;
            }

            setWarningVisible(remaining <= WARNING_BEFORE_MS);

            // Hidden tabs and inactive users must not generate heartbeats.
            if (
                document.visibilityState === "visible"
                && elapsed <= HEARTBEAT_INTERVAL_MS + 5000
                && !heartbeatInProgress.current
            ) {
                heartbeatInProgress.current = true;

                try {
                    await api.post("/auth/session/heartbeat");
                } catch (error) {
                    if (
                        error.response?.status === 401
                        || error.response?.data?.code === "SESSION_EXPIRED"
                    ) {
                        await logout(false);
                    }
                } finally {
                    heartbeatInProgress.current = false;
                }
            }
        }, HEARTBEAT_INTERVAL_MS);

        return () => {
            window.clearInterval(timer);

            activityEvents.forEach((eventName) => {
                window.removeEventListener(eventName, onActivity);
            });

            window.removeEventListener("storage", onStorage);
        };
    }, [logout, navigate, registerActivity]);

    if (!warningVisible) return null;

    const minutes = Math.floor(remainingMs / 60000);
    const seconds = Math.floor((remainingMs % 60000) / 1000);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-warning-title"
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 99999,
                background: "rgba(15, 23, 42, 0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 20,
            }}
        >
            <div
                style={{
                    width: "100%",
                    maxWidth: 430,
                    background: "#fff",
                    borderRadius: 14,
                    padding: 28,
                    boxShadow: "0 20px 60px rgba(0,0,0,.25)",
                }}
            >
                <h3
                    id="session-warning-title"
                    style={{ marginTop: 0, color: "#102A56" }}
                >
                    Your session is about to expire
                </h3>

                <p style={{ color: "#475569", lineHeight: 1.6 }}>
                    You will be logged out automatically due to inactivity.
                    Continue working to keep your session active.
                </p>

                <p
                    style={{
                        fontSize: 24,
                        fontWeight: 700,
                        color: "#B45309",
                        textAlign: "center",
                    }}
                >
                    {String(minutes).padStart(2, "0")}:
                    {String(seconds).padStart(2, "0")}
                </p>

                <div style={{ display: "flex", gap: 12 }}>
                    <button
                        type="button"
                        onClick={registerActivity}
                        style={{
                            flex: 1,
                            padding: 12,
                            border: 0,
                            borderRadius: 8,
                            background: "#174EA6",
                            color: "#fff",
                            fontWeight: 600,
                            cursor: "pointer",
                        }}
                    >
                        Continue session
                    </button>

                    <button
                        type="button"
                        onClick={() => logout(true)}
                        style={{
                            padding: 12,
                            border: "1px solid #CBD5E1",
                            borderRadius: 8,
                            background: "#fff",
                            color: "#334155",
                            cursor: "pointer",
                        }}
                    >
                        Logout
                    </button>
                </div>
            </div>
        </div>
    );
}