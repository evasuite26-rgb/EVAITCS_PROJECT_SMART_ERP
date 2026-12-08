import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import employeeService from "../services/employeeService";
import PageTitle from "../../shared/components/PageTitle";
import "../styles/employee.css";
import { useToast } from "../../shared/components/ToastContext";
function EmployeeDetailsPage() {
    const { personId } = useParams();
    const navigate = useNavigate();

    const [employee, setEmployee] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const { showToast } = useToast();
    useEffect(() => {
        const fetchEmployee = async () => {
            try {
                setLoading(true);
                setError("");

                if (!personId) {
                    setError("Person ID not found.");
                    return;
                }

                const response = await employeeService.getEmployeeById(personId);
                setEmployee(response.data);

                // History is loaded separately so a history API issue never
                // prevents the existing employee details from rendering.
                try {
                    const historyResponse =
                        await employeeService.getEmployeeUpdateHistory(personId);
                    setHistory(Array.isArray(historyResponse.data)
                        ? historyResponse.data
                        : []);
                } catch (historyError) {
                    console.error("Failed to load employee update history:", historyError);
                    setHistory([]);
                }
            } catch (err) {
                console.error("Failed to load employee:", err);
                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    "Failed to load employee details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchEmployee();
    }, [personId]);

    if (loading) {
        return (
            <div className="employee-details-page">
                <div className="page-header-container">
                    <PageTitle title="Employee Details" />
                </div>
                <div className="profile-loading">Loading employee details...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="employee-details-page">
                <div className="page-header-container">
                    <PageTitle title="Employee Details" />
                    <button
                        type="button"
                        className="back-btn-secondary"
                        onClick={() => navigate("/admin/employees")}
                    >
                        ← Back
                    </button>
                </div>
                <div className="profile-error">
                    <h3>Unable to Load Employee</h3>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    if (!employee) {
        return (
            <div className="employee-details-page">
                <div className="page-header-container">
                    <PageTitle title="Employee Details" />
                    <button
                        type="button"
                        className="back-btn-secondary"
                        onClick={() => navigate("/admin/employees")}
                    >
                        ← Back
                    </button>
                </div>
                <div className="profile-empty">No employee information found.</div>
            </div>
        );
    }

    const displayValue = (val) => (val !== null && val !== undefined && String(val).trim() !== "" ? val : "NA");
    const formatDate = (value) => {
        if (!value) return "NA";
        const date = new Date(`${value}T00:00:00`);
        return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
    };
    const formatFileSize = (bytes) => {
        if (bytes === null || bytes === undefined || bytes === "") return "NA";
        const size = Number(bytes);
        if (!Number.isFinite(size) || size < 0) return "NA";
        if (size < 1024) return `${size} B`;
        if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
        return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <div className="employee-details-page">
            {/* PAGE HEADER */}
            <div className="page-header-container">
                <PageTitle title="Employee Details" />
                <button
                    type="button"
                    className="back-btn-secondary"
                    onClick={() => navigate("/admin/employees")}
                >
                    ← Back
                </button>
            </div>

            {/* TOP PROFILE HEADER CARD */}
            <div className="profile-header-card">
                <div className="profile-avatar">
                    {(employee.fullName || employee.firstName || "E").charAt(0).toUpperCase()}
                </div>
                <div className="profile-header-info">
                    <div className="profile-name-row">
                        <h2>{displayValue(employee.fullName)}</h2>
                        <span className="employee-code-badge">
                Code: {displayValue(employee.employeeCode)}
            </span>
                    </div>
                    <p className="profile-designation">{displayValue(employee.designationName)}</p>
                </div>
            </div>

            <div className="details-cards-grid">
                {/* PERSONAL DETAILS */}
                <div className="profile-card">
                    <h3>Personal Details</h3>
                    <div className="profile-info-grid">
                        <div><label>Full Name</label><span>{displayValue(employee.fullName)}</span></div>
                        <div><label>First Name</label><span>{displayValue(employee.firstName)}</span></div>
                        <div><label>Middle Name</label><span>{displayValue(employee.middleName)}</span></div>
                        <div><label>Last Name</label><span>{displayValue(employee.lastName)}</span></div>
                        <div><label>Gender</label><span>{displayValue(employee.gender)}</span></div>
                        <div><label>Birth Year</label><span>{displayValue(employee.birthYear)}</span></div>
                        <div><label>Nationality</label><span>{displayValue(employee.nationality)}</span></div>

                    </div>
                </div>




                {/* CONTACT DETAILS */}
                <div className="profile-card">
                    <h3>Contact Details</h3>

                    <div className="profile-info-grid">

                        {/* PRIMARY EMAIL */}
                        <div>
                            <label>Primary Email</label>
                            <span>
                {displayValue(
                    employee.contacts?.find(
                        contact =>
                            contact.contactTypeName?.toUpperCase() === "PRIMARY_EMAIL"
                    )?.contactValue || employee.email
                )}
            </span>
                        </div>

                        {/* ALTERNATE EMAIL */}
                        <div>
                            <label>Alternate Email</label>
                            <span>
                {displayValue(
                    employee.contacts?.find(
                        contact =>
                            contact.contactTypeName?.toUpperCase() === "ALTERNATE_EMAIL"
                    )?.contactValue
                )}
            </span>
                        </div>

                        {/* PRIMARY PHONE */}
                        <div>
                            <label>Primary Phone</label>
                            <span>
                {displayValue(
                    employee.contacts?.find(
                        contact =>
                            contact.contactTypeName?.toUpperCase() === "PRIMARY_PHONE"
                    )?.contactValue || employee.phone
                )}
            </span>
                        </div>

                        {/* ALTERNATE PHONE */}
                        <div>
                            <label>Alternate Phone</label>
                            <span>
                {displayValue(
                    employee.contacts?.find(
                        contact =>
                            contact.contactTypeName?.toUpperCase() === "ALTERNATE_PHONE"
                    )?.contactValue
                )}
            </span>
                        </div>

                    </div>
                </div>

                {/* ORGANIZATION & EMPLOYEE DETAILS */}
                <div className="profile-card">
                    <h3>Organization & Employment</h3>
                    <div className="profile-info-grid">
                        <div><label>Person ID</label><span>{displayValue(employee.personId)}</span></div>
                        <div><label>Employee Code</label><span>{displayValue(employee.employeeCode)}</span></div>
                        <div><label>Company Work Email</label><span>{displayValue(employee.workEmail)}</span></div>
                        <div><label>Department</label><span>{displayValue(employee.departmentName)}</span></div>
                        <div><label>Designation</label><span>{displayValue(employee.designationName)}</span></div>
                        <div><label>Employee Status</label><span>{displayValue(employee.employeeStatus)}</span></div>
                        <div><label>Employment Type</label><span>{displayValue(employee.employmentType)}</span></div>
                        <div><label>Work Mode</label><span>{displayValue(employee.workMode)}</span></div>
                        <div><label>Location</label><span>{displayValue(employee.locationName)}</span></div>
                        <div><label>Joining Date</label><span>{displayValue(employee.joiningDate)}</span></div>
                        <div><label>Probation End Date</label><span>{displayValue(employee.probationEndDate)}</span></div>
                    </div>
                </div>

                {/* ADDRESS DETAILS */}
                {employee.addresses && employee.addresses.length > 0 && (
                    <div className="profile-card">
                        <h3>Address Details</h3>
                        <div className="profile-info-grid">
                            {employee.addresses.map((addr, idx) => (
                                <React.Fragment key={idx}>
                                    <div><label>Type</label><span>{displayValue(addr.addressTypeName)}</span></div>
                                    <div><label>Address Line 1</label><span>{displayValue(addr.addressLine1)}</span></div>
                                    <div><label>City / State</label><span>{`${displayValue(addr.city)}, ${displayValue(addr.state)}`}</span></div>
                                    <div><label>Country / ZIP</label><span>{`${displayValue(addr.country)} - ${displayValue(addr.zipCode)}`}</span></div>
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                )}

                {/* EDUCATION DETAILS */}
                {employee.educations && employee.educations.length > 0 && (
                    <div className="profile-card">
                        <h3>Education Details</h3>
                        <div className="profile-info-grid">
                            {employee.educations.map((edu, idx) => (
                                <React.Fragment key={idx}>
                                    <div><label>Qualification</label><span>{displayValue(edu.qualification)}</span></div>
                                    <div><label>Institute</label><span>{displayValue(edu.instituteName)}</span></div>
                                    <div><label>Field of Study</label><span>{displayValue(edu.fieldOfStudy)}</span></div>
                                    <div><label>Passing Year</label><span>{displayValue(edu.passingYear)}</span></div>
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                )}

                {/* PREVIOUS AND CURRENT WORK EXPERIENCE */}
                <div className="profile-card employee-detail-list-card">
                    <h3>Work Experience ({employee.workExperiences?.length || 0})</h3>
                    {!employee.workExperiences?.length ? (
                        <p className="employee-detail-empty">No previous work experience has been recorded.</p>
                    ) : (
                        <div className="employee-detail-record-list">
                            {employee.workExperiences.map((experience, idx) => (
                                <section className="employee-detail-record" key={experience.experienceId || idx}>
                                    <div className="employee-detail-record-heading">
                                        <h4>{displayValue(experience.designation)}</h4>
                                        <span>{displayValue(experience.companyName)}</span>
                                    </div>
                                    <div className="profile-info-grid">
                                        <div><label>Company</label><span>{displayValue(experience.companyName)}</span></div>
                                        <div><label>Designation / Job Title</label><span>{displayValue(experience.designation)}</span></div>
                                        <div><label>Start Date</label><span>{formatDate(experience.startDate)}</span></div>
                                        <div><label>End Date</label><span>{experience.currentlyWorking ? "Currently Working" : formatDate(experience.endDate)}</span></div>
                                        <div><label>Currently Working</label><span>{experience.currentlyWorking ? "Yes" : "No"}</span></div>
                                        <div><label>Skills Used</label><span>{displayValue(experience.skillsUsed)}</span></div>
                                        <div className="employee-detail-wide-field"><label>Job Description / Responsibilities</label><span>{displayValue(experience.jobDescription)}</span></div>
                                    </div>
                                </section>
                            ))}
                        </div>
                    )}
                </div>

                {/* VISA DETAILS */}
                <div className="profile-card employee-detail-list-card">
                    <h3>Visa Details ({employee.visas?.length || 0})</h3>
                    {!employee.visas?.length ? (
                        <p className="employee-detail-empty">No visa details have been recorded.</p>
                    ) : (
                        <div className="profile-info-grid">
                            {employee.visas.map((visa, idx) => (
                                <React.Fragment key={visa.personVisaId || idx}>
                                    <div><label>Visa Type</label><span>{displayValue(visa.visaType)}</span></div>
                                    <div><label>EAD Type</label><span>{displayValue(visa.eadType)}</span></div>
                                    <div><label>Other EAD Type</label><span>{displayValue(visa.otherEadType)}</span></div>
                                    <div><label>Visa Expiry Date</label><span>{formatDate(visa.visaExpiryDate)}</span></div>
                                </React.Fragment>
                            ))}
                        </div>
                    )}
                </div>

                {/* EMERGENCY CONTACTS */}
                <div className="profile-card employee-detail-list-card">
                    <h3>Emergency Contacts ({employee.emergencyContacts?.length || 0})</h3>
                    {!employee.emergencyContacts?.length ? (
                        <p className="employee-detail-empty">No emergency contacts have been recorded.</p>
                    ) : (
                        <div className="employee-detail-record-list">
                            {employee.emergencyContacts.map((contact, idx) => (
                                <section className="employee-detail-record" key={contact.emergencyContactId || idx}>
                                    <div className="profile-info-grid">
                                        <div><label>Contact Name</label><span>{displayValue(contact.contactName)}</span></div>
                                        <div><label>Relationship</label><span>{displayValue(contact.relationship)}</span></div>
                                        <div><label>Phone Number</label><span>{displayValue(contact.phoneNumber)}</span></div>
                                        <div><label>Address Line 1</label><span>{displayValue(contact.addressLine1)}</span></div>
                                        <div><label>Address Line 2</label><span>{displayValue(contact.addressLine2)}</span></div>
                                        <div><label>City</label><span>{displayValue(contact.city)}</span></div>
                                        <div><label>State</label><span>{displayValue(contact.state)}</span></div>
                                        <div><label>Country</label><span>{displayValue(contact.country)}</span></div>
                                        <div><label>ZIP Code</label><span>{displayValue(contact.zipcode)}</span></div>
                                    </div>
                                </section>
                            ))}
                        </div>
                    )}
                </div>

                {/* UPLOADED DOCUMENTS */}
                <div className="profile-card employee-detail-list-card">
                    <h3>Documents ({employee.documents?.length || 0})</h3>
                    {!employee.documents?.length ? (
                        <p className="employee-detail-empty">No employee documents have been uploaded.</p>
                    ) : (
                        <div className="employee-detail-record-list">
                            {employee.documents.map((document, idx) => (
                                <section className="employee-detail-record" key={document.personDocumentId || idx}>
                                    <div className="profile-info-grid">
                                        <div><label>Document Type</label><span>{displayValue(document.documentType)}</span></div>
                                        <div><label>File Name</label><span>{displayValue(document.fileName)}</span></div>
                                        <div><label>Content Type</label><span>{displayValue(document.contentType)}</span></div>
                                        <div><label>File Size</label><span>{formatFileSize(document.fileSize)}</span></div>
                                    </div>
                                </section>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* AUTOMATIC EMPLOYEE UPDATE HISTORY */}
            <div className="profile-card employee-update-history-card">
                <h3>History</h3>
                {history.length === 0 ? (
                    <p className="employee-history-empty">
                        No department, designation, organizational level or role changes recorded yet.
                    </p>
                ) : (
                    <div className="employee-history-table-wrap">
                        <table className="employee-history-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Field</th>
                                    <th>Previous Value</th>
                                    <th>Updated Value</th>
                                    <th>Updated By</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((item) => (
                                    <tr key={item.historyId}>
                                        <td>
                                            {item.changedAt
                                                ? new Date(item.changedAt).toLocaleString()
                                                : "—"}
                                        </td>
                                        <td>{item.fieldName || "—"}</td>
                                        <td>{item.previousValue || "—"}</td>
                                        <td>{item.updatedValue || "—"}</td>
                                        <td>{item.changedByName || "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default EmployeeDetailsPage;