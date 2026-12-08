import React from "react";

function ContactSection({
                            formData,
                            handleArrayChange,
                            starStyle,
                            isUpdate = false,
                            errors = {},
                        }) {


    const contacts =
        formData?.contacts || [];

    const primaryEmail =
        contacts[0]?.contactValue || "";

    const primaryPhone =
        contacts[1]?.contactValue || "";

    const alternateEmail =
        contacts[2]?.contactValue || "";

    const alternatePhone =
        contacts[3]?.contactValue || "";

    const getContactError = (index) => {

        const keys = [
            `contacts.${index}.contactValue`,
            `contacts[${index}].contactValue`,
            `contact_${index}`,
        ];

        for (const key of keys) {

            if (errors?.[key]) {
                return errors[key];
            }

        }

        return "";

    };

    const errorInputStyle = (error) => {

        if (!error) {
            return {};
        }

        return {
            border: "1px solid #dc3545",
            boxShadow:
                "0 0 0 3px rgba(220,53,69,0.10)",
        };

    };

    const errorMessageStyle = {
        color: "#dc3545",
        fontSize: "12px",
        marginTop: "5px",
        display: "block",
    };

    const primaryEmailError =
        getContactError(0);

    const primaryPhoneError =
        getContactError(1);

        // Added by Shweta for phone formatting
const formatPhoneNumber = (value) => {
    const digits = String(value || "")
        .replace(/\D/g, "")
        .slice(0, 10);

    if (digits.length <= 3) {
        return digits;
    }

    if (digits.length <= 6) {
        return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    }

    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
};

    const handlePhoneChange = (
        index,
        value
    ) => {

        const digits =
            value.replace(/\D/g, "");

        const limited =
            digits.slice(0, 10);

        handleArrayChange(
            "contacts",
            index,
            "contactValue",
            limited
        );

    };

    const handleEmailChange = (
        index,
        value
    ) => {

        handleArrayChange(
            "contacts",
            index,
            "contactValue",
            value.trimStart()
        );

    };

    return (

        <>

            <h3 className="form-section-title">
                Contact Information
            </h3>

            <div className="form-grid">

                {/* PRIMARY EMAIL */}

                <div className="form-group">

                    <label>

                        Primary Email{" "}

                        <span style={starStyle}>
                        *
                    </span>

                    </label>

                    <input
                        type="email"
                        value={primaryEmail}

                        onChange={(e) =>
                            handleEmailChange(
                                0,
                                e.target.value
                            )
                        }

                        placeholder="example@company.com"

                        required

                        autoComplete="email"

                        disabled

                        style={{
                            ...errorInputStyle(
                                primaryEmailError
                            ),
                            backgroundColor: "#f3f4f6",
                            cursor: "not-allowed",
                        }}
                    />

                    {primaryEmailError && (

                        <small
                            style={errorMessageStyle}
                        >
                            {primaryEmailError}
                        </small>

                    )}

                    <small
                        style={{
                            color: "#6b7280",
                            display: "block",
                            marginTop: "5px",
                        }}
                    >
                        Primary email cannot be changed.
                    </small>

                </div>


                {/* PRIMARY PHONE */}

                <div className="form-group">

                    <label>

                        Primary Phone{" "}

                        <span style={starStyle}>
                        *
                    </span>

                    </label>

                    <input
                        type="tel"

                        value={formatPhoneNumber(primaryPhone)}

                        onChange={(e) =>
                            handlePhoneChange(
                                1,
                                e.target.value
                            )
                        }

                        placeholder="10-digit Mobile Number"

                        maxLength={12}

                        inputMode="numeric"

                        pattern="[0-9]{10}"

                        required

                        autoComplete="tel"

                        disabled

                        style={{
                            ...errorInputStyle(
                                primaryPhoneError
                            ),
                            backgroundColor: "#f3f4f6",
                            cursor: "not-allowed",
                        }}
                    />

                    {primaryPhoneError && (

                        <small
                            style={errorMessageStyle}
                        >
                            {primaryPhoneError}
                        </small>

                    )}

                    <small
                        style={{
                            color: "#6b7280",
                            display: "block",
                            marginTop: "5px",
                        }}
                    >
                        Primary phone cannot be changed.
                    </small>

                </div>


                {/* ALTERNATE EMAIL */}

                <div className="form-group">

                    <label>
                        Alternate Email
                    </label>

                    <input
                        type="email"

                        value={alternateEmail}

                        onChange={(e) =>
                            handleEmailChange(
                                2,
                                e.target.value
                            )
                        }

                        placeholder="Alternate Email"

                        autoComplete="email"
                    />

                </div>


                {/* ALTERNATE PHONE */}

                <div className="form-group">

                    <label>
                        Alternate Phone
                    </label>

                    <input
                        type="tel"

                      value={formatPhoneNumber(alternatePhone)}

                        onChange={(e) =>
                            handlePhoneChange(
                                3,
                                e.target.value
                            )
                        }

                        placeholder="10-digit Mobile Number"

                        maxLength={12}

                        inputMode="numeric"

                        pattern="[0-9]{10}"

                        autoComplete="tel"
                    />

                    {alternatePhone.length > 0 &&
                        alternatePhone.length !== 10 && (

                            <small
                                style={{
                                    color: "red",
                                }}
                            >

                                Alternate phone number
                                must be exactly 10 digits.

                            </small>

                        )}

                </div>

            </div>

        </>

    );


}

export default ContactSection;