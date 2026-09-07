import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import "../styles/AdminApplication.css";
import { useToast } from "../../shared/components/ToastContext";
import { EMPLOYMENT_TYPES } from "../../employee/utils/employeeConstants";

export default function AdminApplicationDetails() {
  const { showToast } = useToast();
  const { id } = useParams();
  const navigate = useNavigate();

  // =====================================================
  // APPLICATION
  // =====================================================
  const [app, setApp] = useState(null);

  // =====================================================
  // BATCH
  // =====================================================
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [isBatchDropdownOpen, setIsBatchDropdownOpen] = useState(false);

  // =====================================================
  // ENROLLMENT TYPE
  // =====================================================
  const [enrollmentType, setEnrollmentType] = useState("");

  // =====================================================
  // EMPLOYMENT DATA
  // =====================================================
  const [employmentData, setEmploymentData] = useState({
    employeeCode: "",
    joiningDate: "",
    departmentId: "",
    designationId: "",
    employmentType: "",
    employeeStatusId: "",
    workModeId: "",
    shiftId: "",
    locationId: "",
    probationEndDate: ""
  });

  // =====================================================
  // EMPLOYEE MASTER DATA
  // =====================================================
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [employeeStatuses, setEmployeeStatuses] = useState([]);
  const [workModes, setWorkModes] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [locations, setLocations] = useState([]);

  // =====================================================
  // MODALS
  // =====================================================
  const [showRecheckModal, setShowRecheckModal] = useState(false);
  const [showEnrollConfirm, setShowEnrollConfirm] = useState(false);

  // =====================================================
  // RECHECK
  // =====================================================
  const [recheckReason, setRecheckReason] = useState("");
  const [selectedReasons, setSelectedReasons] = useState([]);

  // =====================================================
  // LOAD ALL DATA
  // =====================================================
  useEffect(() => {
    loadApplication();

    // BATCHES
    api
      .get("/api/batches")
      .then((res) => {
        setBatches(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Batch Load Error:", err);
      });

    // DEPARTMENTS
    api
      .get("/api/departments")
      .then((res) => {
        setDepartments(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Department Load Error:", err);
      });

    // DESIGNATIONS
    api
      .get("/api/designations")
      .then((res) => {
        setDesignations(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Designation Load Error:", err);
      });

    // EMPLOYEE STATUS
    api
      .get("/api/employee-statuses")
      .then((res) => {
        setEmployeeStatuses(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Employee Status Load Error:", err);
      });

    // WORK MODES
    api
      .get("/api/work-modes")
      .then((res) => {
        setWorkModes(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Work Mode Load Error:", err);
      });

    // SHIFTS
    api
      .get("/api/shifts")
      .then((res) => {
        setShifts(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Shift Load Error:", err);
      });

    // LOCATIONS
    api
      .get("/api/locations")
      .then((res) => {
        setLocations(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Location Load Error:", err);
      });
  }, [id]);

  // =====================================================
  // LOAD APPLICATION
  // =====================================================
  const loadApplication = async () => {
    try {
      const res = await api.get(`/admin/application/${id}`);
      console.log("APPLICATION RESPONSE:", res.data);
      setApp(res.data);
    } catch (error) {
      console.error("Application Load Error:", error);
      showToast("Unable to load application", "error", "Load Failed");
    }
  };

  // =====================================================
  // SELECTED BATCH
  // =====================================================
  const selectedBatchData = batches.find(
    (batch) => String(batch.batchId) === String(selectedBatch)
  );

  // =====================================================
  // SELECTED MASTER DATA
  // =====================================================
  const selectedDepartment = departments.find(
    (department) =>
      String(department.departmentId ?? department.id) ===
      String(employmentData.departmentId)
  );

  const selectedDesignation = designations.find(
    (designation) =>
      String(designation.designationId ?? designation.id) ===
      String(employmentData.designationId)
  );

  const selectedEmployeeStatus = employeeStatuses.find(
    (status) =>
      String(status.employeeStatusId ?? status.id) ===
      String(employmentData.employeeStatusId)
  );

  const selectedWorkMode = workModes.find(
    (mode) =>
      String(mode.workModeId ?? mode.modeId ?? mode.id) ===
      String(employmentData.workModeId)
  );

  const selectedShift = shifts.find(
    (shift) =>
      String(shift.shiftId ?? shift.id) === String(employmentData.shiftId)
  );

  const selectedLocation = locations.find(
    (location) =>
      String(location.locationId ?? location.id) ===
      String(employmentData.locationId)
  );

  // =====================================================
  // MASTER NAME HELPERS
  // =====================================================
  const getDepartmentName = (department) =>
    department?.departmentName || department?.name || "N/A";

  const getDesignationName = (designation) =>
    designation?.designationName || designation?.name || "N/A";

  const getEmployeeStatusName = (status) =>
    status?.employeeStatus ||
    status?.employeeStatusName ||
    status?.statusName ||
    status?.name ||
    "N/A";

  const getWorkModeName = (mode) =>
    mode?.modeName ||
    mode?.workMode ||
    mode?.workModeName ||
    mode?.name ||
    "N/A";

  const getShiftName = (shift) => shift?.shiftName || shift?.name || "N/A";

  const getLocationName = (location) =>
    location?.locationName || location?.name || "N/A";

  // =====================================================
  // PHONE FORMAT
  // =====================================================
  const formatPhoneNumber = (phone) => {
    if (!phone) return "N/A";
    const cleaned = String(phone).replace(/\D/g, "");
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
    return phone;
  };

  // =====================================================
  // DATE FORMAT
  // =====================================================
  const formatDate = (date) => {
    if (!date) return "N/A";
    try {
      return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    } catch {
      return date;
    }
  };

  // =====================================================
  // BATCH DATE FORMAT
  // =====================================================
  const formatBatchDate = (date) => {
    if (!date) return "";
    const [year, month, day] = date.split("-");
    const dateObj = new Date(Number(year), Number(month) - 1, Number(day));
    return dateObj.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  // =====================================================
  // RESET EMPLOYMENT DATA
  // =====================================================
  const resetEmploymentData = () => {
    setEmploymentData({
      employeeCode: "",
      joiningDate: "",
      departmentId: "",
      designationId: "",
      employmentType: "",
      employeeStatusId: "",
      workModeId: "",
      shiftId: "",
      locationId: "",
      probationEndDate: ""
    });
  };

  // =====================================================
  // ENROLLMENT TYPE CHANGE
  // =====================================================
  const handleEnrollmentTypeChange = (type) => {
    setEnrollmentType(type);

    if (type === "STUDENT") {
      setSelectedBatch("");
      setIsBatchDropdownOpen(false);
      resetEmploymentData();
      return;
    }

    if (type === "EMPLOYEE") {
      setSelectedBatch("");
      setIsBatchDropdownOpen(false);
      return;
    }
  };

  // =====================================================
  // EMPLOYMENT CHANGE
  // =====================================================
  const handleEmploymentChange = (e) => {
    const { name, value } = e.target;
    setEmploymentData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // =====================================================
  // VALIDATE ENROLLMENT
  // =====================================================
  const enroll = () => {
    if (!enrollmentType) {
      showToast(
        "Please select Student or Employee",
        "error",
        "Enrollment Type Required"
      );
      return;
    }

    if (enrollmentType === "STUDENT") {
      if (!selectedBatch) {
        showToast("Please select a batch", "error", "Batch Required");
        return;
      }
      setShowEnrollConfirm(true);
      return;
    }

    if (enrollmentType === "EMPLOYEE") {
      if (
        !employmentData.joiningDate ||
        !employmentData.departmentId ||
        !employmentData.designationId ||
        !employmentData.employmentType ||
        !employmentData.employeeStatusId
      ) {
        showToast(
          "Please fill all required employment information",
          "error",
          "Employment Information Required"
        );
        return;
      }
      setShowEnrollConfirm(true);
      return;
    }
  };

  // =====================================================
  // CONFIRM ENROLLMENT
  // =====================================================
  const confirmEnrollment = async () => {
    setShowEnrollConfirm(false);

    try {
      if (enrollmentType === "STUDENT") {
        const studentPayload = {
          enrollmentType: "STUDENT",
          batchId: Number(selectedBatch)
        };

        console.log("STUDENT PAYLOAD:", studentPayload);

        await api.put(`/admin/application/enroll/${id}`, studentPayload);

        showToast("Student enrolled successfully", "success", "Student Enrolled");

        setTimeout(() => {
          navigate("/admin/students");
        }, 1200);

        return;
      }

      if (enrollmentType === "EMPLOYEE") {
        const employeePayload = {
          enrollmentType: "EMPLOYEE",
          employeeCode: employmentData.employeeCode || null,
          joiningDate: employmentData.joiningDate,
          departmentId: Number(employmentData.departmentId),
          designationId: Number(employmentData.designationId),
          employmentType: employmentData.employmentType,
          employeeStatusId: Number(employmentData.employeeStatusId),
          workModeId: employmentData.workModeId
            ? Number(employmentData.workModeId)
            : null,
          shiftId: employmentData.shiftId
            ? Number(employmentData.shiftId)
            : null,
          locationId: employmentData.locationId
            ? Number(employmentData.locationId)
            : null,
          probationEndDate: employmentData.probationEndDate || null
        };

        console.log("EMPLOYEE PAYLOAD:", employeePayload);

        await api.put(`/admin/application/enroll/${id}`, employeePayload);

        showToast(
          "Employee enrolled successfully",
          "success",
          "Employee Enrolled"
        );

        setTimeout(() => {
          navigate("/admin/employees");
        }, 1200);

        return;
      }
    } catch (error) {
      console.error("Enrollment Error:", error);
      showToast(
        error.response?.data?.message ||
          error.response?.data ||
          error.message ||
          "Unable to complete enrollment",
        "error",
        "Enrollment Failed"
      );
    }
  };

  // =====================================================
  // RECHECK REASON
  // =====================================================
  const handleReasonChange = (reason) => {
    if (selectedReasons.includes(reason)) {
      setSelectedReasons(selectedReasons.filter((item) => item !== reason));
    } else {
      setSelectedReasons([...selectedReasons, reason]);
    }
  };

  // =====================================================
  // SUBMIT RECHECK
  // =====================================================
  const submitRecheck = async () => {
    if (selectedReasons.length === 0 && !recheckReason.trim()) {
      showToast(
        "Please select at least one reason",
        "error",
        "Recheck Reason Required"
      );
      return;
    }

    let finalReasons = [...selectedReasons];

    if (selectedReasons.includes("Other")) {
      finalReasons = finalReasons.filter((reason) => reason !== "Other");
      if (recheckReason.trim()) {
        finalReasons.push(recheckReason.trim());
      }
    }

    const finalReason = finalReasons.join(", ");

    try {
      await api.put(`/admin/application/reject/${id}`, {
        recheckReason: finalReason
      });

      showToast(
        "Application sent back for recheck",
        "success",
        "Application Recheck"
      );

      setShowRecheckModal(false);

      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (error) {
      console.error("Recheck Error:", error);
      showToast(
        error.response?.data?.message ||
          error.response?.data ||
          error.message ||
          "Unable to send application for recheck",
        "error",
        "Recheck Failed"
      );
    }
  };

  // =====================================================
  // STATUS CLASS
  // =====================================================
  const getStatusClass = (status) => {
    if (!status) return "pending";

    switch (status.toUpperCase()) {
      case "ENROLLED":
        return "enrolled";
      case "RECHECK_REQUIRED":
        return "recheck";
      default:
        return "pending";
    }
  };

  // =====================================================
  // DOCUMENT VIEW
  // =====================================================
  const handleViewDocument = async documentId => {

    if (!documentId) {

        showToast(
            "The requested document is not available",
            "error",
            "Document Not Available"
        );

        return;
    }

    try {

        const response =
            await api.get(
                `/api/person-documents/${documentId}/file`,
                {
                    responseType: "blob"
                }
            );

        const contentType =
            response.headers["content-type"] ||
            "application/octet-stream";

        const blob =
            new Blob(
                [response.data],
                {
                    type: contentType
                }
            );

        const blobUrl =
            window.URL.createObjectURL(blob);

        window.open(
            blobUrl,
            "_blank",
            "noopener,noreferrer"
        );

        setTimeout(() => {

            window.URL.revokeObjectURL(
                blobUrl
            );

        }, 60000);

    } catch (error) {

        console.error(
            "Document View Error:",
            error
        );

        showToast(
            error.response?.data?.message ||
            "Unable to open the document",
            "error",
            "Document Error"
        );
    }
};
  // =====================================================
  // LOADING
  // =====================================================
  if (!app) {
    return <div className="loading-container">Loading Application...</div>;
  }

  // =====================================================
  // RETURN
  // =====================================================
  return (
    <div className="admin-list-container">
      {/* BACK BUTTON */}
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <button
          className="back-link-btn"
          onClick={() => window.history.back()}
        >
          ← Back to Applications List
        </button>
      </div>

      <div className="admin-details-container">
        <h2 className="admin-details-title">Full Registration Application</h2>

        {/* BASIC INFORMATION */}
        <div className="details-section">
          <h3>Basic Information</h3>
          <div className="details-grid">
            <div className="detail-card">
              <strong>Application Number</strong>
              <p>{app.personId ? `APP${app.personId}` : "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>First Name</strong>
              <p>{app.firstName || "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>Middle Name</strong>
              <p>{app.middleName || "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>Last Name</strong>
              <p>{app.lastName || "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>Birth Year</strong>
              <p>{app.birthYear || "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>Marital Status</strong>
              <p>
                {app.isMarried === true
                  ? "Married"
                  : app.isMarried === false
                  ? "Single"
                  : "N/A"}
              </p>
            </div>
            <div className="detail-card">
              <strong>Gender</strong>
              <p>{app.gender || "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>Nationality</strong>
              <p>{app.nationality || "N/A"}</p>
            </div>
          
          </div>
        </div>

        {/* CONTACT INFORMATION */}
        <div className="details-section">
          <h3>Contact Information</h3>
          <div className="details-grid">
            <div className="detail-card">
              <strong>Primary Email</strong>
              <p>{app.email || "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>Alternate Email</strong>
              <p>{app.alternateEmail || "N/A"}</p>
            </div>
            <div className="detail-card">
              <strong>Primary Phone</strong>
              <p>
                {app.phone
                  ? `${app.phoneCountryCode || ""} ${formatPhoneNumber(
                      app.phone
                    )}`
                  : "N/A"}
              </p>
            </div>
            <div className="detail-card">
              <strong>Alternate Phone</strong>
              <p>
                {app.alternatePhone
                  ? `${app.alternateCountryCode || ""} ${formatPhoneNumber(
                      app.alternatePhone
                    )}`
                  : "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* ADDRESS DETAILS */}
        <div className="details-section">
          <h3>Address Details</h3>
          {app.addresses?.length > 0 ? (
            app.addresses.map((address, index) => (
              <div key={index} className="details-grid">
                <div className="detail-card">
                  <strong>Address</strong>
                  <p>
                    {address.addressLine || address.addressLine1 || "N/A"}
                  </p>
                </div>
                <div className="detail-card">
                  <strong>City</strong>
                  <p>{address.city || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>State</strong>
                  <p>{address.state || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Country</strong>
                  <p>{address.country || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Zip Code</strong>
                  <p>{address.zipcode || address.zipCode || "N/A"}</p>
                </div>
              </div>
            ))
          ) : (
            <p>No Address Records Found</p>
          )}
        </div>

        {/* VISA & IMMIGRATION */}
        <div className="details-section">
          <h3>Visa & Immigration</h3>
          {app.visas?.length > 0 ? (
            app.visas.map((visa, index) => (
              <div key={index} className="details-grid">
                <div className="detail-card">
                  <strong>Visa Type</strong>
                  <p>{visa.visaType || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>EAD Type</strong>
                  <p>{visa.eadType || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Visa Number</strong>
                  <p>{visa.visaNumber || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Expiry Date</strong>
                  <p>
                    {formatDate(visa.visaExpiryDate || visa.expiryDate)}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p>No Visa Information Found</p>
          )}
        </div>

        {/* EDUCATION DETAILS */}
        <div className="details-section">
          <h3>Education Details</h3>
          {app.educations?.length > 0 ? (
            app.educations.map((edu, index) => (
              <div key={index} className="details-grid">
                <div className="detail-card">
                  <strong>Qualification</strong>
                  <p>{edu.qualification || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Institute Name</strong>
                  <p>{edu.instituteName || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Field Of Study</strong>
                  <p>{edu.fieldOfStudy || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Passing Year</strong>
                  <p>{edu.passingYear || "N/A"}</p>
                </div>
              </div>
            ))
          ) : (
            <p>No Education Records Found</p>
          )}
        </div>

        {/* PROFESSIONAL EXPERIENCE */}
        <div className="details-section">
          <h3>Professional Experience</h3>
          {(app.workExperiences || app.experiences)?.length > 0 ? (
            (app.workExperiences || app.experiences).map((exp, index) => (
              <div key={index} className="details-grid">
                <div className="detail-card">
                  <strong>Company Name</strong>
                  <p>{exp.companyName || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Designation</strong>
                  <p>{exp.designation || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Start Date</strong>
                  <p>{formatDate(exp.startDate)}</p>
                </div>
                <div className="detail-card">
                  <strong>End Date</strong>
                  <p>{exp.endDate ? formatDate(exp.endDate) : "Present"}</p>
                </div>
              </div>
            ))
          ) : (
            <p>No Experience Found</p>
          )}
        </div>

        {/* EMERGENCY CONTACTS */}
        <div className="details-section">
          <h3>Emergency Contacts</h3>
          {app.emergencyContacts?.length > 0 ? (
            app.emergencyContacts.map((contact, index) => (
              <div
                key={contact.emergencyContactId || index}
                className="details-grid"
                style={{ marginBottom: "20px" }}
              >
                <div className="detail-card">
                  <strong>Contact Name</strong>
                  <p>{contact.contactName || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Relationship</strong>
                  <p>{contact.relationship || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Phone Number</strong>
                  <p>
                    {contact.phoneNumber
                      ? formatPhoneNumber(contact.phoneNumber)
                      : "N/A"}
                  </p>
                </div>
                <div className="detail-card">
                  <strong>Address Line 1</strong>
                  <p>{contact.addressLine1 || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Address Line 2</strong>
                  <p>{contact.addressLine2 || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>City</strong>
                  <p>{contact.city || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>State</strong>
                  <p>{contact.state || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Country</strong>
                  <p>{contact.country || "N/A"}</p>
                </div>
                <div className="detail-card">
                  <strong>Zip Code</strong>
                  <p>{contact.zipcode || "N/A"}</p>
                </div>
              </div>
            ))
          ) : (
            <p>No Emergency Contacts Found</p>
          )}
        </div>

        {/* UPLOADED DOCUMENTS */}
       {/* =================================================
    DOCUMENTS
================================================= */}

<div className="details-section">

    <h3>
        Uploaded Documents
    </h3>

    {app.documents?.length > 0 ? (

        <div className="details-grid">

            {app.documents.map(
                (document, index) => (

                    <div
                        key={
                            document.personDocumentId ||
                            index
                        }
                        className="
                            detail-card
                            document-box
                        "
                    >

                        <strong>
                            {
                                document.documentType ||
                                "Document"
                            }
                        </strong>

                        <p>

                            <button
                                type="button"
                                className="doc-link"
                                onClick={() =>
                                    handleViewDocument(
                                        document.personDocumentId
                                    )
                                }
                            >
                                Open Document
                            </button>

                        </p>

                    </div>
                )
            )}

        </div>

    ) : (

        <p>
            No Documents Found
        </p>

    )}

</div>

        {/* STATUS */}
        <div className="status-box">
          <span>Application Processing State:</span>
          <span
            className={`status-badge ${getStatusClass(app.applicationStage)}`}
            style={{ marginLeft: "5px", fontSize: "16px", color: "#4a6be2" }}
          >
            {app.applicationStage || "PENDING"}
          </span>
        </div>

        {/* ENROLLMENT PANEL */}
        {app.applicationStage !== "ENROLLED" && (
          <div className="enrollment-panel">
            <h3>Approve Application</h3>

            <label className="batch-label">Select Enrollment Type</label>
            <div
              style={{
                display: "flex",
                gap: "15px",
                marginTop: "10px",
                marginBottom: "25px"
              }}
            >
              <button
                type="button"
                onClick={() => handleEnrollmentTypeChange("STUDENT")}
                style={{
                  flex: 1,
                  padding: "16px",
                  borderRadius: "10px",
                  border:
                    enrollmentType === "STUDENT"
                      ? "2px solid #226ec5"
                      : "1px solid #cbd5e1",
                  background:
                    enrollmentType === "STUDENT" ? "#eff6ff" : "#ffffff",
                  cursor: "pointer",
                  fontWeight: enrollmentType === "STUDENT" ? "700" : "500"
                }}
              >
                🎓 Enroll As Student
              </button>

              <button
                type="button"
                onClick={() => handleEnrollmentTypeChange("EMPLOYEE")}
                style={{
                  flex: 1,
                  padding: "16px",
                  borderRadius: "10px",
                  border:
                    enrollmentType === "EMPLOYEE"
                      ? "2px solid #226ec5"
                      : "1px solid #cbd5e1",
                  background:
                    enrollmentType === "EMPLOYEE" ? "#eff6ff" : "#ffffff",
                  cursor: "pointer",
                  fontWeight: enrollmentType === "EMPLOYEE" ? "700" : "500"
                }}
              >
                💼 Enroll As Employee
              </button>
            </div>

            {/* STUDENT FORM */}
            {enrollmentType === "STUDENT" && (
              <div>
                <label className="batch-label">Assign Batch *</label>
                <div className="custom-batch-dropdown">
                  <button
                    type="button"
                    className="batch-dropdown-selected"
                    onClick={() => setIsBatchDropdownOpen((prev) => !prev)}
                  >
                    {selectedBatchData ? (
                      <div className="batch-selected-content">
                        <span className="batch-selected-name">
                          {selectedBatchData.batchName} (
                          {selectedBatchData.trainerName || "N/A"})
                        </span>
                        <span className="batch-selected-date">
                          {formatBatchDate(selectedBatchData.startDate)} →{" "}
                          {formatBatchDate(selectedBatchData.endDate)}
                        </span>
                      </div>
                    ) : (
                      <span className="batch-placeholder">Select Batch</span>
                    )}
                    <span className="batch-dropdown-arrow">
                      {isBatchDropdownOpen ? "▲" : "▼"}
                    </span>
                  </button>

                  {isBatchDropdownOpen && (
                    <div className="batch-dropdown-menu">
                      {batches.length === 0 ? (
                        <div className="no-batches">No batches available</div>
                      ) : (
                        batches.map((batch) => (
                          <button
                            type="button"
                            key={batch.batchId}
                            className="batch-dropdown-option"
                            onClick={() => {
                              setSelectedBatch(String(batch.batchId));
                              setIsBatchDropdownOpen(false);
                            }}
                          >
                            <div className="batch-option-left">
                              <span className="batch-option-name">
                                {batch.batchName}
                              </span>
                              <span className="batch-option-trainer">
                                Trainer: {batch.trainerName || "N/A"}
                              </span>
                            </div>
                            <div className="batch-option-date">
                              {formatBatchDate(batch.startDate)} →{" "}
                              {formatBatchDate(batch.endDate)}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* EMPLOYEE FORM */}
            {enrollmentType === "EMPLOYEE" && (
              <div style={{ marginTop: "20px" }}>
                <h4 style={{ marginBottom: "18px" }}>Employment Information</h4>
                <div className="details-grid">
                  {/* Employee Code */}
                  <div className="detail-card">
                    <strong>Employee Code</strong>
                    <input
                      type="text"
                      name="employeeCode"
                      placeholder="Enter Employee Code"
                      value={employmentData.employeeCode}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    />
                  </div>

                  {/* Employment Type */}
                  <div className="detail-card">
                    <strong>Employment Type *</strong>
                    <select
                      name="employmentType"
                      value={employmentData.employmentType}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    >
                      <option value="">Select Employment Type</option>
                      {Array.isArray(EMPLOYMENT_TYPES) &&
                        EMPLOYMENT_TYPES.map((type) => {
                          const value = typeof type === "string" ? type : type.value;
                          const label =
                            typeof type === "string"
                              ? type.replaceAll("_", " ")
                              : type.label;
                          return (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  {/* Department */}
                  <div className="detail-card">
                    <strong>Department *</strong>
                    <select
                      name="departmentId"
                      value={employmentData.departmentId}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    >
                      <option value="">Select Department</option>
                      {departments.map((department) => {
                        const departmentId = department.departmentId ?? department.id;
                        return (
                          <option key={departmentId} value={departmentId}>
                            {getDepartmentName(department)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Designation */}
                  <div className="detail-card">
                    <strong>Designation *</strong>
                    <select
                      name="designationId"
                      value={employmentData.designationId}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    >
                      <option value="">Select Designation</option>
                      {designations.map((designation) => {
                        const designationId = designation.designationId ?? designation.id;
                        return (
                          <option key={designationId} value={designationId}>
                            {getDesignationName(designation)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Joining Date */}
                  <div className="detail-card">
                    <strong>Joining Date *</strong>
                    <input
                      type="date"
                      name="joiningDate"
                      value={employmentData.joiningDate}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    />
                  </div>

                  {/* Employee Status */}
                  <div className="detail-card">
                    <strong>Employee Status *</strong>
                    <select
                      name="employeeStatusId"
                      value={employmentData.employeeStatusId}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    >
                      <option value="">Select Employee Status</option>
                      {employeeStatuses.map((status) => {
                        const statusId = status.employeeStatusId ?? status.id;
                        return (
                          <option key={statusId} value={statusId}>
                            {getEmployeeStatusName(status)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Work Mode */}
                  <div className="detail-card">
                    <strong>Work Mode</strong>
                    <select
                      name="workModeId"
                      value={employmentData.workModeId}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    >
                      <option value="">Select Work Mode</option>
                      {workModes.map((mode) => {
                        const modeId = mode.modeId ?? mode.workModeId ?? mode.id;
                        return (
                          <option key={modeId} value={modeId}>
                            {getWorkModeName(mode)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Shift */}
                  <div className="detail-card">
                    <strong>Shift</strong>
                    <select
                      name="shiftId"
                      value={employmentData.shiftId}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    >
                      <option value="">Select Shift</option>
                      {shifts.map((shift) => {
                        const shiftId = shift.shiftId ?? shift.id;
                        return (
                          <option key={shiftId} value={shiftId}>
                            {getShiftName(shift)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Location */}
                  <div className="detail-card">
                    <strong>Location</strong>
                    <select
                      name="locationId"
                      value={employmentData.locationId}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    >
                      <option value="">Select Location</option>
                      {locations.map((location) => {
                        const locationId = location.locationId ?? location.id;
                        return (
                          <option key={locationId} value={locationId}>
                            {getLocationName(location)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Probation End Date */}
                  <div className="detail-card">
                    <strong>Probation End Date</strong>
                    <input
                      type="date"
                      name="probationEndDate"
                      value={employmentData.probationEndDate}
                      onChange={handleEmploymentChange}
                      style={{ width: "100%", marginTop: "10px", padding: "10px" }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ACTION BUTTONS */}
        {app.applicationStage === "ENROLLED" ? (
          <div className="enrolled-success-box">
            <h3>Successfully Enrolled</h3>
            <p>This application has been approved and enrollment has been completed.</p>
          </div>
        ) : app.applicationStage === "RECHECK_REQUIRED" ? (
          <div className="recheck-alert-box">
            <h3>Sent Back For Recheck</h3>
            <p>This application is awaiting correction.</p>
          </div>
        ) : (
          <div
            className="action-buttons"
            style={{ display: "flex", gap: "16px", marginTop: "25px" }}
          >
            <button
              className="reject-btn1"
              onClick={() => setShowRecheckModal(true)}
              style={{ flex: 1, height: "46px" }}
            >
              ↩ Send Back For Recheck
            </button>

            <button
              className="enroll-btn1"
              onClick={enroll}
              disabled={!enrollmentType}
              style={{
                flex: 1,
                height: "46px",
                background: !enrollmentType ? "#e2e8f0" : "#226ec5",
                color: !enrollmentType ? "#94a3b8" : "#fff",
                cursor: !enrollmentType ? "not-allowed" : "pointer"
              }}
            >
              ✓ Approve & Enroll
            </button>
          </div>
        )}

        {/* CONFIRM ENROLLMENT MODAL */}
        {showEnrollConfirm && (
          <div
            className="recheck-overlay"
            onClick={() => setShowEnrollConfirm(false)}
          >
            <div
              className="recheck-modal"
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: "500px", width: "90%" }}
            >
              <h3>Confirm Enrollment</h3>
              <p style={{ marginTop: "15px" }}>
                Are you sure you want to approve this application?
              </p>

              {/* STUDENT CONFIRMATION */}
              {enrollmentType === "STUDENT" && (
                <div
                  style={{
                    marginTop: "20px",
                    padding: "15px",
                    background: "#f8fafc",
                    borderRadius: "8px"
                  }}
                >
                  <strong>🎓 Student Enrollment</strong>
                  <p>Batch: {selectedBatchData?.batchName || "N/A"}</p>
                  <p>Trainer: {selectedBatchData?.trainerName || "N/A"}</p>
                </div>
              )}

              {/* EMPLOYEE CONFIRMATION */}
              {enrollmentType === "EMPLOYEE" && (
                <div
                  style={{
                    marginTop: "20px",
                    padding: "15px",
                    background: "#f8fafc",
                    borderRadius: "8px"
                  }}
                >
                  <strong>💼 Employee Enrollment</strong>
                  <p>
                    Employee Code:{" "}
                    {employmentData.employeeCode || "Auto Generate"}
                  </p>
                  <p>
                    Employment Type: {employmentData.employmentType || "N/A"}
                  </p>
                  <p>Department: {getDepartmentName(selectedDepartment)}</p>
                  <p>Designation: {getDesignationName(selectedDesignation)}</p>
                  <p>
                    Employee Status:{" "}
                    {getEmployeeStatusName(selectedEmployeeStatus)}
                  </p>
                  <p>
                    Work Mode:{" "}
                    {employmentData.workModeId
                      ? getWorkModeName(selectedWorkMode)
                      : "N/A"}
                  </p>
                  <p>
                    Shift:{" "}
                    {employmentData.shiftId
                      ? getShiftName(selectedShift)
                      : "N/A"}
                  </p>
                  <p>
                    Location:{" "}
                    {employmentData.locationId
                      ? getLocationName(selectedLocation)
                      : "N/A"}
                  </p>
                  <p>
                    Joining Date:{" "}
                    {employmentData.joiningDate
                      ? formatDate(employmentData.joiningDate)
                      : "N/A"}
                  </p>
                  <p>
                    Probation End Date:{" "}
                    {employmentData.probationEndDate
                      ? formatDate(employmentData.probationEndDate)
                      : "N/A"}
                  </p>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  marginTop: "25px"
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowEnrollConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmEnrollment}
                  style={{ background: "#226ec5", color: "#fff" }}
                >
                  Yes, Approve
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RECHECK MODAL */}
        {showRecheckModal && (
          <div className="recheck-overlay">
            <div className="recheck-modal">
              <h3>Recheck Required</h3>
              <br />
              {[
                "Invalid Personal Information",
                "Invalid Address Information",
                "Invalid Visa Information",
                "Education Details Need Correction",
                "Work Experience Details Need Correction",
                "Emergency Contact Needs Correction",
                "Document Not Clear",
                "Other"
              ].map((reason) => (
                <label key={reason}>
                  <input
                    type="checkbox"
                    checked={selectedReasons.includes(reason)}
                    onChange={() => handleReasonChange(reason)}
                  />{" "}
                  {reason}
                  <br />
                </label>
              ))}

              {selectedReasons.includes("Other") && (
                <textarea
                  rows="4"
                  placeholder="Enter custom reason"
                  value={recheckReason}
                  onChange={(e) => setRecheckReason(e.target.value)}
                  style={{ width: "100%", marginTop: "15px" }}
                />
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "15px",
                  marginTop: "20px"
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowRecheckModal(false)}
                >
                  Cancel
                </button>
                <button type="button" onClick={submitRecheck}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}