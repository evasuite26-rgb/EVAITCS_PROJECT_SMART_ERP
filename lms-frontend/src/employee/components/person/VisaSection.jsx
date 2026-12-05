import React from "react";

// =====================================================
// EAD TYPES
// =====================================================

const EAD_TYPES = [
    "C03B - F1 OPT",
    "C03C - F1 STEM OPT",
    "C09 - Adjustment of Status",
    "A12 - TPS",
    "C08 - Asylum Pending",
    "A05 - Asylee",
    "A10 - Withholding of Removal",
    "C33 - DACA",
    "C18 - L2 Spouse",
    "A17 - H4 EAD",
    "Other",
];

// =====================================================
// NATIONALITY HELPERS
// =====================================================

const isUnitedStatesNationality = (nationalityName) => {
    if (!nationalityName) {
        return false;
    }

    const normalizedName = nationalityName
        .trim()
        .toLowerCase();

    return (
        normalizedName === "united states" ||
        normalizedName === "united states of america" ||
        normalizedName === "usa" ||
        normalizedName === "u.s.a." ||
        normalizedName === "american"
    );
};

// =====================================================
// COMPONENT
// =====================================================

function VisaSection({
    formData,
    handleVisaChange,
    addVisa,
    removeVisa,
    starStyle,
    errors = {},
    nationalities = [],
}) {
    const visas = formData?.visas || [];

    // =================================================
    // RESOLVE SELECTED NATIONALITY
    // =================================================

    const selectedNationality = nationalities.find(
        (nationality) =>
            Number(nationality?.nationalityId) ===
            Number(formData?.nationalityId)
    );

    const nationalityName =
        selectedNationality?.nationalityName || "";

    const isAmerican =
        isUnitedStatesNationality(nationalityName);

    const visaTypes = isAmerican
        ? ["US Citizen"]
        : ["US Citizen","Green Card", "EAD"];

    // =================================================
    // HANDLE CHANGE
    // =================================================

    const handleChange = (
        index,
        field,
        value
    ) => {
        if (field === "visaType") {
            handleVisaChange(
                index,
                field,
                value
            );

            if (
                value === "US Citizen" ||
                value === "Green Card"
            ) {
                handleVisaChange(
                    index,
                    "visaExpiryDate",
                    ""
                );

                handleVisaChange(
                    index,
                    "eadType",
                    ""
                );

                handleVisaChange(
                    index,
                    "otherEadType",
                    ""
                );
            }

            return;
        }

        handleVisaChange(
            index,
            field,
            value
        );
    };

    // =================================================
    // GET ERROR
    // =================================================

    const getError = (
        index,
        field
    ) => {
        if (index !== 0) {
            return "";
        }

        const directKey =
            `visas.${index}.${field}`;

        return (
            errors?.[directKey] ||
            errors?.[field] ||
            ""
        );
    };

    // =================================================
    // RENDER
    // =================================================

    return (
        <>
            <h3 className="form-section-title">
                Visa Information
            </h3>

            <div className="form-grid">
                {visas.map((visa, index) => {
                    const isEAD =
                        visa?.visaType === "EAD";

                    const isCitizenOrGreenCard =
                        visa?.visaType === "US Citizen" ||
                        visa?.visaType === "Green Card";

                    const isOtherEAD =
                        isEAD &&
                        visa?.eadType === "Other";

                    return (
                        <React.Fragment
                            key={
                                visa?.personVisaId ??
                                visa?.visaId ??
                                `visa-${index}`
                            }
                        >
                            {/* VISA TYPE */}

                            <div className="form-group">
                                <label>
                                    Visa Type{" "}
                                    <span
                                        style={
                                            starStyle || {
                                                color: "red",
                                                fontWeight: "bold",
                                                marginLeft: "2px",
                                            }
                                        }
                                    >
                                        *
                                    </span>
                                </label>

                                <select
                                    value={
                                        visa?.visaType || ""
                                    }
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "visaType",
                                            e.target.value
                                        )
                                    }
                                    required
                                >
                                    <option value="">
                                        Select Visa Type
                                    </option>

                                    {visaTypes.map(
                                        (type) => (
                                            <option
                                                key={type}
                                                value={type}
                                            >
                                                {type}
                                            </option>
                                        )
                                    )}
                                </select>

                                {getError(
                                    index,
                                    "visaType"
                                ) && (
                                    <small
                                        style={{
                                            color: "red",
                                        }}
                                    >
                                        {
                                            getError(
                                                index,
                                                "visaType"
                                            )
                                        }
                                    </small>
                                )}
                            </div>

                            {/* EAD TYPE */}

                            {isEAD && (
                                <div className="form-group">
                                    <label>
                                        EAD Type{" "}
                                        <span
                                            style={
                                                starStyle || {
                                                    color: "red",
                                                    fontWeight: "bold",
                                                    marginLeft: "2px",
                                                }
                                            }
                                        >
                                            *
                                        </span>
                                    </label>

                                    <select
                                        value={
                                            visa?.eadType || ""
                                        }
                                        onChange={(e) =>
                                            handleChange(
                                                index,
                                                "eadType",
                                                e.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="">
                                            Select EAD Type
                                        </option>

                                        {EAD_TYPES.map(
                                            (type) => (
                                                <option
                                                    key={type}
                                                    value={type}
                                                >
                                                    {type}
                                                </option>
                                            )
                                        )}
                                    </select>

                                    {getError(
                                        index,
                                        "eadType"
                                    ) && (
                                        <small
                                            style={{
                                                color: "red",
                                            }}
                                        >
                                            {
                                                getError(
                                                    index,
                                                    "eadType"
                                                )
                                            }
                                        </small>
                                    )}
                                </div>
                            )}

                            {/* OTHER EAD TYPE */}

                            {isOtherEAD && (
                                <div className="form-group">
                                    <label>
                                        Other EAD Type{" "}
                                        <span
                                            style={
                                                starStyle || {
                                                    color: "red",
                                                    fontWeight: "bold",
                                                    marginLeft: "2px",
                                                }
                                            }
                                        >
                                            *
                                        </span>
                                    </label>

                                    <input
                                        type="text"
                                        value={
                                            visa?.otherEadType || ""
                                        }
                                        onChange={(e) =>
                                            handleChange(
                                                index,
                                                "otherEadType",
                                                e.target.value
                                            )
                                        }
                                        placeholder="Enter EAD Type"
                                        required
                                    />

                                    {getError(
                                        index,
                                        "otherEadType"
                                    ) && (
                                        <small
                                            style={{
                                                color: "red",
                                            }}
                                        >
                                            {
                                                getError(
                                                    index,
                                                    "otherEadType"
                                                )
                                            }
                                        </small>
                                    )}
                                </div>
                            )}

                            {/* VISA EXPIRY DATE */}

                            <div className="form-group">
                                <label>
                                    Visa Expiry Date

                                    {isEAD && (
                                        <span
                                            style={
                                                starStyle || {
                                                    color: "red",
                                                    fontWeight: "bold",
                                                    marginLeft: "4px",
                                                }
                                            }
                                        >
                                            *
                                        </span>
                                    )}
                                </label>

                                <input
                                    type="date"
                                    value={
                                        visa?.visaExpiryDate || ""
                                    }
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            "visaExpiryDate",
                                            e.target.value
                                        )
                                    }
                                    disabled={
                                        isCitizenOrGreenCard
                                    }
                                    required={isEAD}
                                />

                                {getError(
                                    index,
                                    "visaExpiryDate"
                                ) && (
                                    <small
                                        style={{
                                            color: "red",
                                        }}
                                    >
                                        {
                                            getError(
                                                index,
                                                "visaExpiryDate"
                                            )
                                        }
                                    </small>
                                )}

                                {isCitizenOrGreenCard && (
                                    <small>
                                        Expiry date is not required
                                        for US Citizen or Green Card.
                                    </small>
                                )}
                            </div>

                            {/* REMOVE VISA */}

                            {visas.length > 1 && (
                                <div
                                    className="form-group"
                                    style={{
                                        display: "flex",
                                        alignItems: "end",
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="btn btn-danger"
                                        onClick={() =>
                                            removeVisa(index)
                                        }
                                    >
                                        Remove Visa
                                    </button>
                                </div>
                            )}

                            <hr
                                style={{
                                    gridColumn: "span 3",
                                    margin: "20px 0",
                                }}
                            />
                        </React.Fragment>
                    );
                })}
            </div>
        </>
    );
}

export default VisaSection;