import React, { useEffect, useState } from "react";
import studentCredentialService from "../../services/studentCredentialService";
import "../styles/studentCredentials.css";

const StudentCredentials = () => {

    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        loadStudents();
    }, []);


    const loadStudents = async () => {

        try {

            const response =
                await studentCredentialService.getAll();

            setStudents(response.data);

        } catch (error) {

            console.error(error);

        } finally {

            setLoading(false);

        }
    };


    // =====================================================
    // TEMPORARY FIX:
    //
    // Copy Username + Password + Invitation Link together.
    //
    // Counsellor can paste these details manually
    // into Outlook/Gmail and send them to the student.
    // =====================================================
    const copyCredentials = async (student) => {

        const text = `Student Name: ${student.studentName}
Username: ${student.username}
Password: ${student.temporaryPassword}

Invitation Link:
${student.invitationLink || "Not Available"}`;


        try {

            await navigator.clipboard.writeText(text);

            alert(
                "Credentials and Invitation Link Copied"
            );

        } catch (error) {

            console.error(
                "Copy failed:",
                error
            );

            alert("Unable to copy credentials.");

        }
    };


    // =====================================================
    // TEMPORARY FIX:
    //
    // Copy only Invitation Link.
    //
    // Counsellor can copy only the link and manually
    // send it through Outlook/Gmail.
    // =====================================================
    const copyInvitationLink = async (link) => {

        if (!link) {

            alert("Invitation Link Not Available");

            return;

        }


        try {

            await navigator.clipboard.writeText(link);

            alert("Invitation Link Copied");

        } catch (error) {

            console.error(
                "Copy invitation link failed:",
                error
            );

            alert("Unable to copy invitation link.");

        }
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


                    {/* Responsive clean wrapper for table layout */}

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


                                {/* =====================================
                                        TEMPORARY FIX:

                                        Invitation link column added.

                                        Counsellor can copy the existing
                                        invitation link manually.
                                    ===================================== */}

                                <th>
                                    Invitation Link
                                </th>


                                <th
                                    style={{
                                        width: "130px"
                                    }}
                                >
                                    Action
                                </th>


                            </tr>

                            </thead>


                            <tbody>


                            {students.map((student) => (

                                <tr
                                    key={student.personId}
                                >


                                    {/* Student Name */}

                                    <td
                                        style={{
                                            fontWeight: "600",
                                            color: "#1e293b"
                                        }}
                                    >

                                        {student.studentName}

                                    </td>


                                    {/* Username */}

                                    <td>

                                        {student.username}

                                    </td>


                                    {/* Password */}

                                    <td>

                                            <span
                                                className="credential-badge"
                                            >

                                                {
                                                    student.temporaryPassword
                                                }

                                            </span>

                                    </td>


                                    {/* =====================================
                                            TEMPORARY FIX:

                                            Copy only Invitation Link.

                                            The link is generated by backend.
                                        ===================================== */}

                                    <td>

                                        <button

                                            className="btn-copy"

                                            onClick={() =>
                                                copyInvitationLink(
                                                    student.invitationLink
                                                )
                                            }

                                            disabled={
                                                !student.invitationLink
                                            }

                                        >

                                            Copy Link

                                        </button>


                                    </td>


                                    {/* =====================================
                                            TEMPORARY FIX:

                                            Copy all credentials together:

                                            - Student Name
                                            - Username
                                            - Password
                                            - Invitation Link

                                            Counsellor can directly paste
                                            these details into Outlook/Gmail.
                                        ===================================== */}

                                    <td>

                                        <button

                                            className="btn-copy"

                                            onClick={() =>
                                                copyCredentials(student)
                                            }

                                        >

                                            Copy All

                                        </button>


                                    </td>


                                </tr>

                            ))}


                            </tbody>


                        </table>


                    </div>


                </div>


            </div>


        </div>

    );
};


export default StudentCredentials;