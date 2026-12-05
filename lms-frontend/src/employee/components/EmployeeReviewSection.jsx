import React, { useState } from "react";
import {
  FiChevronDown,
  FiChevronUp,
  FiEdit2,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";

import "../styles/employeeReviewSection.css";

function EmployeeReviewSection({
  formData,
  departments = [],
  designations = [],
  employeeStatuses = [],
  workModes = [],
  locations = [],
  genders = [],
  nationalities = [],
  setCurrentStep,
  isSubmitted = false,
  status = "",
  recheckReason = "",
}) {
  const [expandedSections, setExpandedSections] = useState({});

  // SAFE DATA ACCESS
  const data = formData || {};
  const contacts = Array.isArray(data.contacts) ? data.contacts : [];
  const addresses = Array.isArray(data.addresses) ? data.addresses : [];
  const educations = Array.isArray(data.educations) ? data.educations : [];
  const workExperiences = Array.isArray(data.workExperiences)
    ? data.workExperiences
    : [];

  // Filter meaningful work experiences
  const hasMeaningfulValue = (value) =>
    value !== null && value !== undefined && String(value).trim() !== "";

  const meaningfulWorkExperiences = workExperiences.filter((experience) => {
    if (!experience || typeof experience !== "object") return false;
    return (
      [
        experience.companyName,
        experience.designation,
        experience.startDate,
        experience.endDate,
        experience.skillsUsed,
        experience.jobDescription,
      ].some(hasMeaningfulValue) ||
      experience.currentlyWorking === true ||
      String(experience.currentlyWorking).toLowerCase() === "true"
    );
  });

  const visas = Array.isArray(data.visas) ? data.visas : [];
  const documents = Array.isArray(data.documents) ? data.documents : [];
  const emergencyContacts = Array.isArray(data.emergencyContacts)
    ? data.emergencyContacts
    : [];

  const isRecheckRequired =
    String(status || "")
      .trim()
      .toUpperCase() === "RECHECK_REQUIRED";
  const isLocked = isSubmitted && !isRecheckRequired;

  // HELPER FUNCTIONS
  const displayValue = (value) => {
    if (value === null || value === undefined || String(value).trim() === "") {
      return "N/A";
    }
    return String(value);
  };

  const displayBoolean = (value) => {
    if (value === null || value === undefined || value === "") return "N/A";
    return value === true || value === "true" || value === 1 ? "Yes" : "No";
  };

  const formatPhone = (value) => {
    if (value === null || value === undefined || String(value).trim() === "") {
      return "N/A";
    }
    const digits = String(value).replace(/\D/g, "").slice(0, 10);
    if (digits.length === 10) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    }
    return displayValue(value);
  };

  const capitalizeWords = (value) => {
    if (value === null || value === undefined || String(value).trim() === "") {
      return "N/A";
    }
    return String(value)
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const getMasterName = (list, id, idField, ...nameFields) => {
    if (id === null || id === undefined || id === "") return "N/A";
    const item = list.find((entry) => String(entry?.[idField]) === String(id));
    if (!item) return "N/A";

    for (const field of nameFields) {
      const value = item?.[field];
      if (
        value !== null &&
        value !== undefined &&
        String(value).trim() !== ""
      ) {
        return value;
      }
    }
    return "N/A";
  };

  // MASTER MAPS
  const genderName = getMasterName(
    genders,
    data.genderId,
    "genderId",
    "genderName",
    "name",
  );
  const nationalityName = getMasterName(
    nationalities,
    data.nationalityId,
    "nationalityId",
    "nationalityName",
    "name",
  );
  const departmentName = getMasterName(
    departments,
    data.departmentId,
    "departmentId",
    "departmentName",
    "name",
  );
  const designationName = getMasterName(
    designations,
    data.designationId,
    "designationId",
    "designationName",
    "name",
  );
  const workModeName = getMasterName(
    workModes,
    data.workModeId,
    "modeId",
    "modeName",
    "name",
  );
  const locationName = getMasterName(
    locations,
    data.locationId,
    "locationId",
    "locationName",
    "name",
  );

  // CONTACT HELPERS
  const getContactValue = (contactTypeName, fallbackIndex) => {
    const contact = contacts.find(
      (item) =>
        String(item?.contactTypeName || "").toUpperCase() ===
        contactTypeName.toUpperCase(),
    );
    if (contact?.contactValue) return displayValue(contact.contactValue);
    return displayValue(contacts[fallbackIndex]?.contactValue);
  };

  const primaryEmail = getContactValue("PRIMARY_EMAIL", 0);
  const primaryPhone = getContactValue("PRIMARY_PHONE", 1);
  const alternateEmail = getContactValue("ALTERNATE_EMAIL", 2);
  const alternatePhone = getContactValue("ALTERNATE_PHONE", 3);

  // ADDRESS HELPERS
  const getAddress = (addressType) =>
    addresses.find(
      (address) =>
        String(address?.addressTypeName || "").toUpperCase() ===
        addressType.toUpperCase(),
    ) || null;

  const permanentAddress = getAddress("PERMANENT") || addresses[0] || null;
  const currentAddress = getAddress("CURRENT") || addresses[1] || null;

  const formatAddress = (address) => {
    if (!address) return "N/A";
    const parts = [
      address.addressLine1,
      address.addressLine2,
      address.city,
      address.state,
      address.country,
      address.zipCode || address.zipcode,
    ].filter(
      (val) => val !== null && val !== undefined && String(val).trim() !== "",
    );

    return parts.length ? parts.join(", ") : "N/A";
  };

  const BACKEND_API_URL =
    process.env.REACT_APP_API_URL || "http://localhost:8080";
  const getDocumentUrl = (fileUrl) => {
    if (!fileUrl) return "";
    if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://"))
      return fileUrl;
    return `${BACKEND_API_URL}${fileUrl.startsWith("/") ? "" : "/"}${fileUrl}`;
  };

  const toggleSection = (sectionId) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const handleEdit = (step) => {
    if (isLocked) return;
    if (typeof setCurrentStep === "function") {
      setCurrentStep(step);
    }
  };

  const Field = ({ label, value, fullWidth = false }) => {
    const resolvedValue = displayValue(value);
    const isEmpty = resolvedValue === "N/A";

    return (
      <div
        className={`employee-review-field ${fullWidth ? "employee-review-field-full" : ""}`}
      >
        <span className="employee-review-field-label">{label}</span>
        <span
          className={`employee-review-field-value ${isEmpty ? "employee-review-empty-value" : ""}`}
        >
          {resolvedValue}
        </span>
      </div>
    );
  };

  const SectionHeader = ({
    title,
    step,
    sectionId,
    accentClass,
    description,
  }) => {
    const isExpanded = Boolean(expandedSections[sectionId]);

    return (
      <div
        className={`employee-review-card-header ${accentClass} ${isExpanded ? "is-expanded" : ""}`}
      >
        <button
          type="button"
          className="employee-review-section-toggle"
          onClick={() => toggleSection(sectionId)}
          aria-expanded={isExpanded}
          aria-controls={`employee-review-panel-${sectionId}`}
        >
          <span className="employee-review-header-icon">
            {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
          </span>
          <span className="employee-review-header-text">
            <span className="employee-review-card-title">{title}</span>
            <span className="employee-review-card-subtitle">{description}</span>
          </span>
        </button>

        {step && (
          <button
            type="button"
            className="employee-review-edit-button"
            disabled={isLocked}
            onClick={() => handleEdit(step)}
            title={
              isLocked
                ? "Submitted applications cannot be edited"
                : `Edit ${title}`
            }
          >
            <FiEdit2 />
            <span>Edit</span>
          </button>
        )}
      </div>
    );
  };

  const Section = ({
    title,
    step,
    sectionId,
    accentClass,
    description,
    children,
  }) => {
    const isExpanded = Boolean(expandedSections[sectionId]);

    return (
      <section
        className={`employee-review-card ${accentClass} ${isExpanded ? "is-expanded" : "is-collapsed"}`}
      >
        <SectionHeader
          title={title}
          step={step}
          sectionId={sectionId}
          accentClass={`header-${sectionId}`}
          description={description}
        />
        {isExpanded && (
          <div
            id={`employee-review-panel-${sectionId}`}
            className="employee-review-card-body"
          >
            {children}
          </div>
        )}
      </section>
    );
  };

  const EmptyState = ({ message }) => (
    <div className="employee-review-empty-state">
      <FiAlertCircle />
      <span>{message}</span>
    </div>
  );

  return (
    <div className="employee-review-container">
      <div className="employee-review-page-header">
        <div>
          <h2>Review Employee Information</h2>
          <p>
            Please review all details carefully before submitting the employee
            record.
          </p>
        </div>
      </div>

      {isRecheckRequired && (
        <div className="employee-review-recheck-box">
          <div className="employee-review-recheck-header">
            <span className="employee-review-recheck-icon">
              <FiAlertCircle />
            </span>
            <div>
              <h3>Application Returned For Recheck</h3>
              <p>
                Please review and correct the information mentioned below before
                submitting again.
              </p>
            </div>
          </div>
          <div className="employee-review-recheck-reason">
            <strong>Reason for Recheck</strong>
            <p>{displayValue(recheckReason)}</p>
          </div>
        </div>
      )}

      {/* STEP 1: PERSONAL INFORMATION */}
      <Section
        title="Personal Information"
        step={1}
        sectionId="personal"
        accentClass="accent-blue"
        description="Name, gender, nationality and birth year"
      >
        <div className="employee-review-grid">
          <Field label="First Name" value={capitalizeWords(data.firstName)} />
          <Field label="Middle Name" value={capitalizeWords(data.middleName)} />
          <Field label="Last Name" value={capitalizeWords(data.lastName)} />
          <Field label="Gender" value={genderName} />
          <Field label="Birth Year" value={data.birthYear} />
          <Field label="Nationality" value={nationalityName} />
        </div>
      </Section>

      {/* STEP 2: CONTACT INFORMATION */}
      <Section
        title="Contact Information"
        step={2}
        sectionId="contact"
        accentClass="accent-indigo"
        description="Primary and alternate contact details"
      >
        <div className="employee-review-grid">
          <Field label="Primary Email" value={primaryEmail} />
          <Field label="Primary Phone" value={formatPhone(primaryPhone)} />
          <Field label="Alternate Email" value={alternateEmail} />
          <Field label="Alternate Phone" value={formatPhone(alternatePhone)} />
        </div>
      </Section>

      {/* STEP 3: ADDRESS INFORMATION */}
      <Section
        title="Address Information"
        step={3}
        sectionId="address"
        accentClass="accent-purple"
        description="Permanent and current residential addresses"
      >
        <div className="employee-review-address-section">
          <h4>Permanent Address</h4>
          <div className="employee-review-grid">
            <Field
              label="Complete Address"
              value={formatAddress(permanentAddress)}
              fullWidth
            />
            <Field
              label="Address Line 1"
              value={permanentAddress?.addressLine1}
            />
            <Field
              label="Address Line 2"
              value={permanentAddress?.addressLine2}
            />
            <Field label="Country" value={permanentAddress?.country} />
            <Field label="State" value={permanentAddress?.state} />
            <Field label="City" value={permanentAddress?.city} />
            <Field
              label="Zip Code"
              value={permanentAddress?.zipCode || permanentAddress?.zipcode}
            />
          </div>
        </div>

        <div className="employee-review-address-divider" />

        <div className="employee-review-address-section">
          <div className="employee-review-address-title-row">
            <h4>Current Address</h4>
            <span className="employee-review-same-address">
              Same As Permanent: {displayBoolean(data.sameAsPermanent)}
            </span>
          </div>
          <div className="employee-review-grid">
            <Field
              label="Complete Address"
              value={formatAddress(currentAddress)}
              fullWidth
            />
            <Field
              label="Address Line 1"
              value={currentAddress?.addressLine1}
            />
            <Field
              label="Address Line 2"
              value={currentAddress?.addressLine2}
            />
            <Field label="Country" value={currentAddress?.country} />
            <Field label="State" value={currentAddress?.state} />
            <Field label="City" value={currentAddress?.city} />
            <Field
              label="Zip Code"
              value={currentAddress?.zipCode || currentAddress?.zipcode}
            />
          </div>
        </div>
      </Section>

      {/* STEP 4: EDUCATION DETAILS */}
      <Section
        title="Education Details"
        step={4}
        sectionId="education"
        accentClass="accent-blue"
        description={`${educations.length} education record(s)`}
      >
        {educations.length > 0 ? (
          <div className="employee-review-repeat-container">
            {educations.map((education, index) => (
              <div
                key={education.educationId || index}
                className="employee-review-repeat-block"
              >
                <div className="employee-review-repeat-title">
                  Education Record {index + 1}
                </div>
                <div className="employee-review-grid employee-review-grid-four">
                  <Field
                    label="Qualification"
                    value={education?.qualification}
                  />
                  <Field label="Institute" value={education?.instituteName} />
                  <Field
                    label="Field Of Study"
                    value={education?.fieldOfStudy}
                  />
                  <Field label="Passing Year" value={education?.passingYear} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState message="No education history provided." />
        )}
      </Section>

      {/* STEP 5: WORK EXPERIENCE */}
      <Section
        title="Work Experience"
        step={5}
        sectionId="experience"
        accentClass="accent-amber"
        description={
          meaningfulWorkExperiences.length > 0
            ? `${meaningfulWorkExperiences.length} experience record(s)`
            : "No work experience added"
        }
      >
        {meaningfulWorkExperiences.length > 0 ? (
          <div className="employee-review-repeat-container">
            {meaningfulWorkExperiences.map((experience, index) => (
              <div
                key={experience.experienceId || index}
                className="employee-review-repeat-block"
              >
                <div className="employee-review-repeat-title">
                  Experience Record {index + 1}
                </div>
                <div className="employee-review-grid employee-review-grid-four">
                  <Field label="Company Name" value={experience.companyName} />
                  <Field label="Designation" value={experience.designation} />
                  <Field label="Start Date" value={experience.startDate} />
                  <Field
                    label="End Date"
                    value={
                      experience.currentlyWorking === true ||
                      String(experience.currentlyWorking).toLowerCase() ===
                        "true"
                        ? "Currently Working"
                        : experience.endDate
                    }
                  />
                  <Field label="Skills Used" value={experience.skillsUsed} />
                  <Field
                    label="Job Description"
                    value={experience.jobDescription}
                    fullWidth
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="employee-review-no-experience">
            <div className="employee-review-no-experience-icon">
              <FiAlertCircle />
            </div>
            <h4>No work experience added yet</h4>
            <p>
              If you have previous work experience, you can add company,
              designation, and dates.
            </p>
            <button
              type="button"
              className="employee-review-add-experience-button"
              disabled={isLocked}
              onClick={() => handleEdit(5)}
            >
              + Add Work Experience
            </button>
          </div>
        )}
      </Section>

      {/* STEP 6: VISA INFORMATION */}
      <Section
        title="Visa Information"
        step={6}
        sectionId="visa"
        accentClass="accent-teal"
        description={`${visas.length} visa record(s)`}
      >
        {visas.length > 0 ? (
          <div className="employee-review-repeat-container">
            {visas.map((visa, index) => (
              <div
                key={visa.visaId || index}
                className="employee-review-repeat-block"
              >
                <div className="employee-review-repeat-title">
                  Visa Record {index + 1}
                </div>
                <div className="employee-review-grid">
                  <Field label="Visa Type" value={visa?.visaType} />
                  <Field label="EAD Type" value={visa?.eadType} />
                  <Field label="Other EAD Type" value={visa?.otherEadType} />
                  <Field
                    label="Visa Expiry Date"
                    value={visa?.visaExpiryDate}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState message="No visa information provided." />
        )}
      </Section>

      {/* STEP 7: DOCUMENTS */}
      <Section
        title="Documents"
        step={7}
        sectionId="documents"
        accentClass="accent-teal"
        description={`${documents.length} document record(s)`}
      >
        {documents.length > 0 ? (
          <div className="employee-review-document-grid">
            {documents.map((doc, index) => (
              <div
                key={doc.documentId || index}
                className="employee-review-document-card"
              >
                <div className="employee-review-document-card-top">
                  <span>{displayValue(doc?.documentType)}</span>
                </div>
                <div className="employee-review-document-details">
                  <div>
                    <span>File Name</span>
                    <strong>{displayValue(doc?.fileName)}</strong>
                  </div>
                  {doc?.fileUrl && (
                    <div>
                      <a
                        href={getDocumentUrl(doc.fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="employee-review-doc-link"
                      >
                        View Document
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState message="No documents provided." />
        )}
      </Section>

      {/* STEP 8: EMERGENCY CONTACTS */}
      <Section
        title="Emergency Contacts"
        step={8}
        sectionId="emergency"
        accentClass="accent-danger"
        description={`${emergencyContacts.length} emergency contact(s)`}
      >
        {emergencyContacts.length > 0 ? (
          <div className="employee-review-repeat-container">
            {emergencyContacts.map((contact, index) => {
              const contactAddress = [
                contact?.addressLine1,
                contact?.addressLine2,
                contact?.city,
                contact?.state,
                contact?.country,
                contact?.zipcode || contact?.zipCode,
              ]
                .filter(
                  (v) =>
                    v !== null && v !== undefined && String(v).trim() !== "",
                )
                .join(", ");

              return (
                <div
                  key={contact.emergencyContactId || index}
                  className="employee-review-repeat-block"
                >
                  <div className="employee-review-repeat-title">
                    Emergency Contact {index + 1}
                  </div>
                  <div className="employee-review-grid">
                    <Field
                      label="Contact Name"
                      value={contact?.contactName || contact?.name}
                    />
                    <Field label="Relationship" value={contact?.relationship} />
                    <Field
                      label="Phone Number"
                      value={formatPhone(contact?.phoneNumber)}
                    />
                    <Field
                      label="Address"
                      value={contactAddress || "N/A"}
                      fullWidth
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState message="No emergency contacts provided." />
        )}
      </Section>

      {/* STEP 9: EMPLOYMENT DETAILS */}
      <Section
        title="Employment Details"
        step={9}
        sectionId="employment"
        accentClass="accent-blue"
        description="Employee Code, Department, Joining Date & Status"
      >
        <div className="employee-review-grid">
          <Field label="Employee Code" value={data.employeeCode} />
          <Field
            label="Company Email"
            value={
              data.workEmailLocal ? `${data.workEmailLocal}@evaitcs.com` : ""
            }
          />
          <Field label="Joining Date" value={data.joiningDate} />
          <Field label="Department" value={departmentName} />
          <Field label="Designation" value={designationName} />
          <Field label="Employment Type" value={data.employmentType} />
          <Field label="Work Mode" value={workModeName} />
          <Field label="Location" value={locationName} />
        </div>
      </Section>

      {isLocked && (
        <div className="employee-review-submitted-box">
          <span className="employee-review-submitted-icon">
            <FiCheckCircle />
          </span>
          <div>
            <h3>Information Submitted</h3>
            <p>
              This employee profile has already been submitted. Editing is
              disabled.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeeReviewSection;
