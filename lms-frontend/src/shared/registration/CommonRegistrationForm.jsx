import React from "react";

import PersonalInformationSection
    from "../../employee/components/person/PersonalInformationSection";

import ContactSection
    from "../../employee/components/person/ContactSection";

import AddressSection
    from "../../employee/components/person/AddressSection";

import EducationSection
    from "../../employee/components/person/EducationSection";

import WorkExperienceSection
    from "../../employee/components/person/WorkExperienceSection";

import VisaSection
    from "../../employee/components/person/VisaSection";

import DocumentSection
    from "../../employee/components/person/DocumentSection";

import EmergencyContactSection
    from "../../employee/components/person/EmergencyContactSection";


function CommonRegistrationForm({
                                    // =====================================================
                                    // COMMON FORM DATA
                                    // =====================================================
                                    formData,
                                    setFormData,
                                    handleChange,
                                    errors = {},
                                    // =====================================================
                                    // COMMON MASTER DATA
                                    // =====================================================
                                    genders = [],
                                    nationalities = [],

                                    // =====================================================
                                    // EMAIL
                                    // =====================================================
                                    emailError = "",
                                    setEmailError = () => {},

                                    // =====================================================
                                    // COMMON HANDLERS
                                    // =====================================================
                                    handleArrayChange,
                                    handleContactChange,
                                    handleAddressChange,
                                    handleSameAsPermanent,
                                    handleEducationChange,
                                    handleExperienceChange,
                                    handleVisaChange,
                                    handleDocumentChange,
                                    handleDocumentFileChange,
                                    handleEmergencyContactChange,

                                    // =====================================================
                                    // ARRAY OPERATIONS
                                    // =====================================================
                                    addEducation,
                                    removeEducation,
                                    addWorkExperience,
                                    removeExperience,
                                    addVisa,
                                    removeVisa,
                                    addDocument,
                                    removeDocument,
                                    replaceIdProofType,

                                    // =====================================================
                                    // FORM MODE
                                    // =====================================================
                                    isUpdate = false,

                                    // =====================================================
                                    // CURRENT STEP
                                    // =====================================================
                                    currentStep = 1,
                                }) {

    // =====================================================
    // REQUIRED FIELD STYLE
    // =====================================================

    const starStyle = {
        color: "red",
        fontWeight: "bold",
        marginLeft: "2px",
    };


    // =====================================================
    // STEP 1 — PERSONAL
    // =====================================================

    if (currentStep === 1) {
        return (
            <PersonalInformationSection
                formData={formData}
                handleChange={handleChange}
                setFormData={setFormData}
                genders={genders}
                nationalities={nationalities}
                starStyle={starStyle}
                isUpdate={isUpdate}
                errors={errors}
            />
        );
    }


    // =====================================================
    // STEP 2 — CONTACT
    // =====================================================

    if (currentStep === 2) {
        return (
            <ContactSection
                formData={formData}
                handleArrayChange={handleArrayChange}
                handleContactChange={handleContactChange}
                starStyle={starStyle}
                isUpdate={isUpdate}
                emailError={emailError}
                setEmailError={setEmailError}
                errors={errors}
            />
        );
    }


    // =====================================================
    // STEP 3 — ADDRESS
    // =====================================================

    if (currentStep === 3) {
        return (
            <AddressSection
                formData={formData}
                handleAddressChange={handleAddressChange}
                handleSameAsPermanent={handleSameAsPermanent}
                starStyle={starStyle}
                isUpdate={isUpdate}
                errors={errors}
            />
        );
    }


    // =====================================================
    // STEP 4 — EDUCATION
    // =====================================================

    if (currentStep === 4) {
        return (
            <EducationSection
                formData={formData}
                handleArrayChange={handleArrayChange}
                handleEducationChange={handleEducationChange}
                addEducation={addEducation}
                removeEducation={removeEducation}
                starStyle={starStyle}
                isUpdate={isUpdate}
                errors={errors}
            />
        );
    }


    // =====================================================
    // STEP 5 — EXPERIENCE
    // =====================================================

    if (currentStep === 5) {
        return (
            <WorkExperienceSection
                formData={formData}
                handleArrayChange={handleArrayChange}
                handleExperienceChange={handleExperienceChange}
                addExperience={addWorkExperience}
                removeExperience={removeExperience}
                starStyle={starStyle}
                isUpdate={isUpdate}
                errors={errors}
            />
        );
    }


    // =====================================================
    // STEP 6 — VISA
    // =====================================================

    if (currentStep === 6) {
        return (
            <VisaSection
                formData={formData}
                handleArrayChange={handleArrayChange}
                handleVisaChange={handleVisaChange}
                addVisa={addVisa}
                removeVisa={removeVisa}
                starStyle={starStyle}
                isUpdate={isUpdate}
                errors={errors}
                nationalities={nationalities}
            />
        );
    }


    // =====================================================
    // STEP 7 — DOCUMENTS
    // =====================================================

    // Added by Srishti Nigam | 04-Dec-2026 - Document upload re-enabled on the Update Employee form
    // (the temporary isUpdate guard is removed because the app is now deployed on AWS).

    if (currentStep === 7) {
        return (
            <DocumentSection
                formData={formData}
                handleArrayChange={handleArrayChange}
                handleDocumentChange={handleDocumentChange}
                handleDocumentFileChange={handleDocumentFileChange}
                addDocument={addDocument}
                removeDocument={removeDocument}
                replaceIdProofType={replaceIdProofType}
                starStyle={starStyle}
                isUpdate={isUpdate}
                errors={errors}
            />
        );
    }


    // =====================================================
    // STEP 8 — EMERGENCY CONTACT
    // =====================================================

    if (currentStep === 8) {
        return (
            <EmergencyContactSection
                formData={formData}
                handleArrayChange={handleArrayChange}
                handleEmergencyContactChange={
                    handleEmergencyContactChange
                }
                starStyle={starStyle}
                isUpdate={isUpdate}
                errors={errors}
            />
        );
    }


    // =====================================================
    // INVALID / UNKNOWN STEP
    // =====================================================

    return null;
}


export default CommonRegistrationForm;