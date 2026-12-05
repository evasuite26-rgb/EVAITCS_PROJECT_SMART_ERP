import React, { useState } from "react";
import {
    FiChevronDown,
    FiChevronUp,
    FiEdit2,
    FiCheckCircle,
    FiAlertCircle
} from "react-icons/fi";

import "../styles/studentReviewSection.css";

function StudentReviewSection({
                                  formData,
                                  genders = [],
                                  nationalities = [],
                                  policies = [],
                                  setCurrentStep,
                                  isSubmitted = false,
                                  status = "",
                                  recheckReason = ""
                              }) {
    const [expandedSections, setExpandedSections] = useState({});

    // Added by Shweta - 2026-10-22
    // SAFE DATA
    const data = formData || {};
    const contacts = Array.isArray(data.contacts) ? data.contacts : [];
    const addresses = Array.isArray(data.addresses) ? data.addresses : [];
    const educations = Array.isArray(data.educations) ? data.educations : [];
    const workExperiences = Array.isArray(data.workExperiences)
        ? data.workExperiences
        : [];

    // Added by Shweta - 2026-10-22
    // Ignore empty/default work-experience objects.
    const hasMeaningfulValue = (value) =>
        value !== null &&
        value !== undefined &&
        String(value).trim() !== "";

    const meaningfulWorkExperiences = workExperiences.filter((experience) => {
        if (!experience || typeof experience !== "object") {
            return false;
        }

        return [
                experience.companyName,
                experience.designation,
                experience.startDate,
                experience.endDate,
                experience.skillsUsed,
                experience.jobDescription
            ].some(hasMeaningfulValue) ||
            experience.currentlyWorking === true ||
            String(experience.currentlyWorking).toLowerCase() === "true";
    });

    const visas = Array.isArray(data.visas) ? data.visas : [];
    const documents = Array.isArray(data.documents) ? data.documents : [];
    const emergencyContacts = Array.isArray(data.emergencyContacts)
        ? data.emergencyContacts
        : [];

    const isRecheckRequired =
        String(status || "").trim().toUpperCase() === "RECHECK_REQUIRED";

    const isLocked = isSubmitted && !isRecheckRequired;

    const displayValue = (value) => {
        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {
            return "N/A";
        }

        return String(value);
    };

    const displayBoolean = (value) => {
        if (value === null || value === undefined || value === "") {
            return "N/A";
        }

        return value === true || value === "true" || value === 1
            ? "Yes"
            : "No";
    };

    const formatPhone = (value) => {
        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {
            return "N/A";
        }

        const digits = String(value).replace(/\D/g, "").slice(0, 10);

        if (digits.length === 10) {
            return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
        }

        return displayValue(value);
    };

    const capitalizeWords = (value) => {
        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {
            return "N/A";
        }

        return String(value)
            .trim()
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getMasterName = (list, id, idField, ...nameFields) => {
        if (id === null || id === undefined || id === "") {
            return "N/A";
        }

        const item = list.find(
            (entry) => String(entry?.[idField]) === String(id)
        );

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

    const genderName = getMasterName(
        genders,
        data.genderId,
        "genderId",
        "genderName",
        "name"
    );

    const nationalityName = getMasterName(
        nationalities,
        data.nationalityId,
        "nationalityId",
        "nationalityName",
        "name"
    );

    const getContactValue = (contactTypeName) => {
        const contact = contacts.find(
            (item) =>
                String(item?.contactTypeName || "").toUpperCase() ===
                contactTypeName.toUpperCase()
        );

        return displayValue(contact?.contactValue);
    };

    const primaryEmail = getContactValue("PRIMARY_EMAIL");
    const primaryPhone = getContactValue("PRIMARY_PHONE");
    const alternateEmail = getContactValue("ALTERNATE_EMAIL");
    const alternatePhone = getContactValue("ALTERNATE_PHONE");

    const getAddress = (addressType) =>
        addresses.find(
            (address) =>
                String(address?.addressTypeName || "").toUpperCase() ===
                addressType.toUpperCase()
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
            address.zipcode || address.zipCode
        ].filter(
            (value) =>
                value !== null &&
                value !== undefined &&
                String(value).trim() !== ""
        );

        return parts.length ? parts.join(", ") : "N/A";
    };

    const getVisaName = (visaType) => {
        if (!visaType) return "N/A";

        const normalized = String(visaType).trim().toUpperCase();

        if (normalized === "US_CITIZEN") return "US Citizen";
        if (normalized === "GREEN_CARD") return "Green Card";
        if (normalized === "EAD") return "EAD";

        return displayValue(visaType);
    };

    // Added by Shweta - 2026-10-22
    // Toggle only the selected section.
    const toggleSection = (sectionId) => {
        setExpandedSections((previous) => ({
            ...previous,
            [sectionId]: !previous[sectionId]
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
                className={`student-review-field ${
                    fullWidth ? "student-review-field-full" : ""
                }`}
            >
                <span className="student-review-field-label">
                    {label}
                </span>

                <span
                    className={`student-review-field-value ${
                        isEmpty ? "student-review-empty-value" : ""
                    }`}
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
                               showEdit = true
                           }) => {
        const isExpanded = Boolean(expandedSections[sectionId]);

        return (
            <div
                className={`student-review-card-header ${accentClass} ${
                    isExpanded ? "is-expanded" : ""
                }`}
            >
                <button
                    type="button"
                    className="student-review-section-toggle"
                    onClick={() => toggleSection(sectionId)}
                    aria-expanded={isExpanded}
                    aria-controls={`student-review-panel-${sectionId}`}
                >
                    <span className="student-review-header-icon">
                        {isExpanded ? (
                            <FiChevronUp />
                        ) : (
                            <FiChevronDown />
                        )}
                    </span>

                    <span className="student-review-header-text">
                        <span className="student-review-card-title">
                            {title}
                        </span>

                        <span className="student-review-card-subtitle">
                            {description}
                        </span>
                    </span>

                </button>

                {showEdit && (
                    <button
                        type="button"
                        className="student-review-edit-button"
                        disabled={isLocked}
                        onClick={() => handleEdit(step)}
                        title={
                            isLocked
                                ? "Submitted applications cannot be edited"
                                : `Edit ${title}`
                        }
                    >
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
                         showEdit = true,
                         children
                     }) => {
        const isExpanded = Boolean(expandedSections[sectionId]);

        return (
            <section
                className={`student-review-card ${accentClass} ${
                    isExpanded ? "is-expanded" : "is-collapsed"
                }`}
            >
                <SectionHeader
                    title={title}
                    step={step}
                    sectionId={sectionId}
                    accentClass={`header-${sectionId}`}
                    description={description}
                    showEdit={showEdit}
                />

                {isExpanded && (
                    <div
                        id={`student-review-panel-${sectionId}`}
                        className="student-review-card-body"
                    >
                        {children}
                    </div>
                )}
            </section>
        );
    };

    const EmptyState = ({ message }) => (
        <div className="student-review-empty-state">
            <FiAlertCircle />
            <span>{message}</span>
        </div>
    );

    const renderDocumentStatus = (document) => {
        const isUploaded =
            document?.file instanceof File ||
            Boolean(
                document?.fileName ||
                document?.personDocumentId ||
                document?.documentId
            );

        return (
            <div
                className={`student-review-document-status ${
                    isUploaded ? "uploaded" : "not-uploaded"
                }`}
            >
                {isUploaded ? <FiCheckCircle /> : <FiAlertCircle />}
                <span>{isUploaded ? "Uploaded / Available" : "Not Uploaded"}</span>
            </div>
        );
    };

    return (
        <div className="student-review-container">
            <div className="student-review-page-header">
                <div>

                    <h2>Review Your Application</h2>


                </div>

            </div>

            {isRecheckRequired && (
                <div className="student-review-recheck-box">
                    <div className="student-review-recheck-header">
                        <span className="student-review-recheck-icon">
                            <FiAlertCircle />
                        </span>

                        <div>
                            <h3>Application Returned For Recheck</h3>
                            <p>
                                Please review and correct the information
                                mentioned below before submitting again.
                            </p>
                        </div>
                    </div>

                    <div className="student-review-recheck-reason">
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
                description="Name, Gender, Birth Place and Birth year"
            >
                <div className="student-review-grid">
                    <Field label="First Name" value={capitalizeWords(data.firstName)} />
                    <Field label="Middle Name" value={capitalizeWords(data.middleName)} />
                    <Field label="Last Name" value={capitalizeWords(data.lastName)} />
                    <Field label="Gender" value={genderName} />
                    <Field label="Birth Place" value={nationalityName} />
                    <Field label="Birth Year" value={data.birthYear} />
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
                <div className="student-review-grid">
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
                description="Permanent and Current residential addresses"
            >
                <div className="student-review-address-section">
                    <h4>Permanent Address</h4>

                    <div className="student-review-grid">
                        <Field
                            label="Complete Address"
                            value={formatAddress(permanentAddress)}
                            fullWidth
                        />
                        <Field label="Address Line 1" value={permanentAddress?.addressLine1} />
                        <Field label="Address Line 2" value={permanentAddress?.addressLine2} />
                        <Field label="Country" value={permanentAddress?.country} />
                        <Field label="State" value={permanentAddress?.state} />
                        <Field label="City" value={permanentAddress?.city} />
                        <Field
                            label="Zip Code"
                            value={permanentAddress?.zipcode || permanentAddress?.zipCode}
                        />
                    </div>
                </div>

                <div className="student-review-address-divider" />

                <div className="student-review-address-section">
                    <div className="student-review-address-title-row">
                        <h4>Current Address</h4>

                        <span className="student-review-same-address">
                            Same As Permanent: {displayBoolean(data.sameAsPermanent)}
                        </span>
                    </div>

                    <div className="student-review-grid">
                        <Field
                            label="Complete Address"
                            value={formatAddress(currentAddress)}
                            fullWidth
                        />
                        <Field label="Address Line 1" value={currentAddress?.addressLine1} />
                        <Field label="Address Line 2" value={currentAddress?.addressLine2} />
                        <Field label="Country" value={currentAddress?.country} />
                        <Field label="State" value={currentAddress?.state} />
                        <Field label="City" value={currentAddress?.city} />
                        <Field
                            label="Zip Code"
                            value={currentAddress?.zipcode || currentAddress?.zipCode}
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
                    <div className="student-review-repeat-container">
                        {educations.map((education, index) => (
                            <div
                                key={education.educationId || index}
                                className="student-review-repeat-block"
                            >
                                <div className="student-review-repeat-title">
                                    Education Record {index + 1}
                                </div>

                                <div className="student-review-grid student-review-grid-four">
                                    <Field label="Qualification" value={education?.qualification} />
                                    <Field label="Institute" value={education?.instituteName} />
                                    <Field label="Field Of Study" value={education?.fieldOfStudy} />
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
                    <div className="student-review-repeat-container">
                        {meaningfulWorkExperiences.map((experience, index) => (
                            <div
                                key={experience.experienceId || index}
                                className="student-review-repeat-block"
                            >
                                <div className="student-review-repeat-title">
                                    Experience Record {index + 1}
                                </div>

                                <div className="student-review-grid student-review-grid-four">
                                    <Field
                                        label="Company Name"
                                        value={experience.companyName}
                                    />

                                    <Field
                                        label="Designation"
                                        value={experience.designation}
                                    />

                                    <Field
                                        label="Start Date"
                                        value={experience.startDate}
                                    />

                                    <Field
                                        label="End Date"
                                        value={
                                            experience.currentlyWorking === true ||
                                            String(experience.currentlyWorking).toLowerCase() === "true"
                                                ? "Currently Working"
                                                : experience.endDate
                                        }
                                    />

                                    <Field
                                        label="Skills Used"
                                        value={experience.skillsUsed}
                                    />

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
                    <div className="student-review-no-experience">
                        <div className="student-review-no-experience-icon">
                            <FiAlertCircle />
                        </div>

                        <h4>No work experience added yet</h4>

                        <p>
                            If you have previous work experience, you can add
                            your company, designation, dates and other details.
                        </p>

                        <button
                            type="button"
                            className="student-review-add-experience-button"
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
                    <div className="student-review-repeat-container">
                        {visas.map((visa, index) => {
                            const visaType = String(visa?.visaType || "")
                                .trim()
                                .toUpperCase();

                            const isEAD = visaType === "EAD";
                            const isOtherEAD =
                                isEAD &&
                                String(visa?.eadType || "").toUpperCase() === "OTHER";

                            return (
                                <div
                                    key={visa.visaId || index}
                                    className="student-review-repeat-block"
                                >
                                    <div className="student-review-repeat-title">
                                        Visa Record {index + 1}
                                    </div>

                                    <div className="student-review-grid">
                                        <Field
                                            label="Visa Type"
                                            value={getVisaName(visa?.visaType)}
                                        />

                                        {isEAD && (
                                            <Field label="EAD Type" value={visa?.eadType} />
                                        )}

                                        {isOtherEAD && (
                                            <Field
                                                label="Other EAD Type"
                                                value={visa?.otherEadType}
                                            />
                                        )}

                                        {isEAD && (
                                            <Field
                                                label="Visa Expiry Date"
                                                value={visa?.visaExpiryDate}
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        })}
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
                description={`${
                    documents.filter((document) =>
                        Boolean(
                            document?.file ||
                            document?.personDocumentId ||
                            document?.documentId ||
                            document?.fileName
                        )
                    ).length
                } uploaded document(s)`}
            >
                {(() => {
                    // Show only documents that are actually uploaded or saved.
                    const uploadedDocuments = documents.filter((document) =>
                        Boolean(
                            document?.file ||
                            document?.personDocumentId ||
                            document?.documentId ||
                            document?.fileName
                        )
                    );

                    if (uploadedDocuments.length === 0) {
                        return <EmptyState message="No documents uploaded." />;
                    }

                    return (
                        <div className="student-review-document-grid">
                            {uploadedDocuments.map((document, index) => (
                                <div
                                    key={
                                        document.personDocumentId ||
                                        document.documentId ||
                                        `${document.documentType}-${index}`
                                    }
                                    className="student-review-document-card"
                                >
                                    <div className="student-review-document-card-top">
                            <span>
                                {displayValue(document.documentType)}
                            </span>
                                    </div>

                                    <div className="student-review-document-details">
                                        <div>
                                            <span>File Name</span>
                                            <strong>
                                                {displayValue(
                                                    document.fileName ||
                                                    document.file?.name
                                                )}
                                            </strong>
                                        </div>
                                    </div>

                                    {renderDocumentStatus(document)}
                                </div>
                            ))}
                        </div>
                    );
                })()}
            </Section>

            {/* STEP 8: EMERGENCY CONTACTS */}
            <Section
                title="Emergency Contacts"
                step={8}
                sectionId="emergency"
                accentClass="accent-danger"
                description={`${emergencyContacts.length} emergency contact(s)`}
            >
                {emergencyContacts.some((contact) =>
                    [
                        contact?.contactName,
                        contact?.name,
                        contact?.relationship,
                        contact?.phoneNumber,
                        contact?.addressLine1,
                        contact?.addressLine2,
                        contact?.city,
                        contact?.state,
                        contact?.country,
                        contact?.zipcode
                    ].some(
                        (value) =>
                            value !== null &&
                            value !== undefined &&
                            String(value).trim() !== ""
                    )
                ) ? (
                    <div className="student-review-repeat-container">
                        {emergencyContacts.map((contact, index) => {
                            const hasContact = [
                                contact?.contactName,
                                contact?.name,
                                contact?.relationship,
                                contact?.phoneNumber,
                                contact?.addressLine1,
                                contact?.addressLine2,
                                contact?.city,
                                contact?.state,
                                contact?.country,
                                contact?.zipcode
                            ].some(
                                (value) =>
                                    value !== null &&
                                    value !== undefined &&
                                    String(value).trim() !== ""
                            );

                            if (!hasContact) return null;

                            const contactAddress = [
                                contact?.addressLine1,
                                contact?.addressLine2,
                                contact?.city,
                                contact?.state,
                                contact?.country,
                                contact?.zipcode || contact?.zipCode
                            ]
                                .filter(
                                    (value) =>
                                        value !== null &&
                                        value !== undefined &&
                                        String(value).trim() !== ""
                                )
                                .join(", ");

                            return (
                                <div
                                    key={contact.emergencyContactId || index}
                                    className="student-review-repeat-block"
                                >
                                    <div className="student-review-repeat-title">
                                        Emergency Contact {index + 1}
                                    </div>

                                    <div className="student-review-grid">
                                        <Field
                                            label="Contact Name"
                                            value={contact?.contactName || contact?.name}
                                        />
                                        <Field
                                            label="Relationship"
                                            value={contact?.relationship}
                                        />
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

            {/* Added by Shweta - 2026-12-04 */}
            {/* Read-only policy review history. */}
            {policies.length === 2 && (
                <Section
                    title="Policy Documents & Acknowledgements"
                    step={null}
                    sectionId="policies"
                    accentClass="accent-teal"
                    description={`${
                        policies.filter(policy => policy.reviewed).length
                    } of 2 policy documents reviewed`}
                    showEdit={false}
                >
                    <div className="student-review-policy-list">
                        {policies.map(policy => (
                            <details
                                className="student-review-policy-document"
                                name="student-review-policy"
                                key={policy.policyVersionId}
                            >
                                <summary>
                                    <div>
                                        <strong>{policy.title}</strong>

                                        <span>
                                            Version {policy.version}
                                        </span>
                                    </div>

                                    <span
                                        className={
                                            policy.reviewed
                                                ? "student-review-policy-status reviewed"
                                                : "student-review-policy-status pending"
                                        }
                                    >
                                        {policy.reviewed
                                            ? "Reviewed"
                                            : "Pending Review"}
                                    </span>
                                </summary>

                                <div className="student-review-policy-content">
                                    {policy.content}
                                </div>

                                <label className="student-review-policy-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={policy.reviewed === true}
                                        disabled
                                        readOnly
                                    />

                                    <span>
                                        I have reviewed this policy document.
                                    </span>
                                </label>

                                <div className="student-review-policy-meta">
                                    <span>Version: {policy.version}</span>

                                    <span>
                                        Effective: {
                                            new Date(
                                                policy.effectiveAt
                                            ).toLocaleDateString()
                                        }
                                    </span>
                                </div>
                            </details>
                        ))}
                    </div>
                </Section>
            )}

            {isLocked && (
                <div className="student-review-submitted-box">
                    <span className="student-review-submitted-icon">
                        <FiCheckCircle />
                    </span>

                    <div>
                        <h3>Application Submitted</h3>
                        <p>
                            Your application has already been submitted
                            successfully. Editing is disabled.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

export default StudentReviewSection;
