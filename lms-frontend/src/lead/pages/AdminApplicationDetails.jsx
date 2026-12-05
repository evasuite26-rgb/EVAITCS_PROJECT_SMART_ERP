import React, { useEffect, useState } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import "../styles/AdminApplication.css";
import { formatUtcDate, getUtcToday } from "../../shared/utils/formatDate";
import { useToast } from "../../shared/components/ToastContext";
import { EMPLOYMENT_TYPES } from "../../employee/utils/employeeConstants";
import DayZeroAssessmentModal from "../../trainer/components/DayZeroAssessmentModal";

function AccordionSection({
                            title,
                            sectionId,
                            meta,
                            isOpen,
                            onToggle,
                            children,
                          }) {
  return (
      <section
          className={`details-section acc-section ${isOpen ? "is-open" : ""}`}
      >
        <button
            type="button"
            className="acc-header"
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-controls={`admin-application-panel-${sectionId}`}
        >
          <span className="acc-title">{title}</span>

          {meta && <span className="acc-meta">{meta}</span>}

          <span className="acc-chevron" aria-hidden="true">
          {isOpen ? <FiChevronUp /> : <FiChevronDown />}
        </span>
        </button>

        {isOpen && (
            <div className="acc-body" id={`admin-application-panel-${sectionId}`}>
              {children}
            </div>
        )}
      </section>
  );
}
export default function AdminApplicationDetails() {
  const { showToast } = useToast();
  const { id } = useParams();
  const navigate = useNavigate();

  // Added by Srishti Nigam - 26 Nov 2026 - this page is shared by ADMIN and COUNSELLOR_TEAM_LEAD.
  // Both can view the application and enroll (student / employee).
  // Only ADMIN can conduct the final-review assessment, send back for recheck
  // and use /admin/* links.
  // Added by Shweta - 2026-11-27
  const currentRole = (
      localStorage.getItem("role") || ""
  ).toUpperCase();

  const isAdmin = currentRole === "ADMIN";
  const isManagement = currentRole === "MANAGEMENT";
  const isTeamLead = currentRole === "COUNSELLOR_TEAM_LEAD";

  const canEnroll = isAdmin || isManagement || isTeamLead;

  const routeBase = isManagement
      ? "/management"
      : isAdmin
          ? "/admin"
          : "/COUNSELLOR";

  // =====================================================
  // APPLICATION
  // =====================================================
  const [app, setApp] = useState(null);

  // Added by Shweta - 2026-10-22
  // UI-only accordion state; enrollment and assessment workflows are unchanged.
  const [expandedSections, setExpandedSections] = useState({});
  const accordionSectionIds = [
    "basic",
    "contact",
    "address",
    "education",
    "experience",
    "emergency",
    "documents",
    "assessment",
  ];
  const allSectionsExpanded = accordionSectionIds.every(
      (sectionId) => expandedSections[sectionId],
  );

  const toggleSection = (sectionId) => {
    setExpandedSections((previous) => ({
      ...previous,
      [sectionId]: !previous[sectionId],
    }));
  };

  const toggleAllSections = () => {
    const nextValue = !allSectionsExpanded;
    setExpandedSections(
        Object.fromEntries(
            accordionSectionIds.map((sectionId) => [sectionId, nextValue]),
        ),
    );
  };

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

  // "Convert to Employee": an enrolled student whose conversion request
  // was approved by the Admin is enrolled as an EMPLOYEE (existing flow).
  const conversionApproved =
      app?.applicationStage === "ENROLLED" &&
      app?.employeeConversionApproved === true;

  useEffect(() => {
    if (conversionApproved) {
      setEnrollmentType("EMPLOYEE");
    }
  }, [conversionApproved]);

  // =====================================================
  // EMPLOYMENT DATA
  // =====================================================
  const [employmentData, setEmploymentData] = useState({
    employeeCode: "",
    workEmailLocal: "",
    joiningDate: "",
    departmentId: "",
    designationId: "",
    employmentType: "",
    workModeId: "",

    locationId: "",
  });

  // =====================================================
  // EMPLOYEE MASTER DATA
  // =====================================================
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [workModes, setWorkModes] = useState([]);

  const [locations, setLocations] = useState([]);

  // =====================================================
  // MODALS
  // =====================================================
  const [showRecheckModal, setShowRecheckModal] = useState(false);
  const [showEnrollConfirm, setShowEnrollConfirm] = useState(false);

  // =====================================================
  // ASSESSMENT
  // =====================================================
  const [communicationModalOpen, setCommunicationModalOpen] = useState(false);

  // =====================================================
  // RECHECK
  // =====================================================
  const [recheckReason, setRecheckReason] = useState("");
  const [selectedReasons, setSelectedReasons] = useState([]);

  // =====================================================
  // LOAD ALL DATA
  // =====================================================
  useEffect(() => {
    if (!canEnroll) {
      showToast(
          "You do not have access to this page",
          "error",
          "Access Denied",
      );
      return;
    }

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

    // WORK MODES
    api
        .get("/api/work-modes")
        .then((res) => {
          setWorkModes(Array.isArray(res.data) ? res.data : []);
        })
        .catch((err) => {
          console.error("Work Mode Load Error:", err);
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
      (batch) => String(batch.batchId) === String(selectedBatch),
  );

  // =====================================================
  // SELECTED MASTER DATA
  // =====================================================
  const selectedDepartment = departments.find(
      (department) =>
          String(department.departmentId ?? department.id) ===
          String(employmentData.departmentId),
  );

  const selectedDesignation = designations.find(
      (designation) =>
          String(designation.designationId ?? designation.id) ===
          String(employmentData.designationId),
  );

  const selectedWorkMode = workModes.find(
      (mode) =>
          String(mode.workModeId ?? mode.modeId ?? mode.id) ===
          String(employmentData.workModeId),
  );

  const selectedLocation = locations.find(
      (location) =>
          String(location.locationId ?? location.id) ===
          String(employmentData.locationId),
  );

  // =====================================================
  // MASTER NAME HELPERS
  // =====================================================
  const getDepartmentName = (department) =>
      department?.departmentName || department?.name || "N/A";

  const getDesignationName = (designation) =>
      designation?.designationName || designation?.name || "N/A";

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
  // Added by Shweta - 2026-11-02
  const formatDate = (date) => {
    if (!date) return "N/A";

    return formatUtcDate(date);
  };

  // Added by Shweta - 2026-10-22
  // Display address as one readable line in the application review.
  const formatAddressLine = (address) => {
    if (!address) return "N/A";

    return (
        [
          address.addressLine || address.addressLine1,
          address.addressLine2,
          address.city,
          address.state,
          address.country,
          address.zipcode || address.zipCode,
        ]
            .map((value) => String(value ?? "").trim())
            .filter(Boolean)
            .join(", ") || "N/A"
    );
  };

  const getAddressTypeLabel = (address, index) => {
    const type = String(
        address?.addressType || address?.addressTypeName || address?.type || "",
    )
        .trim()
        .toUpperCase();

    if (type.includes("PERMANENT")) return "PERMANENT";
    if (type.includes("CURRENT")) return "CURRENT";

    // Fallback only when the API does not return an address type.
    return index === 0 ? "PERMANENT" : "CURRENT";
  };

  // Added by Shweta - 2026-10-22
  // Filter out empty/default work-experience rows from the review UI.
  const workExperiences = Array.isArray(app?.workExperiences)
      ? app.workExperiences
      : Array.isArray(app?.experiences)
          ? app.experiences
          : [];

  const filteredWorkExperiences = workExperiences.filter((experience) => {
    if (!experience || typeof experience !== "object") return false;

    return (
        [
          experience.companyName,
          experience.designation,
          experience.startDate,
          experience.endDate,
          experience.skillsUsed,
          experience.jobDescription,
        ].some(
            (value) =>
                value !== null && value !== undefined && String(value).trim() !== "",
        ) ||
        experience.currentlyWorking === true ||
        String(experience.currentlyWorking).toLowerCase() === "true"
    );
  });

  // =====================================================
  // BATCH DATE FORMAT
  // =====================================================
  // Added by Shweta - 2026-11-02
  const formatBatchDate = (date) => {
    if (!date) return "";
    return formatUtcDate(String(date).slice(0, 10));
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
      workModeId: "",

      locationId: "",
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
    setEmploymentData((prev) => {
      if (name === "departmentId") {
        return { ...prev, departmentId: value, designationId: "" };
      }
      return { ...prev, [name]: value };
    });
  };

  const filteredDesignations = designations.filter((designation) => {
    const designationDepartmentId =
        designation.departmentId ??
        designation.department?.departmentId ??
        designation.department?.id;
    return (
        Boolean(employmentData.departmentId) &&
        designationDepartmentId != null &&
        String(designationDepartmentId) === String(employmentData.departmentId)
    );
  });

  const finalReviewCommunicationCompleted =
      app?.finalReviewCommunicationCompleted === true;

  const technicalAssessmentCompleted =
      app?.technicalAssessmentCompleted === true;
  const technicalMeetingId = app?.technicalMeetingId || null;
  const technicalMeetingStatus = app?.technicalMeetingStatus || null;
  const finalReviewMeetingId = app?.finalReviewMeetingId || null;
  const finalReviewMeetingStatus = app?.finalReviewMeetingStatus || null;

  const hasTechnicalAssessment =
      !!technicalMeetingId &&
      (technicalAssessmentCompleted || technicalMeetingStatus === "COMPLETED");

  const hasFinalReview = !!finalReviewMeetingId;

  // Added by Shweta - 2026-10-22
  // Keep the pending badge until  assessments are complete.

  const communicationAssessmentIsComplete = finalReviewCommunicationCompleted;

  const isAssessmentPending = !communicationAssessmentIsComplete;

  // Added by Srishti Nigam | 04-Dec-2026 - Admin AND Team Lead can start / continue the final review assessment.
  const canConductFinalReview = isAdmin || isTeamLead;

  const handleStartOrContinueAdminCommunication = async () => {
    if (!canConductFinalReview) {
      showToast(
          "Only Admin or Team Lead can conduct the final review assessment.",
          "error",
          "Not Allowed",
      );
      return;
    }

    if (!finalReviewMeetingId) {
      showToast(
          "Admin final review meeting has not been scheduled.",
          "error",
          "Meeting Required",
      );
      return;
    }

    if (
        finalReviewMeetingStatus !== "SCHEDULED" &&
        finalReviewMeetingStatus !== "IN_PROGRESS"
    ) {
      showToast(
          "Admin final review meeting is not available for communication assessment.",
          "error",
          "Meeting Not Available",
      );
      return;
    }

    try {
      await api.post(`/api/meetings/${finalReviewMeetingId}/start`);

      await loadApplication();
      setCommunicationModalOpen(true);
    } catch (error) {
      console.error("Start/Continue Admin Communication Error:", error);

      showToast(
          error.response?.data?.message ||
          error.response?.data ||
          "Unable to open the admin review assessment.",
          "error",
          "Unable to Start Review",
      );
    }
  };

  // =====================================================
  // VALIDATE ENROLLMENT
  // =====================================================
  const enroll = () => {
    if (!enrollmentType) {
      showToast(
          "Please select Student or Employee",
          "error",
          "Enrollment Type Required",
      );
      return;
    }

    if (enrollmentType === "STUDENT") {
      if (!finalReviewCommunicationCompleted) {
        showToast(
            "Admin final review and communication assessment must be completed before enrollment.",
            "error",
            "Final Review Required",
        );
        return;
      }

      if (!selectedBatch) {
        showToast("Please select a batch", "error", "Batch Required");
        return;
      }

      setShowEnrollConfirm(true);
      return;
    }

    if (enrollmentType === "EMPLOYEE") {
      if (!finalReviewCommunicationCompleted && !conversionApproved) {
        showToast(
            "Admin final review and communication assessment must be completed before employee enrollment.",
            "error",
            "Final Review Required",
        );
        return;
      }
      if (
          !employmentData.workEmailLocal ||
          !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(
              String(employmentData.workEmailLocal).trim(),
          ) ||
          !employmentData.joiningDate ||
          !employmentData.departmentId ||
          !employmentData.designationId ||
          !employmentData.employmentType
      ) {
        showToast(
            "Please fill all required employment information",
            "error",
            "Employment Information Required",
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
        // Added by Shweta - 2026-11-27
        const studentPayload = {
          enrollmentType: "STUDENT",
          batchId: Number(selectedBatch),
        };

        console.log("STUDENT PAYLOAD:", studentPayload);

        await api.put(`/admin/application/enroll/${id}`, studentPayload);

        await loadApplication();

        showToast(
            "Student enrolled successfully",
            "success",
            "Student Enrolled",
        );

        return;
      }

      if (enrollmentType === "EMPLOYEE") {
        const employeePayload = {
          enrollmentType: "EMPLOYEE",
          employeeCode: employmentData.employeeCode || null,
          workEmail: `${String(employmentData.workEmailLocal || "")
              .trim()
              .toLowerCase()}@evaitcs.com`,
          joiningDate: employmentData.joiningDate,
          departmentId: Number(employmentData.departmentId),
          designationId: Number(employmentData.designationId),
          employmentType: employmentData.employmentType,
          workModeId: employmentData.workModeId
              ? Number(employmentData.workModeId)
              : null,

          locationId: employmentData.locationId
              ? Number(employmentData.locationId)
              : null,
        };

        console.log("EMPLOYEE PAYLOAD:", employeePayload);

        await api.put(`/admin/application/enroll/${id}`, employeePayload);

        await loadApplication();

        showToast(
            "Employee enrolled successfully",
            "success",
            "Employee Enrolled",
        );

        return;
      }
    } catch (error) {
      console.error("Enrollment Error:", error);

      showToast(
          error?.response?.data?.message ||
          error?.response?.data ||
          error?.message ||
          "Unable to complete enrollment",
          "error",
          "Enrollment Failed",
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
          "Recheck Reason Required",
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
        recheckReason: finalReason,
      });

      showToast(
          "Application sent back for recheck",
          "success",
          "Application Recheck",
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
          "Recheck Failed",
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
  const handleViewDocument = async (documentId) => {
    if (!documentId) {
      showToast(
          "The requested document is not available",
          "error",
          "Document Not Available",
      );

      return;
    }

    try {
      const response = await api.get(
          `/api/person-documents/${documentId}/file`,
          {
            responseType: "blob",
          },
      );

      const contentType =
          response.headers["content-type"] || "application/octet-stream";

      const blob = new Blob([response.data], {
        type: contentType,
      });

      const blobUrl = window.URL.createObjectURL(blob);

      window.open(blobUrl, "_blank", "noopener,noreferrer");

      setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 60000);
    } catch (error) {
      console.error("Document View Error:", error);

      showToast(
          error.response?.data?.message || "Unable to open the document",
          "error",
          "Document Error",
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
      <div className="admin-list-container admin-application-detail-page">
        {/* BACK BUTTON */}
        <div className="back-btn-wrapper">
          <button className="back-link-btn" onClick={() => window.history.back()}>
            ← Back to Applications List
          </button>
        </div>

        <div className="admin-details-container">
          <div className="admin-details-heading-row">
            <h2 className="admin-details-title">Full Registration Application</h2>
            <div className="acc-toolbar">
              <button
                  type="button"
                  className="acc-toolbar-btn"
                  onClick={toggleAllSections}
              >
                {allSectionsExpanded ? "Collapse All" : "Expand All"}
              </button>
            </div>
          </div>

          {/* BASIC INFORMATION */}
          <AccordionSection
              title="Basic Information"
              sectionId="basic"
              isOpen={Boolean(expandedSections.basic)}
              onToggle={() => toggleSection("basic")}
          >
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
                <strong>Gender</strong>
                <p>{app.gender || "N/A"}</p>
              </div>
              <div className="detail-card">
                <strong>Nationality</strong>
                <p>{app.nationality || "N/A"}</p>
              </div>
              {(Array.isArray(app.visas) ? app.visas : []).map((visa, index) => {
                const normalizedVisaType = String(visa?.visaType || "")
                    .trim()
                    .toUpperCase()
                    .replace(/[\s-]+/g, "_");
                const isEad = normalizedVisaType === "EAD";
                const normalizedEadType = String(
                    visa?.eadTypeName || visa?.eadType || "",
                )
                    .trim()
                    .toUpperCase();
                const isOtherEad = isEad && normalizedEadType === "OTHER";
                const visaTypeLabel =
                    normalizedVisaType === "US_CITIZEN"
                        ? "US Citizen"
                        : normalizedVisaType === "GREEN_CARD"
                            ? "Green Card"
                            : normalizedVisaType === "EAD"
                                ? "EAD"
                                : visa?.visaType || "N/A";

                return (
                    <React.Fragment key={visa.visaId || index}>
                      <div className="detail-card">
                        <strong>Visa Type</strong>
                        <p>{visaTypeLabel}</p>
                      </div>
                      {isEad && (
                          <div className="detail-card">
                            <strong>EAD Type</strong>
                            <p>{visa.eadTypeName || visa.eadType || "N/A"}</p>
                          </div>
                      )}
                      {isOtherEad && (
                          <div className="detail-card">
                            <strong>Other EAD Type</strong>
                            <p>{visa.otherEadType || "N/A"}</p>
                          </div>
                      )}
                      {isEad && (
                          <div className="detail-card">
                            <strong>Expiry Date</strong>
                            <p>
                              {formatDate(visa.visaExpiryDate || visa.expiryDate)}
                            </p>
                          </div>
                      )}
                    </React.Fragment>
                );
              })}
            </div>
          </AccordionSection>

          {/* CONTACT INFORMATION */}
          <AccordionSection
              title="Contact Information"
              sectionId="contact"
              isOpen={Boolean(expandedSections.contact)}
              onToggle={() => toggleSection("contact")}
          >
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
                          app.phone,
                      )}`
                      : "N/A"}
                </p>
              </div>
              <div className="detail-card">
                <strong>Alternate Phone</strong>
                <p>
                  {app.alternatePhone
                      ? `${app.alternateCountryCode || ""} ${formatPhoneNumber(
                          app.alternatePhone,
                      )}`
                      : "N/A"}
                </p>
              </div>
            </div>
          </AccordionSection>

          {/* ADDRESS DETAILS */}
          <AccordionSection
              title="Address Details"
              sectionId="address"
              isOpen={Boolean(expandedSections.address)}
              onToggle={() => toggleSection("address")}
          >
            {Array.isArray(app.addresses) && app.addresses.length > 0 ? (
                <div className="review-address-list">
                  {app.addresses.map((address, index) => (
                      <div
                          key={address.addressId || address.personAddressId || index}
                          className="review-address-row"
                      >
                  <span className="review-address-type">
                    {getAddressTypeLabel(address, index)}
                  </span>

                        <span className="review-address-value">
                    {formatAddressLine(address)}
                  </span>
                      </div>
                  ))}
                </div>
            ) : (
                <p>No Address Records Found</p>
            )}
          </AccordionSection>

          {/* EDUCATION DETAILS */}
          <AccordionSection
              title="Education Details"
              sectionId="education"
              isOpen={Boolean(expandedSections.education)}
              onToggle={() => toggleSection("education")}
          >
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
          </AccordionSection>

          {/* PROFESSIONAL EXPERIENCE */}
          {filteredWorkExperiences.length > 0 && (
              <AccordionSection
                  title="Professional Experience"
                  sectionId="experience"
                  isOpen={Boolean(expandedSections.experience)}
                  onToggle={() => toggleSection("experience")}
              >
                {filteredWorkExperiences.length > 0 ? (
                    filteredWorkExperiences.map((exp, index) => (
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
              </AccordionSection>
          )}

          {/* EMERGENCY CONTACTS */}
          <AccordionSection
              title="Emergency Contacts"
              sectionId="emergency"
              isOpen={Boolean(expandedSections.emergency)}
              onToggle={() => toggleSection("emergency")}
          >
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
          </AccordionSection>

          {/* UPLOADED DOCUMENTS */}
          <AccordionSection
              title="Uploaded Documents"
              sectionId="documents"
              isOpen={Boolean(expandedSections.documents)}
              onToggle={() => toggleSection("documents")}
          >
            <h3>Uploaded Documents</h3>

            {app.documents?.length > 0 ? (
                <div className="details-grid">
                  {app.documents.map((document, index) => (
                      <div
                          key={document.personDocumentId || index}
                          className="
                            detail-card
                            document-box
                        "
                      >
                        <strong>{document.documentType || "Document"}</strong>

                        <p>
                          <button
                              type="button"
                              className="doc-link"
                              onClick={() =>
                                  handleViewDocument(document.personDocumentId)
                              }
                          >
                            Open Document
                          </button>
                        </p>
                      </div>
                  ))}
                </div>
            ) : (
                <p>No Documents Found</p>
            )}
          </AccordionSection>

          {/* =====================================================
              ASSESSMENT & REVIEW
          ===================================================== */}
          <AccordionSection
              title="Assessment & Review"
              sectionId="assessment"
              meta={
                isAssessmentPending ? (
                    <span className="assessment-pending-badge">PENDING</span>
                ) : null
              }
              isOpen={Boolean(expandedSections.assessment)}
              onToggle={() => toggleSection("assessment")}
          >
            <div className="details-grid">
              <div className="detail-card">
                <strong>Technical Assessment</strong>

                {!technicalMeetingId ? (
                    <p>N/A</p>
                ) : technicalMeetingStatus === "COMPLETED" ||
                technicalAssessmentCompleted ? (
                    <>
                      <p>Completed</p>

                      <button
                          type="button"
                          className="doc-link"
                          onClick={() =>
                              navigate(
                                  `${routeBase}/meetings/${technicalMeetingId}/technical-assessment`,
                              )
                          }
                      >
                        View Technical Assessment
                      </button>
                    </>
                ) : (
                    <p>N/A</p>
                )}
              </div>

              <div className="detail-card">
                <strong>Technical Communication Evaluation</strong>

                {!hasFinalReview ? (
                    <p>N/A</p>
                ) : finalReviewCommunicationCompleted ? (
                    <>
                      <p>Completed</p>

                      <button
                          type="button"
                          className="doc-link"
                          onClick={() => setCommunicationModalOpen(true)}
                      >
                        View Assessment
                      </button>
                    </>
                ) : finalReviewMeetingStatus === "SCHEDULED" ? (
                    <>
                      <p>Scheduled</p>

                      {canConductFinalReview && (
                          <button
                              type="button"
                              className="doc-link"
                              onClick={handleStartOrContinueAdminCommunication}
                          >
                            Start Assessment
                          </button>
                      )}
                    </>
                ) : finalReviewMeetingStatus === "IN_PROGRESS" ? (
                    <>
                      <p>In Progress</p>

                      {canConductFinalReview && (
                          <button
                              type="button"
                              className="doc-link"
                              onClick={handleStartOrContinueAdminCommunication}
                          >
                            Continue Assessment
                          </button>
                      )}
                    </>
                ) : (
                    <p>N/A</p>
                )}
              </div>
            </div>
          </AccordionSection>

          {/* ENROLLMENT PANEL */}
          {(app.applicationStage !== "ENROLLED" || conversionApproved) && (
              <div className="enrollment-panel">
                <h3>
                  {conversionApproved
                      ? "Convert Student to Employee"
                      : "Approve Application"}
                </h3>

                <label className="batch-label">Select Enrollment Type</label>
                <div
                    style={{
                      display: "flex",
                      gap: "15px",
                      marginTop: "10px",
                      marginBottom: "25px",
                    }}
                >
                  {!conversionApproved && (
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
                            fontWeight: enrollmentType === "STUDENT" ? "700" : "500",
                          }}
                      >
                        🎓 Enroll As Student
                      </button>
                  )}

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
                        fontWeight: enrollmentType === "EMPLOYEE" ? "700" : "500",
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
                                  // Added by Shweta - 2026-11-02
                                  [...batches]
                                      .filter((batch) => {
                                        if (!batch.endDate) return true;

                                        const endDate = String(batch.endDate).slice(0, 10);
                                        return /^\d{4}-\d{2}-\d{2}$/.test(endDate)
                                            ? endDate >= getUtcToday()
                                            : true;
                                      })
                                      .sort((a, b) => {
                                        const today = getUtcToday();

                                        const getDate = (value) => {
                                          if (!value) return null;

                                          const date = String(value).slice(0, 10);

                                          return /^\d{4}-\d{2}-\d{2}$/.test(date)
                                              ? date
                                              : null;
                                        };

                                        const getCategory = (batch) => {
                                          const start = getDate(batch.startDate);
                                          const end = getDate(batch.endDate);

                                          if (start && start > today) return "upcoming";
                                          if (
                                              start &&
                                              end &&
                                              start <= today &&
                                              end >= today
                                          )
                                            return "ongoing";
                                          if (end && end < today) return "completed";

                                          return "unknown";
                                        };

                                        const categoryOrder = {
                                          upcoming: 0,
                                          unknown: 1,
                                          completed: 2,
                                          ongoing: 3,
                                        };

                                        const categoryA = getCategory(a);
                                        const categoryB = getCategory(b);

                                        if (categoryA !== categoryB) {
                                          return (
                                              categoryOrder[categoryA] -
                                              categoryOrder[categoryB]
                                          );
                                        }

                                        const dateA = getDate(a.startDate);
                                        const dateB = getDate(b.startDate);

                                        if (dateA && dateB) {
                                          if (categoryA === "upcoming") {
                                            return dateA.localeCompare(dateB);
                                          }

                                          if (
                                              categoryA === "ongoing" ||
                                              categoryA === "completed"
                                          ) {
                                            return dateB.localeCompare(dateA);
                                          }
                                        }

                                        return 0;
                                      })
                                      .map((batch) => {
                                        const today = getUtcToday();

                                        const start = batch.startDate
                                            ? String(batch.startDate).slice(0, 10)
                                            : null;

                                        const end = batch.endDate
                                            ? String(batch.endDate).slice(0, 10)
                                            : null;

                                        const isUpcoming = start && start > today;

                                        const isOngoing =
                                            start && end && start <= today && end >= today;

                                        const batchStatusClass = isUpcoming
                                            ? "batch-upcoming"
                                            : isOngoing
                                                ? "batch-ongoing"
                                                : "";

                                        return (
                                            <button
                                                type="button"
                                                key={batch.batchId}
                                                className={`batch-dropdown-option ${batchStatusClass}`}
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
                                        );
                                      })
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
                              placeholder="Auto-generated"
                              value={employmentData.employeeCode}
                              readOnly
                              disabled
                              style={{
                                width: "100%",
                                marginTop: "10px",
                                padding: "10px",
                                backgroundColor: "#f1f5f9",
                                color: "#64748b",
                                cursor: "not-allowed",
                              }}
                          />
                        </div>

                        {/* Company Email */}
                        <div className="detail-card">
                          <strong>
                            Company Email <span className="required-star">*</span>
                          </strong>
                          <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                marginTop: "10px",
                              }}
                          >
                            <input
                                type="text"
                                name="workEmailLocal"
                                placeholder="firstname.lastname"
                                value={employmentData.workEmailLocal}
                                onChange={handleEmploymentChange}
                                autoComplete="off"
                                maxLength={64}
                                style={{ width: "100%", minWidth: 0, padding: "10px" }}
                            />
                            <span style={{ whiteSpace: "nowrap" }}>@evaitcs.com</span>
                          </div>
                          <p
                              style={{
                                fontSize: "12px",
                                color: "#64748b",
                                margin: "6px 0 0",
                              }}
                          >
                            A temporary password is generated automatically and sent
                            to the applicant's notifications.
                          </p>
                        </div>

                        {/* Employment Type */}
                        <div className="detail-card">
                          <strong>
                            Employment Type <span className="required-star">*</span>
                          </strong>
                          <select
                              name="employmentType"
                              value={employmentData.employmentType}
                              onChange={handleEmploymentChange}
                              style={{
                                width: "100%",
                                marginTop: "10px",
                                padding: "10px",
                              }}
                          >
                            <option value="">Select Employment Type</option>
                            {Array.isArray(EMPLOYMENT_TYPES) &&
                                EMPLOYMENT_TYPES.map((type) => {
                                  const value =
                                      typeof type === "string" ? type : type.value;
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
                          <strong>
                            Department <span className="required-star">*</span>
                          </strong>
                          <select
                              name="departmentId"
                              value={employmentData.departmentId}
                              onChange={handleEmploymentChange}
                              style={{
                                width: "100%",
                                marginTop: "10px",
                                padding: "10px",
                              }}
                          >
                            <option value="">Select Department</option>
                            {departments.map((department) => {
                              const departmentId =
                                  department.departmentId ?? department.id;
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
                          <strong>
                            Designation <span className="required-star">*</span>
                          </strong>
                          <select
                              name="designationId"
                              value={employmentData.designationId}
                              onChange={handleEmploymentChange}
                              disabled={!employmentData.departmentId}
                              style={{
                                width: "100%",
                                marginTop: "10px",
                                padding: "10px",
                              }}
                          >
                            <option value="">
                              {employmentData.departmentId
                                  ? "Select Designation"
                                  : "Select Department First"}
                            </option>
                            {filteredDesignations.map((designation) => {
                              const designationId =
                                  designation.designationId ?? designation.id;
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
                          <strong>
                            Joining Date <span className="required-star">*</span>
                          </strong>
                          <input
                              type="date"
                              name="joiningDate"
                              value={employmentData.joiningDate}
                              onChange={handleEmploymentChange}
                              style={{
                                width: "100%",
                                marginTop: "10px",
                                padding: "10px",
                              }}
                          />
                        </div>

                        {/* Work Mode */}
                        <div className="detail-card">
                          <strong>Work Mode</strong>
                          <select
                              name="workModeId"
                              value={employmentData.workModeId}
                              onChange={handleEmploymentChange}
                              style={{
                                width: "100%",
                                marginTop: "10px",
                                padding: "10px",
                              }}
                          >
                            <option value="">Select Work Mode</option>
                            {workModes.map((mode) => {
                              const modeId =
                                  mode.modeId ?? mode.workModeId ?? mode.id;
                              return (
                                  <option key={modeId} value={modeId}>
                                    {getWorkModeName(mode)}
                                  </option>
                              );
                            })}
                          </select>
                        </div>

                        {/* Shift */}

                        {/* Location */}
                        <div className="detail-card">
                          <strong>Location</strong>
                          <select
                              name="locationId"
                              value={employmentData.locationId}
                              onChange={handleEmploymentChange}
                              style={{
                                width: "100%",
                                marginTop: "10px",
                                padding: "10px",
                              }}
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
                      </div>
                    </div>
                )}
              </div>
          )}

          {/* ACTION BUTTONS */}
          {app.applicationStage === "ENROLLED" && !conversionApproved ? (
              <div className="enrolled-success-box">
                <h3>Successfully Enrolled</h3>
                <p>
                  This application has been approved and enrollment has been
                  completed.
                </p>
              </div>
          ) : app.applicationStage === "RECHECK_REQUIRED" ? (
              <div className="recheck-alert-box">
                <h3>Sent Back For Recheck</h3>
                <p>This application is awaiting correction.</p>
              </div>
          ) : (
              <div
                  className="action-button"
                  style={{ display: "flex", gap: "16px", marginTop: "25px" }}
              >
                {!conversionApproved && isAdmin && (
                    <button
                        className="reject-btn1"
                        onClick={() => setShowRecheckModal(true)}
                        style={{ flex: 1, height: "46px" }}
                    >
                      ↩ Send Back For Recheck
                    </button>
                )}

                <button
                    className="enroll-btn1"
                    onClick={enroll}
                    disabled={!enrollmentType}
                    style={{
                      flex: 1,
                      height: "46px",
                      background: !enrollmentType ? "#e2e8f0" : "#226ec5",
                      color: !enrollmentType ? "#94a3b8" : "#fff",
                      cursor: !enrollmentType ? "not-allowed" : "pointer",
                    }}
                >
                  {conversionApproved
                      ? "✓ Convert to Employee"
                      : "✓ Approve & Enroll"}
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
                            borderRadius: "8px",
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
                            borderRadius: "8px",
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
                        <p>Employee Status: ACTIVE (automatically assigned)</p>
                        <p>
                          Work Mode:{" "}
                          {employmentData.workModeId
                              ? getWorkModeName(selectedWorkMode)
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
                      </div>
                  )}

                  <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        gap: "12px",
                        marginTop: "25px",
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
                    "Other",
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
                        marginTop: "20px",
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

          {/* =====================================================
              ADMIN COMMUNICATION ASSESSMENT MODAL
          ===================================================== */}
          {communicationModalOpen && finalReviewMeetingId && (
              <DayZeroAssessmentModal
                  mode="COMMUNICATION"
                  meetingId={finalReviewMeetingId}
                  student={{
                    personId: app.personId,
                    studentName:
                        `${app.firstName || ""} ${app.lastName || ""}`.trim(),
                  }}
                  onClose={() => setCommunicationModalOpen(false)}
                  onSaved={async () => {
                    setCommunicationModalOpen(false);
                    await loadApplication();
                  }}
              />
          )}
        </div>
      </div>
  );
}