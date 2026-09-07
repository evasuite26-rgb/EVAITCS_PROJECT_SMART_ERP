import React from "react";

import CommonRegistrationForm from "./CommonRegistrationForm";

function MainRegistrationForm({

    // =====================================================
    // COMMON FORM STATE
    // =====================================================

    formData,
    setFormData,

    currentStep,
    setCurrentStep,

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

    handleChange,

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

    // =====================================================
    // FORM MODE
    // =====================================================

    isUpdate = false,

    // =====================================================
    // ROLE-SPECIFIC CONTENT
    // =====================================================

    children,

}) {

    return (

        <div className="main-registration-form">

            {/* =============================================
                COMMON REGISTRATION
            ============================================= */}

            <CommonRegistrationForm

                currentStep={currentStep}

                formData={formData}
                setFormData={setFormData}

                errors={errors}

                handleChange={handleChange}

                genders={genders}
                nationalities={nationalities}

                emailError={emailError}
                setEmailError={setEmailError}

                handleArrayChange={
                    handleArrayChange
                }

                handleContactChange={
                    handleContactChange
                }

                handleAddressChange={
                    handleAddressChange
                }

                handleSameAsPermanent={
                    handleSameAsPermanent
                }

                handleEducationChange={
                    handleEducationChange
                }

                handleExperienceChange={
                    handleExperienceChange
                }

                handleVisaChange={
                    handleVisaChange
                }

                handleDocumentChange={
                    handleDocumentChange
                }

                handleDocumentFileChange={
                    handleDocumentFileChange
                }

                handleEmergencyContactChange={
                    handleEmergencyContactChange
                }

                addEducation={addEducation}

                removeEducation={
                    removeEducation
                }

                addWorkExperience={
                    addWorkExperience
                }

                removeExperience={
                    removeExperience
                }

                addVisa={addVisa}

                removeVisa={removeVisa}

                addDocument={addDocument}

                removeDocument={
                    removeDocument
                }

                isUpdate={isUpdate}

            />

            {/* =============================================
                ROLE SPECIFIC CONTENT
            ============================================= */}

            {children}

        </div>

    );

}

export default MainRegistrationForm;