import { useCallback, useEffect, useRef, useState } from "react";
import employeeAttendanceService
    from "../services/employeeAttendanceService";

// Added by Shweta - 2026-11-13

const POLL_INTERVAL_MS = 30 * 1000;

function formatDate(value) {
    if (!value) return "—";

    const parts = String(value).split("-");

    if (parts.length !== 3) return value;

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatTime(value) {
    if (!value) return "—";

    const timePart = String(value).split("T")[1];

    if (!timePart) return "—";

    const [hours, minutes] = timePart.split(":");
    const date = new Date();

    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });
}

function EmployeeAttendancePrompt() {
    const [attendance, setAttendance] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [marking, setMarking] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const mountedRef = useRef(false);
    const requestInProgressRef = useRef(false);

    const loadAttendance = useCallback(async () => {
        if (requestInProgressRef.current) return;

        requestInProgressRef.current = true;

        try {
            const response =
                await employeeAttendanceService.getMyAttendance();

            const data = response?.data;

            if (
                !data ||
                typeof data !== "object" ||
                !data.attendanceDate
            ) {
                throw new Error("Invalid attendance response.");
            }

            if (!mountedRef.current) return;

            setAttendance(data);
            setErrorMessage("");

            // Mandatory popup: it cannot be dismissed while
            // attendance is pending and the marking window is open.
            if (
                data.canMark === true &&
                data.attendanceStatus === "PENDING"
            ) {
                setModalOpen(true);
            } else {
                // Automatically disappear after PRESENT,
                // ABSENT, or when the marking window closes.
                setModalOpen(false);
            }

        } catch (error) {
            if (!mountedRef.current) return;

            const status = error?.response?.status;

            // Accounts without an active employee profile
            // are not eligible for this feature.
            if (![401, 403, 404].includes(status)) {
                console.error(
                    "Unable to load employee attendance.",
                    error
                );
            }
        } finally {
            requestInProgressRef.current = false;
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;

        loadAttendance();

        const intervalId = window.setInterval(() => {
            loadAttendance();
        }, POLL_INTERVAL_MS);

        const handleRefresh = () => {
            if (document.visibilityState === "visible") {
                loadAttendance();
            }
        };

        window.addEventListener("focus", handleRefresh);

        document.addEventListener(
            "visibilitychange",
            handleRefresh
        );

        return () => {
            mountedRef.current = false;

            window.clearInterval(intervalId);

            window.removeEventListener(
                "focus",
                handleRefresh
            );

            document.removeEventListener(
                "visibilitychange",
                handleRefresh
            );
        };
    }, [loadAttendance]);

    const handleMarkPresent = async () => {
        if (
            marking ||
            !attendance?.canMark ||
            attendance?.attendanceStatus !== "PENDING"
        ) {
            return;
        }

        setMarking(true);
        setErrorMessage("");

        try {
            await employeeAttendanceService.markPresent();

            // Refresh authoritative attendance status.
            await loadAttendance();

        } catch (error) {
            const status = error?.response?.status;

            const message =
                error?.response?.data?.message ||
                error?.response?.data?.error ||
                "Unable to mark attendance. Please try again.";

            if (mountedRef.current) {
                setErrorMessage(message);
            }

            if (status === 409 || status === 403) {
                await loadAttendance();
            }
        } finally {
            if (mountedRef.current) {
                setMarking(false);
            }
        }
    };

    const canMark = attendance?.canMark === true;

    const isProjectCoordinator =
        attendance?.projectCoordinator === true;

    return (
        <>
            <style>{`
                .employee-attendance-nav {
                    display: flex;
                    align-items: center;
                    margin-right: 14px;
                }

                .employee-attendance-nav-button {
                    display: inline-flex;
                    align-items: center;
                    gap: 9px;
                    border: 1px solid #d8e7df;
                    border-radius: 9px;
                    padding: 9px 15px;
                    background: #f0f8f3;
                    color: #176b43;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .employee-attendance-nav-dot {
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    background: #23965d;
                }

                .employee-attendance-nav-status {
                    display: inline-flex;
                    align-items: center;
                    border-radius: 8px;
                    padding: 8px 13px;
                    font-size: 12px;
                    font-weight: 700;
                }

                .employee-attendance-nav-status--present {
                    color: #176b43;
                    background: #eaf6ee;
                }

                .employee-attendance-nav-status--absent {
                    color: #a52e35;
                    background: #fff0f0;
                }

                .employee-attendance-overlay {
                    position: fixed;
                    inset: 0;
                    z-index: 10000;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                    background: rgba(15, 23, 42, .66);
                    backdrop-filter: blur(7px);
                    -webkit-backdrop-filter: blur(7px);
                }

                .employee-attendance-modal {
                    width: 100%;
                    max-width: 450px;
                    overflow: hidden;
                    border: 1px solid #e8edf2;
                    border-radius: 18px;
                    background: #ffffff;
                    box-shadow: 0 28px 90px rgba(0, 0, 0, .24);
                    animation: attendanceModalEnter .25s ease-out;
                }

                .employee-attendance-top {
                    height: 3px;
                  
                }

                .employee-attendance-content {
                    padding: 30px;
                }

                .employee-attendance-heading {
                    margin-bottom: 25px;
                }

                .employee-attendance-eyebrow {
                    display: inline-block;
                    margin-bottom: 11px;
                    color: #198052;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.7px;
                    text-transform: uppercase;
                }

                .employee-attendance-content h2 {
                    margin: 0 0 10px;
                    color: #172b24;
                    font-size: 25px;
                    font-weight: 750;
                    letter-spacing: -.7px;
                    line-height: 1.3;
                }

                .employee-attendance-description {
                    margin: 0;
                    color: #64748b;
                    font-size: 13px;
                    line-height: 1.7;
                }

                .employee-attendance-date-card {
                    margin-bottom: 18px;
                    border: 1px solid #e4eee8;
                    border-radius: 12px;
                    padding: 16px 18px;
                    background: #f7fbf8;
                }

                .employee-attendance-date-label {
                    display: block;
                    margin-bottom: 7px;
                    color: #718078;
                    font-size: 11px;
                    font-weight: 600;
                }

                .employee-attendance-date-value {
                    color: #1b4431;
                    font-size: 21px;
                    font-weight: 750;
                    letter-spacing: -.3px;
                }

                .employee-attendance-details {
                    display: grid;
                    gap: 0;
                    border: 1px solid #edf0f2;
                    border-radius: 12px;
                    overflow: hidden;
                }

                .employee-attendance-detail-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 14px 15px;
                    background: #ffffff;
                }

                .employee-attendance-detail-row + 
                .employee-attendance-detail-row {
                    border-top: 1px solid #edf0f2;
                }

                .employee-attendance-detail-label {
                    color: #64748b;
                    font-size: 12px;
                }

                .employee-attendance-detail-value {
                    color: #263b30;
                    font-size: 12px;
                    font-weight: 700;
                    text-align: right;
                }

                .employee-attendance-trainer-note {
                    margin-top: 15px;
                    border: 1px solid #dcebe3;
                    border-radius: 10px;
                    padding: 12px 14px;
                    background: #f3faf6;
                    color: #32664b;
                    font-size: 12px;
                    line-height: 1.6;
                }

                .employee-attendance-error {
                    margin-top: 15px;
                    border: 1px solid #f4cccc;
                    border-radius: 9px;
                    padding: 12px 14px;
                    background: #fff5f5;
                    color: #b42318;
                    font-size: 12px;
                    line-height: 1.5;
                }

                .employee-attendance-submit {
                    display: flex;
                    width: 100%;
                    align-items: center;
                    justify-content: center;
                    margin-top: 23px;
                    border: 0;
                    border-radius: 10px;
                    padding: 14px 18px;
                    background: #18764b;
                    color: #ffffff;
                    font-size: 14px;
                    font-weight: 750;
                    cursor: pointer;
                    box-shadow: 0 5px 13px rgba(24, 118, 75, .17);
                    transition:
                        background .2s ease,
                        transform .2s ease,
                        box-shadow .2s ease;
                }

                .employee-attendance-submit:hover:not(:disabled) {
                    background: #115f3b;
                    transform: translateY(-1px);
                    box-shadow: 0 7px 17px rgba(24, 118, 75, .23);
                }

                .employee-attendance-submit:disabled {
                    opacity: .65;
                    cursor: not-allowed;
                    transform: none;
                }

                .employee-attendance-footer {
                    margin: 15px 0 0;
                    color: #94a3a0;
                    font-size: 10px;
                    line-height: 1.5;
                    text-align: center;
                }

                @keyframes attendanceModalEnter {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(.98);
                    }

                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                @media(max-width: 480px) {
                    .employee-attendance-content {
                        padding: 23px 20px;
                    }

                    .employee-attendance-content h2 {
                        font-size: 22px;
                    }

                    .employee-attendance-date-value {
                        font-size: 19px;
                    }
                }

                @media(prefers-reduced-motion: reduce) {
                    .employee-attendance-modal {
                        animation: none;
                    }

                    .employee-attendance-submit {
                        transition: none;
                    }
                }
            `}</style>

            <div className="employee-attendance-nav">
                {canMark && (
                    <button
                        type="button"
                        className="employee-attendance-nav-button"
                        aria-label="Attendance pending"
                    >
                        <span className="employee-attendance-nav-dot" />
                        Attendance Pending
                    </button>
                )}


            </div>

            {modalOpen && canMark && (
                <div className="employee-attendance-overlay">
                    <section
                        className="employee-attendance-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="employee-attendance-title"
                        aria-describedby="employee-attendance-description"
                    >
                        <div className="employee-attendance-top" />

                        <div className="employee-attendance-content">
                            <div className="employee-attendance-heading">
                                <span className="employee-attendance-eyebrow">
                                    Employee Attendance
                                </span>

                                <h2 id="employee-attendance-title">
                                    Mark your attendance
                                </h2>

                                <p
                                    id="employee-attendance-description"
                                    className="employee-attendance-description"
                                >
                                    Your attendance is pending.
                                    Please mark yourself present to
                                    complete today's attendance.
                                </p>
                            </div>

                            <div className="employee-attendance-date-card">
                                <span className="employee-attendance-date-label">
                                    Attendance Date
                                </span>

                                <strong className="employee-attendance-date-value">
                                    {formatDate(attendance?.attendanceDate)}
                                </strong>
                            </div>

                            <div className="employee-attendance-details">
                                <div className="employee-attendance-detail-row">
                                    <span className="employee-attendance-detail-label">
                                        Attendance Status
                                    </span>

                                    <strong className="employee-attendance-detail-value">
                                        Pending
                                    </strong>
                                </div>

                                <div className="employee-attendance-detail-row">
                                    <span className="employee-attendance-detail-label">
                                        Marking Deadline
                                    </span>

                                    <strong className="employee-attendance-detail-value">
                                        {isProjectCoordinator
                                            ? "No fixed deadline"
                                            : "5:30 PM"}
                                    </strong>
                                </div>
                            </div>

                            {isProjectCoordinator && (
                                <div className="employee-attendance-trainer-note">
                                    Your attendance remains pending until
                                    you mark yourself present.
                                </div>
                            )}

                            {errorMessage && (
                                <div
                                    className="employee-attendance-error"
                                    role="alert"
                                >
                                    {errorMessage}
                                </div>
                            )}

                            <button
                                type="button"
                                className="employee-attendance-submit"
                                onClick={handleMarkPresent}
                                disabled={marking || !canMark}
                            >
                                {marking
                                    ? "Submitting Attendance..."
                                    : "Mark Present"}
                            </button>

                            <p className="employee-attendance-footer">
                                Please complete your daily attendance.
                            </p>
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}

export default EmployeeAttendancePrompt;