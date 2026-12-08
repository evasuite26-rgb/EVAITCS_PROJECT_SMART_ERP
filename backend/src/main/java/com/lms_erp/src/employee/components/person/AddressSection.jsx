import React, { useState } from "react";
import api from "../../../api/axios";

function AddressSection({
    formData,
    handleAddressChange,
    handleSameAsPermanent,
    starStyle,
    isUpdate = false,
    errors = {},
}) {
    const currentAddress = formData?.addresses?.[0] || {};
    const permanentAddress = formData?.addresses?.[1] || {};

    const [searchingIndex, setSearchingIndex] = useState(null);
    const [searchText, setSearchText] = useState({ 0: "", 1: "" });
    const [searchResults, setSearchResults] = useState({ 0: [], 1: [] });

    const getValue = (address, field) => {
        return address?.[field] ?? "";
    };

    const getAddressError = (index, field) => {
        const key = `addresses.${index}.${field}`;
        return errors?.[key] || "";
    };

    const errorInputStyle = (error) => {
        if (!error) {
            return {};
        }

        return {
            border: "1px solid #dc3545",
            boxShadow: "0 0 0 3px rgba(220,53,69,0.10)",
        };
    };

    const errorMessageStyle = {
        color: "#dc3545",
        fontSize: "12px",
        marginTop: "5px",
        display: "block",
    };

    const handleLocationSearch = async (index) => {
        const text = searchText[index]?.trim() || "";

        if (!text) {
            alert("Please enter an address to search.");
            return;
        }

        if (text.length < 3) {
            alert("Please enter at least 3 characters.");
            return;
        }

        try {
            setSearchingIndex(index);

            const response = await api.get("/api/locations/search", {
                params: { text },
            });

            console.log("Geoapify location search response:", response.data);

            const results = Array.isArray(response.data)
                ? response.data
                : [];

            if (results.length === 0) {
                setSearchResults((prev) => ({
                    ...prev,
                    [index]: [],
                }));

                alert("No address found.");
                return;
            }

            setSearchResults((prev) => ({
                ...prev,
                [index]: results,
            }));
        } catch (error) {
            console.error("Location search failed:", error);

            alert(
                error?.response?.data?.message ||
                "Unable to search address. Please try again."
            );
        } finally {
            setSearchingIndex(null);
        }
    };

    const handleSearchTextChange = (index, value) => {
        setSearchText((prev) => ({
            ...prev,
            [index]: value,
        }));

        setSearchResults((prev) => ({
            ...prev,
            [index]: [],
        }));
    };

    const handleLocationSelect = (index, location) => {
        console.log("Selected Geoapify location:", location);

        handleAddressChange(
            index,
            "addressLine1",
            location?.addressLine1 || ""
        );

        handleAddressChange(
            index,
            "addressLine2",
            location?.addressLine2 || ""
        );

        handleAddressChange(
            index,
            "country",
            location?.country || ""
        );

        handleAddressChange(
            index,
            "state",
            location?.state || ""
        );

        handleAddressChange(
            index,
            "city",
            location?.city || ""
        );

        const postalCode =
            location?.zipcode ??
            location?.zipCode ??
            "";

        handleAddressChange(
            index,
            "zipcode",
            postalCode
        );

        handleAddressChange(
            index,
            "formattedAddress",
            location?.formatted || ""
        );

        if (
            location?.latitude !== undefined &&
            location?.latitude !== null
        ) {
            handleAddressChange(
                index,
                "latitude",
                location.latitude
            );
        }

        if (
            location?.longitude !== undefined &&
            location?.longitude !== null
        ) {
            handleAddressChange(
                index,
                "longitude",
                location.longitude
            );
        }

        setSearchText((prev) => ({
            ...prev,
            [index]:
                location?.formatted ||
                location?.addressLine1 ||
                "",
        }));

        setSearchResults((prev) => ({
            ...prev,
            [index]: [],
        }));
    };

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
                        onClick={() =>
                            handleLocationSelect(index, location)
                        }
                        style={{
                            padding: "12px 15px",
                            cursor: "pointer",
                            borderBottom: "1px solid #eeeeee",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor =
                                "#f5f8ff";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor =
                                "#ffffff";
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
                                location?.zipcode ??
                                    location?.zipCode,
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

    const renderAddressSearch = (index, disabled) => {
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
                            handleSearchTextChange(
                                index,
                                e.target.value
                            )
                        }
                        disabled={
                            disabled ||
                            searchingIndex === index
                        }
                        placeholder="Enter address, city, state or zip code"
                        autoComplete="off"
                    />

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                            handleLocationSearch(index)
                        }
                        disabled={
                            disabled ||
                            searchingIndex === index
                        }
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

    const renderAddressFields = (
        address,
        index,
        disabled = false
    ) => {
        const addressLine1Error =
            getAddressError(index, "addressLine1");

        const countryError =
            getAddressError(index, "country");

        const stateError =
            getAddressError(index, "state");

        const cityError =
            getAddressError(index, "city");

        const zipcodeError =
            getAddressError(index, "zipcode") ||
            getAddressError(index, "zipCode");

        const zipcodeValue =
            getValue(address, "zipcode") ||
            getValue(address, "zipCode");

        return (
            <>
                {renderAddressSearch(index, disabled)}

                <div className="form-group">
                    <label>
                        Address Line 1{" "}
                        <span style={starStyle}>*</span>
                    </label>

                    <input
                        type="text"
                        value={getValue(
                            address,
                            "addressLine1"
                        )}
                        onChange={(e) =>
                            handleAddressChange(
                                index,
                                "addressLine1",
                                e.target.value
                            )
                        }
                        disabled={disabled}
                        placeholder="Address Line 1"
                        style={errorInputStyle(
                            addressLine1Error
                        )}
                    />

                    {addressLine1Error && (
                        <small
                            style={errorMessageStyle}
                        >
                            {addressLine1Error}
                        </small>
                    )}
                </div>

                <div className="form-group">
                    <label>Address Line 2</label>

                    <input
                        type="text"
                        value={getValue(
                            address,
                            "addressLine2"
                        )}
                        onChange={(e) =>
                            handleAddressChange(
                                index,
                                "addressLine2",
                                e.target.value
                            )
                        }
                        disabled={disabled}
                        placeholder="Address Line 2"
                    />
                </div>

                <div className="form-group">
                    <label>
                        Country{" "}
                        <span style={starStyle}>*</span>
                    </label>

                    <input
                        type="text"
                        value={getValue(
                            address,
                            "country"
                        )}
                        onChange={(e) =>
                            handleAddressChange(
                                index,
                                "country",
                                e.target.value
                            )
                        }
                        disabled={disabled}
                        placeholder="Country"
                        style={errorInputStyle(
                            countryError
                        )}
                    />

                    {countryError && (
                        <small
                            style={errorMessageStyle}
                        >
                            {countryError}
                        </small>
                    )}
                </div>

                <div className="form-group">
                    <label>
                        State{" "}
                        <span style={starStyle}>*</span>
                    </label>

                    <input
                        type="text"
                        value={getValue(
                            address,
                            "state"
                        )}
                        onChange={(e) =>
                            handleAddressChange(
                                index,
                                "state",
                                e.target.value
                            )
                        }
                        disabled={disabled}
                        placeholder="State"
                        style={errorInputStyle(
                            stateError
                        )}
                    />

                    {stateError && (
                        <small
                            style={errorMessageStyle}
                        >
                            {stateError}
                        </small>
                    )}
                </div>

                <div className="form-group">
                    <label>
                        City{" "}
                        <span style={starStyle}>*</span>
                    </label>

                    <input
                        type="text"
                        value={getValue(
                            address,
                            "city"
                        )}
                        onChange={(e) =>
                            handleAddressChange(
                                index,
                                "city",
                                e.target.value
                            )
                        }
                        disabled={disabled}
                        placeholder="City"
                        style={errorInputStyle(
                            cityError
                        )}
                    />

                    {cityError && (
                        <small
                            style={errorMessageStyle}
                        >
                            {cityError}
                        </small>
                    )}
                </div>

                <div className="form-group">
                    <label>
                        Zip Code{" "}
                        <span style={starStyle}>*</span>
                    </label>

                    <input
                        type="text"
                        maxLength={20}
                        value={zipcodeValue}
                        onChange={(e) =>
                            handleAddressChange(
                                index,
                                "zipcode",
                                e.target.value
                            )
                        }
                        disabled={disabled}
                        placeholder="Zip Code"
                        style={errorInputStyle(
                            zipcodeError
                        )}
                    />

                    {zipcodeError && (
                        <small
                            style={errorMessageStyle}
                        >
                            {zipcodeError}
                        </small>
                    )}
                </div>

                {address?.formattedAddress && (
                    <div
                        className="form-group"
                        style={{
                            gridColumn: "span 3",
                        }}
                    >
                        <label>Verified Address</label>

                        <input
                            type="text"
                            value={
                                address.formattedAddress
                            }
                            readOnly
                        />
                    </div>
                )}
            </>
        );
    };

    return (
        <>
            <h3 className="form-section-title">
                Address Information
            </h3>

            <div className="form-grid">
                <h4
                    style={{
                        gridColumn: "span 3",
                    }}
                >
                    Current Address
                </h4>

                {renderAddressFields(
                    currentAddress,
                    0,
                    false
                )}

                <hr
                    style={{
                        gridColumn: "span 3",
                        margin: "20px 0",
                    }}
                />

                <div
                    style={{
                        gridColumn: "span 3",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <h4>Permanent Address</h4>

                    <label
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            cursor: "pointer",
                        }}
                    >
                        <input
                            type="checkbox"
                            checked={
                                formData?.sameAsPermanent === true
                            }
                            onChange={handleSameAsPermanent}
                        />

                        Same As Current Address
                    </label>
                </div>

                {renderAddressFields(
                    permanentAddress,
                    1,
                    formData?.sameAsPermanent === true
                )}
            </div>
        </>
    );
}

export default AddressSection;