import React, { useState } from "react";
import api from "../../../api/axios";
import { useToast } from "../../../shared/components/ToastContext";

function EmergencyContactSection({
                                     formData,
                                     handleEmergencyContactChange,
                                     starStyle,
                                     errors = {},
                                 }) {
    const contacts = formData?.emergencyContacts || [];
    const { showToast } = useToast();
    const [searchingIndex, setSearchingIndex] = useState(null);
    const [searchText, setSearchText] = useState({});
    const [searchResults, setSearchResults] = useState({});



    // Added by Shweta - 2026-10-21
// Compare emergency phone with the actual primary registration phone.
    const normalizePhone = (value) =>
        String(value ?? "").replace(/\D/g, "");

    const getEmergencyPhoneError = (contact) => {
        const primaryPhone =
            formData?.contacts?.find(
                (item) => item?.contactTypeName === "PRIMARY_PHONE"
            )?.contactValue ??
            formData?.contacts?.[1]?.contactValue ??
            "";

        const primaryDigits = normalizePhone(primaryPhone);
        const emergencyDigits = normalizePhone(contact?.phoneNumber);

        if (
            primaryDigits.length === 10 &&
            emergencyDigits.length === 10 &&
            primaryDigits === emergencyDigits
        ) {
            return "Emergency phone number must be different from your primary phone number.";
        }

        return "";
    };


    // =====================================================
    // PARENT ERROR HELPER
    // =====================================================
    const getError = (index, field) => {
        return errors?.[`emergency_${index}_${field}`] || "";
    };

    // =====================================================
    // SAFE VALUE
    // =====================================================
    const getValue = (contact, field) => {
        return contact?.[field] ?? "";
    };

    // Added by Shweta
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

    // =====================================================
    // ERROR STYLE
    // =====================================================
    const errorStyle = {
        color: "#dc2626",
        fontSize: "12px",
        marginTop: "5px",
        display: "block",
    };

    // =====================================================
    // INPUT ERROR STYLE
    // =====================================================
    const getInputStyle = (error) => {
        if (!error) {
            return {};
        }

        return {
            borderColor: "#dc2626",
        };
    };

    // =====================================================
    // SEARCH TEXT CHANGE
    // =====================================================

    // Added by Shweta - 2026-10-21
    // Keep manually entered emergency address and country in sync.
    const handleSearchTextChange = (index, value) => {
        setSearchText((prev) => ({
            ...prev,
            [index]: value,
        }));

        setSearchResults((prev) => ({
            ...prev,
            [index]: [],
        }));

        handleEmergencyContactChange(
            index,
            "addressLine1",
            value
        );

        // Country is fixed to United States for emergency addresses.
        handleEmergencyContactChange(
            index,
            "country",
            "United States"
        );
    };


    // =====================================================
    // SEARCH LOCATION
    // =====================================================
    // Added by Shweta - 2026-09-29
    const handleLocationSearch = async (index) => {
        const text = searchText[index]?.trim() || "";

        if (!text) {
            showToast("Please enter an address to search.", "error");
            return;
        }

        if (text.length < 3) {
            // Added by Shweta
            showToast("Please enter at least 3 characters.", "error");
            return;
        }

        try {
            setSearchingIndex(index);

            const response = await api.get("/api/locations/search", {
                params: {
                    text,
                    country: "United States",
                },
            });

            console.log(
                "Emergency Contact US Geoapify search response:",
                response.data
            );

            const allResults = Array.isArray(response.data)
                ? response.data
                : [];

            // Added by Shweta - 2026-09-29
            const results = allResults.filter((location) => {
                const country = String(location?.country || "")
                    .trim()
                    .toLowerCase();

                return country === "united states" ||
                    country === "united states of america" ||
                    country === "usa" ||
                    country === "us";
            });

            if (results.length === 0) {
                setSearchResults((prev) => ({
                    ...prev,
                    [index]: [],
                }));

                showToast(
                    "No United States address found. Please search for a US address.",
                    "error"
                );
                return;
            }

            setSearchResults((prev) => ({
                ...prev,
                [index]: results,
            }));
        } catch (error) {
            console.error(
                "Emergency contact US location search failed:",
                error
            );

            console.error("Status:", error?.response?.status);
            console.error("Response:", error?.response?.data);

            showToast(
                error?.response?.data?.message ||
                "Unable to search United States address. Please try again.",
                "error"
            );
        } finally {
            setSearchingIndex(null);
        }
    };

    // =====================================================
    // SELECT LOCATION
    // =====================================================
    // Added by Shweta - 2026-09-29
    const handleLocationSelect = (index, location) => {
        console.log("Selected Emergency Contact location:", location);

        const country = String(location?.country || "")
            .trim()
            .toLowerCase();

        const isUnitedStates =
            country === "united states" ||
            country === "united states of america" ||
            country === "usa" ||
            country === "us";

        if (!isUnitedStates) {
            // Added by Shweta
            showToast(
                "Only United States addresses are allowed. Please search for a US address.",
                "error"
            );
            return;
        }

        handleEmergencyContactChange(
            index,
            "addressLine1",
            location?.addressLine1 || ""
        );

        if (location?.addressLine2 !== undefined) {
            handleEmergencyContactChange(
                index,
                "addressLine2",
                location?.addressLine2 || ""
            );
        }

        handleEmergencyContactChange(
            index,
            "country",
            "United States"
        );

        handleEmergencyContactChange(
            index,
            "state",
            location?.state || ""
        );

        handleEmergencyContactChange(
            index,
            "city",
            location?.city || ""
        );

        handleEmergencyContactChange(
            index,
            "zipcode",
            location?.zipcode ?? location?.zipCode ?? ""
        );

        setSearchText((prev) => ({
            ...prev,
            [index]: location?.formatted || location?.addressLine1 || "",
        }));

        setSearchResults((prev) => ({
            ...prev,
            [index]: [],
        }));
    };
    // =====================================================
    // RENDER SEARCH RESULTS
    // =====================================================
    const renderSearchResults = (index) => {
        const results = searchResults[index] || [];

        if (results.length === 0) {
            return null;
        }

        return (
            <div
                style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    zIndex: 1000,
                    background: "#ffffff",
                    border: "1px solid #d9dfe8",
                    borderRadius: "8px",
                    marginTop: "5px",
                    boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
                    maxHeight: "300px",
                    overflowY: "auto",
                }}
            >
                {results.map((location, resultIndex) => (
                    <div
                        key={
                            location?.placeId ||
                            location?.id ||
                            resultIndex
                        }
                        onClick={() => handleLocationSelect(index, location)}
                        style={{
                            padding: "12px 15px",
                            cursor: "pointer",
                            borderBottom: "1px solid #eeeeee",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = "#f5f8ff";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "#ffffff";
                        }}
                    >
                        <div
                            style={{
                                fontWeight: "600",
                                fontSize: "14px",
                                marginBottom: "5px",
                            }}
                        >
                            {location?.addressLine1 ||
                                location?.formatted ||
                                "Address"}
                        </div>

                        <div
                            style={{
                                fontSize: "13px",
                                color: "#667085",
                                lineHeight: "1.5",
                            }}
                        >
                            {[
                                location?.city,
                                location?.state,
                                location?.country,
                                location?.zipcode ?? location?.zipCode,
                            ]
                                .filter(Boolean)
                                .join(", ")}
                        </div>

                        {location?.formatted && (
                            <div
                                style={{
                                    fontSize: "12px",
                                    color: "#98a2b3",
                                    marginTop: "4px",
                                }}
                            >
                                {location.formatted}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        );
    };

    // =====================================================
    // RENDER ADDRESS SEARCH
    // =====================================================
    const renderAddressSearch = (index) => {
        return (
            <div
                className="form-group"
                style={{
                    gridColumn: "span 3",
                    position: "relative",
                }}
            >
                <label>Search Address</label>

                <div
                    style={{
                        display: "flex",
                        gap: "10px",
                    }}
                >
                    <input
                        type="text"
                        value={searchText[index] || ""}
                        onChange={(e) =>
                            handleSearchTextChange(index, e.target.value)
                        }
                        disabled={searchingIndex === index}
                        placeholder="Enter address, city, state or zip code"
                        autoComplete="off"
                    />

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleLocationSearch(index)}
                        disabled={searchingIndex === index}
                    >
                        {searchingIndex === index
                            ? "Searching..."
                            : "Search Address"}
                    </button>
                </div>

                {renderSearchResults(index)}


            </div>
        );
    };

    // =====================================================
    // RENDER
    // =====================================================
    return (
        <>
            <h3 className="form-section-title">Emergency Contact Section</h3>

            <div className="form-grid">
                {contacts.map((contact, index) => {
                    const contactNameError = getError(index, "contactName");
                    const relationshipError = getError(index, "relationship");
                    const phoneError = getError(index, "phoneNumber");
                    // Added by Shweta - 2026-10-21
                    const duplicatePhoneError = getEmergencyPhoneError(contact);
                    const displayedPhoneError = phoneError || duplicatePhoneError;
                    const addressLine1Error = getError(index, "addressLine1");
                    const countryError = getError(index, "country");
                    const stateError = getError(index, "state");
                    const cityError = getError(index, "city");
                    const zipcodeError = getError(index, "zipcode");

                    return (
                        <React.Fragment key={index}>
                            {/* CONTACT NAME */}
                            <div className="form-group">
                                <label>
                                    Contact Name <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="text"
                                    value={getValue(contact, "contactName")}
                                    onChange={(e) =>
                                        handleEmergencyContactChange(
                                            index,
                                            "contactName",
                                            e.target.value
                                        )
                                    }
                                    style={getInputStyle(contactNameError)}
                                    placeholder="Enter Contact Name"
                                    autoComplete="name"
                                />

                                {contactNameError && (
                                    <small style={errorStyle}>
                                        {contactNameError}
                                    </small>
                                )}
                            </div>

                            {/* RELATIONSHIP */}
                            <div className="form-group">
                                <label>
                                    Relationship <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="text"
                                    value={getValue(contact, "relationship")}
                                    onChange={(e) =>
                                        handleEmergencyContactChange(
                                            index,
                                            "relationship",
                                            e.target.value
                                        )
                                    }
                                    style={getInputStyle(relationshipError)}
                                    placeholder="Father, Mother, Spouse, etc."
                                />

                                {relationshipError && (
                                    <small style={errorStyle}>
                                        {relationshipError}
                                    </small>
                                )}
                            </div>

                            {/* PHONE NUMBER */}
                            <div className="form-group">
                                <label>
                                    Phone Number <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="tel"
                                    value={formatPhoneNumber(getValue(contact, "phoneNumber"))}
                                    onChange={(e) => {
                                        const value = e.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 10);

                                        handleEmergencyContactChange(
                                            index,
                                            "phoneNumber",
                                            value
                                        );
                                    }}
                                    style={getInputStyle(displayedPhoneError)}
                                    placeholder="Enter 10 digit phone number"
                                    maxLength={12}
                                    inputMode="numeric"
                                    autoComplete="tel"
                                />

                                {displayedPhoneError && (
                                    <small style={errorStyle}>
                                        {displayedPhoneError}
                                    </small>
                                )}
                            </div>

                            {/* GEOAPIFY SEARCH */}
                            {renderAddressSearch(index)}

                            {/* ADDRESS LINE 1 */}
                            <div className="form-group">
                                <label>
                                    Address Line 1 <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="text"
                                    value={getValue(contact, "addressLine1")}
                                    onChange={(e) => {
                                        handleEmergencyContactChange(
                                            index,
                                            "addressLine1",
                                            e.target.value
                                        );

                                        handleEmergencyContactChange(
                                            index,
                                            "country",
                                            "United States"
                                        );
                                    }}
                                    style={getInputStyle(addressLine1Error)}
                                    placeholder="Enter Address Line 1"
                                />

                                {addressLine1Error && (
                                    <small style={errorStyle}>
                                        {addressLine1Error}
                                    </small>
                                )}
                            </div>

                            {/* ADDRESS LINE 2 */}
                            <div className="form-group">
                                <label>Address Line 2</label>

                                <input
                                    type="text"
                                    value={getValue(contact, "addressLine2")}
                                    onChange={(e) =>
                                        handleEmergencyContactChange(
                                            index,
                                            "addressLine2",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter Address Line 2"
                                />
                            </div>

                            {/* COUNTRY */}
                            <div className="form-group">
                                <label>
                                    Country <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="text"
                                    value="United States"
                                    disabled
                                    style={{
                                        ...getInputStyle(countryError),
                                        backgroundColor: "#f3f4f6",
                                        color: "#6b7280",
                                        cursor: "not-allowed",
                                    }}
                                    placeholder="United States"
                                />

                                {countryError && (
                                    <small style={errorStyle}>
                                        {countryError}
                                    </small>
                                )}
                            </div>

                            {/* STATE */}
                            <div className="form-group">
                                <label>
                                    State <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="text"
                                    value={getValue(contact, "state")}
                                    onChange={(e) =>
                                        handleEmergencyContactChange(
                                            index,
                                            "state",
                                            e.target.value
                                        )
                                    }
                                    style={getInputStyle(stateError)}
                                    placeholder="Enter State"
                                />

                                {stateError && (
                                    <small style={errorStyle}>
                                        {stateError}
                                    </small>
                                )}
                            </div>

                            {/* CITY */}
                            <div className="form-group">
                                <label>
                                    City <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="text"
                                    value={getValue(contact, "city")}
                                    onChange={(e) =>
                                        handleEmergencyContactChange(
                                            index,
                                            "city",
                                            e.target.value
                                        )
                                    }
                                    style={getInputStyle(cityError)}
                                    placeholder="Enter City"
                                />

                                {cityError && (
                                    <small style={errorStyle}>
                                        {cityError}
                                    </small>
                                )}
                            </div>

                            {/* ZIP CODE */}
                            <div className="form-group">
                                <label>
                                    Zip Code <span style={starStyle}>*</span>
                                </label>

                                <input
                                    type="text"
                                    value={getValue(contact, "zipcode")}
                                    onChange={(e) => {
                                        const value = e.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 10);

                                        handleEmergencyContactChange(
                                            index,
                                            "zipcode",
                                            value
                                        );
                                    }}
                                    style={getInputStyle(zipcodeError)}
                                    placeholder="Enter Zip Code"
                                    maxLength={10}
                                    inputMode="numeric"
                                    autoComplete="postal-code"
                                />

                                {zipcodeError && (
                                    <small style={errorStyle}>
                                        {zipcodeError}
                                    </small>
                                )}
                            </div>

                            {/* SEPARATOR */}
                            {index < contacts.length - 1 && (
                                <hr
                                    style={{
                                        gridColumn: "span 3",
                                        margin: "20px 0",
                                    }}
                                />
                            )}
                        </React.Fragment>
                    );
                })}
            </div>
        </>
    );
}

export default EmergencyContactSection;