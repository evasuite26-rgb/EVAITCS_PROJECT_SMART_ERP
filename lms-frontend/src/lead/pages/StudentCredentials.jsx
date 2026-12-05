import React, {
    useEffect,
    useState
} from "react";
import { formatUtcDate } from "../../shared/utils/formatDate";
import studentCredentialService
    from "../../services/studentCredentialService";

import "../styles/studentCredentials.css";

import {
    useToast
} from "../../shared/components/ToastContext";

const StudentCredentials = () => {

    const [students, setStudents] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [reactivatingPersonId, setReactivatingPersonId] =
        useState(null);

    const { showToast } =
        useToast();

    useEffect(() => {

        loadStudents();

    }, []);

    const loadStudents = async () => {

        try {

            setLoading(true);

            const response =
                await studentCredentialService.getAll();

            setStudents(
                response.data || []
            );

        } catch (error) {

            console.error(
                "Failed to load student credentials:",
                error
            );

            showToast(
                error?.response?.data?.message ||
                "Unable to load student credentials.",
                "error"
            );

        } finally {

            setLoading(false);
        }
    };

    const copyCredentials = async (
        student
    ) => {

        const passwordText =
            student.passwordConfigured
                ? "Password already configured by student."
                : (
                    student.temporaryPassword ||
                    "Not Available"
                );

        const text =
            `Student Name: ${student.studentName}
Username: ${student.username}
Password: ${passwordText}

Invitation Link:
${student.invitationLink || "Not Available"}`;

        try {

            await navigator.clipboard.writeText(
                text
            );

            showToast(
                "Credentials and Invitation Link Copied",
                "success"
            );

        } catch (error) {

            console.error(
                "Copy failed:",
                error
            );

            showToast(
                "Unable to copy credentials.",
                "error"
            );
        }
    };

    const copyInvitationLink = async (
        link
    ) => {

        if (!link) {

            showToast(
                "Invitation Link Not Available",
                "error"
            );

            return;
        }

        try {

            await navigator.clipboard.writeText(
                link
            );

            showToast(
                "Invitation Link Copied",
                "success"
            );

        } catch (error) {

            console.error(
                "Copy invitation link failed:",
                error
            );

            showToast(
                "Unable to copy invitation link.",
                "error"
            );
        }
    };

    // Added by Shweta - 29 September 2026
    const reactivateInvitation = async (
        student
    ) => {

        if (
            !student?.personId ||
            reactivatingPersonId
        ) {
            return;
        }

        try {

            setReactivatingPersonId(
                student.personId
            );

            const response =
                await studentCredentialService
                    .reactivateInvitation(
                        student.personId
                    );

            const updatedStudent =
                response.data;

            setStudents(
                (currentStudents) =>
                    currentStudents.map(
                        (currentStudent) =>
                            currentStudent.personId ===
                            updatedStudent.personId
                                ? updatedStudent
                                : currentStudent
                    )
            );

            showToast(
                "New application link generated successfully.",
                "success"
            );

        } catch (error) {

            console.error(
                "Invitation reactivation failed:",
                error
            );

            showToast(
                error?.response?.data?.message ||
                "Unable to reactivate application link.",
                "error"
            );

        } finally {

            setReactivatingPersonId(
                null
            );
        }
    };


// Added by Shweta - 2026-11-02
    const formatDate = (value) => {
        return formatUtcDate(value);
    };
    if (loading) {

        return (
            <div className="loading-wrapper">
                Loading credentials...
            </div>
        );
    }

    return (

        <div className="container-fluid">

            <div className="card shadow">

                <div className="card-header">

                    <h4 className="mb-0">
                        Student Credentials
                    </h4>
                </div>

                <div className="card-body">

                    <div className="table-responsive">

                        <table className="table-custom">

                            <thead>

                            <tr>

                                <th>
                                    Student Name
                                </th>

                                <th>
                                    Username
                                </th>

                                <th>
                                    Password
                                </th>

                                <th>
                                    Application
                                </th>

                                <th>
                                    Link Status
                                </th>

                                <th>
                                    Link Expiry
                                </th>

                                <th>
                                    Invitation
                                </th>

                                <th>
                                    Action
                                </th>

                            </tr>

                            </thead>

                            <tbody>

                            {students.length === 0 ? (

                                <tr>

                                    <td
                                        colSpan="8"
                                        className="empty-credentials"
                                    >
                                        No pending student
                                        applications found.
                                    </td>

                                </tr>

                            ) : (

                                students.map(
                                    (student) => {

                                        const expired =
                                            Boolean(
                                                student.invitationExpired
                                            );

                                        const reactivating =
                                            reactivatingPersonId ===
                                            student.personId;

                                        return (

                                            <tr
                                                key={
                                                    student.personId
                                                }
                                            >

                                                <td
                                                    style={{
                                                        fontWeight: "600",
                                                        color: "#1e293b"
                                                    }}
                                                >
                                                    {
                                                        student.studentName
                                                    }
                                                </td>

                                                <td>
                                                    {
                                                        student.username
                                                    }
                                                </td>

                                                <td>

                                                    {student.passwordConfigured ? (

                                                        <span className="credential-status configured">
                                                                Password Set
                                                            </span>

                                                    ) : (

                                                        <span className="credential-badge">
                                                                {
                                                                    student.temporaryPassword ||
                                                                    "Not Available"
                                                                }
                                                            </span>

                                                    )}

                                                </td>

                                                <td>

                                                        <span className="stage-badge">
                                                            {
                                                                student.applicationStage
                                                            }
                                                        </span>

                                                </td>

                                                <td>

                                                    {/* Added by Shweta - 2026-10-29 */}
                                                    {student.invitationStatus === "ACCEPTED" ? (
                                                        <span className="invitation-status active">
        Accepted
    </span>
                                                    ) : expired ? (
                                                        <span className="invitation-status expired">
        Expired
    </span>
                                                    ) : student.invitationStatus === "SENT" ? (
                                                        <span className="invitation-status active">
        Active
    </span>
                                                    ) : (
                                                        <span className="invitation-status">
        Not Generated
    </span>
                                                    )}
                                                </td>

                                                <td>

                                                        <span className="expiry-text">
                                                           {formatDate(student.invitationExpiryTime)}
                                                        </span>

                                                </td>

                                                {/* Change 1 — Invitation column */}
                                                {/* Added by Shweta - 2026-10-29 */}
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="btn-copy"
                                                        onClick={() =>
                                                            copyInvitationLink(student.invitationLink)
                                                        }
                                                        disabled={
                                                            expired ||
                                                            !student.invitationLink ||
                                                            student.invitationStatus !== "SENT"
                                                        }
                                                    >
                                                        Copy Link
                                                    </button>
                                                </td>

                                                {/* Change 2 — Action column */}
                                                {/* Added by Shweta - 2026-10-29 */}
                                                <td>
                                                    {student.canReactivate ? (
                                                        <button
                                                            type="button"
                                                            className="btn-reactivate"
                                                            onClick={() =>
                                                                reactivateInvitation(student)
                                                            }
                                                            disabled={reactivating}
                                                        >
                                                            {reactivating
                                                                ? "Generating..."
                                                                : student.invitationStatus === "SENT"
                                                                    ? "Renew Link"
                                                                    : "Generate Link"}
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="btn-copy"
                                                            onClick={() =>
                                                                copyCredentials(student)
                                                            }
                                                        >
                                                            Copy All
                                                        </button>
                                                    )}
                                                </td>

                                            </tr>

                                        );
                                    }
                                )

                            )}

                            </tbody>

                        </table>

                    </div>

                </div>

            </div>

        </div>
    );
};

export default StudentCredentials;