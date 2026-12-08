import React, { useEffect } from "react";
import "../../styles/employeefrom.css";


function PersonalInformationSection({
                                        formData,
                                        handleChange,
                                        setFormData,
                                        genders,
                                        nationalities,
                                        starStyle,
                                        isUpdate = false,
                                        errors = {},
                                    }) {

    const currentYear = new Date().getUTCFullYear();

    const years = Array.from(
        { length: currentYear - 1950 + 1 },
        (_, index) => currentYear - index
    );


    // =====================================================
    // ERROR STYLE HELPER
    // =====================================================

    const getFieldClassName = (fieldName) => {
        return errors?.[fieldName]
            ? "input-error"
            : "";
    };


    // =====================================================
    // SAFE VALUES
    // =====================================================

    const genderId =
        formData?.genderId ?? "";

    const nationalityId =
        formData?.nationalityId ?? "";

    const birthYear =
        formData?.birthYear ?? "";

    // Added by Shweta
// Default nationality to United States for a new form only.
// Existing/update nationality selection is preserved.
    useEffect(() => {
        if (
            isUpdate ||
            formData?.nationalityId ||
            !nationalities?.length
        ) {
            return;
        }

        const unitedStates = nationalities.find(
            (nationality) =>
                nationality?.nationalityName?.trim().toLowerCase() ===
                "united states"
        );

        if (unitedStates?.nationalityId) {
            setFormData((previous) => ({
                ...previous,
                nationalityId: unitedStates.nationalityId,
            }));
        }
    }, [
        isUpdate,
        formData?.nationalityId,
        nationalities,
        setFormData,
    ]);


    return (
        <>

            <h3 className="form-section-title">
                Personal Information
            </h3>


            <div className="form-grid">


                {/* =====================================================
                    FIRST NAME
                ===================================================== */}

                <div className="form-group">

                    <label>
                        First Name{" "}
                        <span style={starStyle}>
                            *
                        </span>
                    </label>

                    <input
                        type="text"
                        name="firstName"
                        value={formData?.firstName ?? ""}
                        onChange={handleChange}
                        placeholder="First Name"
                        autoComplete="given-name"
                        required
                        disabled={isUpdate}
                        className={getFieldClassName("firstName")}
                    />

                    {errors?.firstName && (
                        <small className="field-error">
                            {errors.firstName}
                        </small>
                    )}

                    {isUpdate && (
                        <small>
                            First name cannot be changed.
                        </small>
                    )}

                </div>


                {/* =====================================================
                    MIDDLE NAME
                ===================================================== */}

                <div className="form-group">

                    <label>
                        Middle Name
                    </label>

                    <input
                        type="text"
                        name="middleName"
                        value={formData?.middleName ?? ""}
                        onChange={handleChange}
                        placeholder="Middle Name"
                        autoComplete="additional-name"
                        disabled={isUpdate}
                    />

                    {isUpdate && (
                        <small>
                            Middle name cannot be changed.
                        </small>
                    )}

                </div>


                {/* =====================================================
                    LAST NAME
                ===================================================== */}

                <div className="form-group">

                    <label style={{ fontSize: "20px" }}>

                        Last Name

                        <span style={starStyle}>
                            *
                        </span>

                    </label>

                    <input
                        type="text"
                        name="lastName"
                        value={formData?.lastName ?? ""}
                        onChange={handleChange}
                        placeholder="Last Name"
                        autoComplete="family-name"
                        disabled={isUpdate}
                        className={getFieldClassName("lastName")}
                    />

                    {errors?.lastName && (
                        <small className="field-error">
                            {errors.lastName}
                        </small>
                    )}

                    {isUpdate && (
                        <small>
                            Last name cannot be changed.
                        </small>
                    )}

                </div>


                {/* =====================================================
                    GENDER
                ===================================================== */}

                <div className="form-group">

                    <label>
                        Gender{" "}

                        <span style={starStyle}>
                            *
                        </span>

                    </label>


                    <select
                        name="genderId"
                        value={
                            genderId === null ||
                            genderId === undefined
                                ? ""
                                : String(genderId)
                        }
                        onChange={handleChange}
                        required
                        className={getFieldClassName("genderId")}
                    >

                        <option value="">
                            Select Gender
                        </option>


                        {genders?.map(
                            (gender) => (

                                <option
                                    key={gender.genderId}
                                    value={String(gender.genderId)}
                                >
                                    {gender.genderName}
                                </option>

                            )
                        )}

                    </select>


                    {errors?.genderId && (
                        <small className="field-error">
                            {errors.genderId}
                        </small>
                    )}

                </div>


                {/* =====================================================
                    BIRTH YEAR
                ===================================================== */}

                <div className="form-group">

                    <label>
                        Birth Year
                    </label>

                    <select
                        name="birthYear"
                        value={
                            birthYear === null ||
                            birthYear === undefined
                                ? ""
                                : String(birthYear)
                        }
                        onChange={handleChange}
                    >

                        <option value="">
                            Select Birth Year
                        </option>

                        {years.map((year) => (

                            <option
                                key={year}
                                value={year}
                            >
                                {year}
                            </option>

                        ))}

                    </select>

                </div>

                {/* =====================================================
                    NATIONALITY
                ===================================================== */}

                <div className="form-group">

                    <label>

                        Birth Place{" "}

                        <span style={starStyle}>
                            *
                        </span>

                    </label>


                    <select
                        name="nationalityId"
                        value={
                            nationalityId === null ||
                            nationalityId === undefined
                                ? ""
                                : String(nationalityId)
                        }
                        onChange={handleChange}
                        required
                        className={
                            getFieldClassName(
                                "nationalityId"
                            )
                        }
                    >

                        <option value="">
                            Select Nationality
                        </option>


                        {nationalities?.map(
                            (nationality) => (

                                <option
                                    key={
                                        nationality.nationalityId
                                    }
                                    value={
                                        String(
                                            nationality.nationalityId
                                        )
                                    }
                                >

                                    {
                                        nationality.nationalityName
                                    }

                                </option>

                            )
                        )}

                    </select>


                    {errors?.nationalityId && (
                        <small className="field-error">
                            {errors.nationalityId}
                        </small>
                    )}

                </div>
            </div>

        </>
    );
}


export default PersonalInformationSection;