import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { useToast } from "../../shared/components/ToastContext";
import {
    getSalesStudentProfile,
    createSalesStudentProfile,
    uploadSalesStudentIdProof,
    viewSalesStudentIdProof,
    viewSalesStudentResume
} from "../services/salesService";

import "../styles/sales.css";

// Added by Shweta - Sales profile create and read-only view

const isEmpty = (value) =>
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "");

const show = (value) =>
    isEmpty(value) ? (
        <span className="sales-na">N/A</span>
    ) : (
        value
    );

// Added by Shweta - Format candidate phone number
const formatPhone = (value) => {
    if (isEmpty(value)) return show(null);

    const cleaned = String(value).replace(/\D/g, "").slice(0, 10);

    if (cleaned.length > 6) {
        return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }

    if (cleaned.length > 3) {
        return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
    }

    return cleaned;
};

// Added by Shweta - Determine education level for highest qualification
const getEducationRank = (qualification) => {
    const value = String(qualification || "").toLowerCase();

    if (/ph\.?d|doctorate|doctoral/.test(value)) return 100;
    if (/post.?doctor|postdoctoral/.test(value)) return 110;

    if (
        /master|m\.?tech|m\.?e\.|m\.?s\.|m\.?sc|m\.?com|m\.?b\.?a|mba|mca|llm/.test(
            value
        )
    ) {
        return 80;
    }

    if (
        /bachelor|b\.?tech|b\.?e\.|b\.?s\.|b\.?sc|b\.?com|b\.?a\.|bba|bca|llb/.test(
            value
        )
    ) {
        return 60;
    }

    if (/associate|advanced diploma/.test(value)) return 45;
    if (/diploma|polytechnic/.test(value)) return 40;

    if (
        /high school|higher secondary|senior secondary|12th|intermediate|a.?level/.test(
            value
        )
    ) {
        return 20;
    }

    if (/secondary|10th|matriculation|gcse/.test(value)) return 10;

    return 0;
};

// Added by Shweta - Select only the highest education record
const getHighestEducation = (education = []) => {
    if (!Array.isArray(education) || education.length === 0) {
        return null;
    }

    return [...education].sort((a, b) => {
        const rankDifference =
            getEducationRank(b?.qualification) -
            getEducationRank(a?.qualification);

        if (rankDifference !== 0) {
            return rankDifference;
        }

        return (
            Number(b?.passingYear || 0) -
            Number(a?.passingYear || 0)
        );
    })[0];
};

function SalesStudentProfilePage() {
    const { studentPersonId } = useParams();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const [searchParams] = useSearchParams();
    const isViewOnlyMode = searchParams.get("mode") === "view";

    const [profile, setProfile] = useState(null);

    const [form, setForm] = useState({
        salesEmail: "",
        salesPhone: "",
        salesLinkedinUrl: "",
        currentAddress: {
            addressLine1: "",
            city: "",
            state: "",
            country: "",
            zipCode: ""
        }
    });

    const [resume, setResume] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Added by Shweta - Load candidate profile
    useEffect(() => {
        let cancelled = false;

        const loadProfile = async () => {
            try {
                setLoading(true);

                const response = await getSalesStudentProfile(
                    studentPersonId
                );

                if (cancelled) return;

                const data = response?.data;

                setProfile(data);

                setForm({
                    salesEmail: data?.salesEmail || "",
                    salesPhone: data?.salesPhone || "",
                    salesLinkedinUrl: data?.salesLinkedinUrl || "",
                    currentAddress: {
                        addressLine1:
                            data?.currentAddress?.addressLine1 || "",
                        city: data?.currentAddress?.city || "",
                        state: data?.currentAddress?.state || "",
                        country: data?.currentAddress?.country || "",
                        zipCode: data?.currentAddress?.zipCode || ""
                    }
                });

                setResume(null);
            } catch (error) {
                if (cancelled) return;

                console.error(
                    "Sales student profile loading failed:",
                    error
                );

                showToast(
                    error?.response?.data?.message ||
                    "Unable to load student profile.",
                    "error"
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadProfile();

        return () => {
            cancelled = true;
        };
    }, [studentPersonId]);

    const isProfileCreated = Boolean(profile?.salesStudentProfileId);

    // Added by Shweta - Candidate summary data
    const education = Array.isArray(profile?.education)
        ? profile.education
        : [];

    const highestEducation = getHighestEducation(education);

    const visas = Array.isArray(profile?.visas)
        ? profile.visas
        : [];

    const visaTypes = [
        ...new Set(
            visas
                .map((visa) => visa?.visaType)
                .filter((value) => !isEmpty(value))
                .map((value) => String(value).trim())
        )
    ];

    // Added by Shweta - Handle profile creation fields
    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleAddressChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            currentAddress: {
                ...previous.currentAddress,
                [name]: value
            }
        }));
    };

    // Added by Shweta - Format Sales phone number
    const handlePhoneChange = (event) => {
        let value = event.target.value
            .replace(/\D/g, "")
            .slice(0, 10);

        if (value.length > 6) {
            value = `${value.slice(0, 3)}-${value.slice(3, 6)}-${value.slice(6)}`;
        } else if (value.length > 3) {
            value = `${value.slice(0, 3)}-${value.slice(3)}`;
        }

        setForm((previous) => ({
            ...previous,
            salesPhone: value
        }));
    };

    // Added by Shweta - Validate selected Sales resume
    const handleResumeChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) {
            setResume(null);
            return;
        }

        const allowedTypes = [
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ];

        const allowedExtensions = [".pdf", ".doc", ".docx"];
        const fileName = file.name.toLowerCase();

        const validType =
            allowedTypes.includes(file.type) ||
            allowedExtensions.some((extension) =>
                fileName.endsWith(extension)
            );

        if (!validType) {
            showToast(
                "Sales resume must be a PDF, DOC, or DOCX file.",
                "error"
            );

            event.target.value = "";
            setResume(null);
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showToast(
                "Sales resume size cannot exceed 5 MB.",
                "error"
            );

            event.target.value = "";
            setResume(null);
            return;
        }

        setResume(file);
    };

    // Added by Shweta - View existing Sales resume
    const handleViewResume = async () => {
        try {
            const response = await viewSalesStudentResume(studentPersonId);

            const contentType =
                response.headers["content-type"] ||
                "application/octet-stream";

            const blob = new Blob([response.data], {
                type: contentType
            });

            const url = window.URL.createObjectURL(blob);

            window.open(url, "_blank", "noopener,noreferrer");

            window.setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 60000);
        } catch (error) {
            console.error("Sales resume view failed:", error);

            showToast(
                error?.response?.data?.message ||
                "Unable to open Sales resume.",
                "error"
            );
        }
    };

    // Added by Shweta - Upload ID proof during profile creation
    const handleIdProofUpload = async (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        const validImageExtension = /\.(jpg|jpeg|png)$/i.test(file.name);
        const validPdfExtension = /\.pdf$/i.test(file.name);

        const validType =
            allowedTypes.includes(file.type) ||
            validImageExtension ||
            validPdfExtension;

        if (!validType) {
            showToast(
                "ID proof must be a PDF, JPG, or PNG file.",
                "error"
            );

            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showToast(
                "ID proof size cannot exceed 5 MB.",
                "error"
            );

            event.target.value = "";
            return;
        }

        try {
            const response = await uploadSalesStudentIdProof(
                studentPersonId,
                file
            );

            const updatedProfile = response?.data;

            setProfile((previous) => ({
                ...previous,
                idProofDocumentId:
                    updatedProfile?.idProofDocumentId ||
                    previous?.idProofDocumentId,
                idProofFileName:
                    updatedProfile?.idProofFileName ||
                    previous?.idProofFileName
            }));

            showToast(
                "ID proof uploaded successfully.",
                "success"
            );
        } catch (error) {
            console.error("Sales ID proof upload failed:", error);

            showToast(
                error?.response?.data?.message ||
                "Unable to upload ID proof.",
                "error"
            );
        } finally {
            event.target.value = "";
        }
    };

    // Added by Shweta - View existing ID proof
    const handleViewIdProof = async () => {
        try {
            const response = await viewSalesStudentIdProof(
                studentPersonId
            );

            const blob = new Blob([response.data], {
                type:
                    response.headers["content-type"] ||
                    "application/octet-stream"
            });

            const url = window.URL.createObjectURL(blob);

            window.open(url, "_blank", "noopener,noreferrer");

            window.setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 60000);
        } catch (error) {
            console.error("ID proof view failed:", error);

            showToast(
                error?.response?.data?.message ||
                "Unable to open ID proof.",
                "error"
            );
        }
    };

    // Added by Shweta - Create profile only; existing profile updates are disabled here
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isViewOnlyMode || isProfileCreated) {
            return;
        }

        if (!form.salesEmail.trim()) {
            showToast("Sales email is required.", "error");
            return;
        }

        if (!/^\d{3}-\d{3}-\d{4}$/.test(form.salesPhone)) {
            showToast(
                "Sales phone must be in 333-333-3333 format.",
                "error"
            );
            return;
        }

        if (
            form.salesLinkedinUrl &&
            !form.salesLinkedinUrl.startsWith(
                "https://www.linkedin.com/"
            ) &&
            !form.salesLinkedinUrl.startsWith(
                "https://linkedin.com/"
            )
        ) {
            showToast(
                "Please enter a valid LinkedIn URL.",
                "error"
            );
            return;
        }

        if (!form.currentAddress.city.trim()) {
            showToast("Current address city is required.", "error");
            return;
        }

        if (!form.currentAddress.state.trim()) {
            showToast("Current address state is required.", "error");
            return;
        }

        if (!form.currentAddress.country.trim()) {
            showToast("Current address country is required.", "error");
            return;
        }

        if (!form.currentAddress.zipCode.trim()) {
            showToast("Current address zip code is required.", "error");
            return;
        }

        // if (!resume) {
        //     showToast("Sales resume is required.", "error");
        //     return;
        // }

        try {
            setSaving(true);

            await createSalesStudentProfile(
                studentPersonId,
                form,
                resume
            );

            showToast(
                "Sales profile created successfully.",
                "success"
            );

            navigate("/sales/employee");
        } catch (error) {
            console.error(
                "Sales student profile creation failed:",
                error
            );

            showToast(
                error?.response?.data?.message ||
                "Unable to create Sales profile.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="sales-page">
                <div className="sales-loading">
                    Loading profile...
                </div>
            </div>
        );
    }

    return (
        <div className="sales-page">
            <form
                className={`sales-form-card${
                    isViewOnlyMode ? " sales-profile-readonly" : ""
                }`}
                onSubmit={handleSubmit}
            >
                {/* Header */}
                <div className="sales-form-card-header">
                    <div>
                        <h2>
                            Candidate information

                            <span
                                className={`sales-profile-view-label ${
                                    isProfileCreated
                                        ? "is-done"
                                        : "is-pending"
                                }`}
                            >
                                {isProfileCreated
                                    ? "Sales profile created"
                                    : "Sales profile pending"}
                            </span>
                        </h2>
                    </div>

                    <button
                        type="button"
                        className="sales-back-btn"
                        onClick={() => navigate("/sales/employee")}
                        disabled={saving}
                    >
                        Back
                    </button>
                </div>

                {/* Added by Shweta - Minimal candidate information table */}
                <section className="sales-profile-section">
                    <div className="sales-form-section-title">
                        <span>Candidate overview</span>
                    </div>

                    <div className="sales-profile-table-wrapper">
                        <table className="sales-profile-table sales-profile-table--list sales-candidate-overview-table">
                            <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Location</th>
                                <th>Visa</th>
                                <th>Education</th>
                            </tr>
                            </thead>

                            <tbody>
                            <tr>
                                <td>{show(profile?.studentName)}</td>

                                <td>{show(profile?.primaryEmail)}</td>

                                <td>{formatPhone(profile?.primaryPhone)}</td>

                                <td>{show(profile?.location)}</td>

                                <td>
                                    {visaTypes.length > 0
                                        ? visaTypes.join(", ")
                                        : show(null)}
                                </td>

                                <td>
                                    {highestEducation
                                        ? show(highestEducation.qualification)
                                        : show(null)}
                                </td>
                            </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Sales contact information - existing section preserved */}
                <section className="sales-new-information-section">
                    <div className="sales-new-information-head">
                        <div>
                            <h3>Sales contact information</h3>
                        </div>

                        {isProfileCreated && (
                            <span className="sales-pill is-yes">
                                Saved
                            </span>
                        )}
                    </div>

                    {/* Current address */}
                    <div className="sales-form-group">
                        <h4 className="sales-form-group-title">
                            Current address
                        </h4>

                        <div className="sales-form-grid sales-form-grid--3">
                            <div className="sales-form-field">
                                <label htmlFor="addressLine1">
                                    Address line
                                </label>

                                <input
                                    id="addressLine1"
                                    type="text"
                                    name="addressLine1"
                                    value={form.currentAddress.addressLine1}
                                    onChange={handleAddressChange}
                                    placeholder="Address line 1"
                                    maxLength={255}
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>

                            <div className="sales-form-field">
                                <label htmlFor="city">
                                    City <span>*</span>
                                </label>

                                <input
                                    id="city"
                                    type="text"
                                    name="city"
                                    value={form.currentAddress.city}
                                    onChange={handleAddressChange}
                                    placeholder="City"
                                    maxLength={100}
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>

                            <div className="sales-form-field">
                                <label htmlFor="state">
                                    State <span>*</span>
                                </label>

                                <input
                                    id="state"
                                    type="text"
                                    name="state"
                                    value={form.currentAddress.state}
                                    onChange={handleAddressChange}
                                    placeholder="State"
                                    maxLength={100}
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>

                            <div className="sales-form-field">
                                <label htmlFor="country">
                                    Country <span>*</span>
                                </label>

                                <input
                                    id="country"
                                    type="text"
                                    name="country"
                                    value={form.currentAddress.country}
                                    onChange={handleAddressChange}
                                    placeholder="Country"
                                    maxLength={100}
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>

                            <div className="sales-form-field">
                                <label htmlFor="zipCode">
                                    Zip code <span>*</span>
                                </label>

                                <input
                                    id="zipCode"
                                    type="text"
                                    name="zipCode"
                                    value={form.currentAddress.zipCode}
                                    onChange={handleAddressChange}
                                    placeholder="Zip code"
                                    maxLength={20}
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact */}
                    <div className="sales-form-group">
                        <h4 className="sales-form-group-title">
                            Contact
                        </h4>

                        <div className="sales-form-grid sales-form-grid--3">
                            <div className="sales-form-field">
                                <label htmlFor="salesEmail">
                                    Sales email <span>*</span>
                                </label>

                                <input
                                    id="salesEmail"
                                    type="email"
                                    name="salesEmail"
                                    value={form.salesEmail}
                                    onChange={handleChange}
                                    placeholder="name@company.com"
                                    maxLength={150}
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>

                            <div className="sales-form-field">
                                <label htmlFor="salesPhone">
                                    Sales phone <span>*</span>
                                </label>

                                <input
                                    id="salesPhone"
                                    type="text"
                                    name="salesPhone"
                                    value={form.salesPhone}
                                    onChange={handlePhoneChange}
                                    placeholder="333-333-3333"
                                    maxLength={12}
                                    inputMode="numeric"
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>

                            <div className="sales-form-field">
                                <label htmlFor="salesLinkedinUrl">
                                    LinkedIn profile
                                </label>

                                <input
                                    id="salesLinkedinUrl"
                                    type="url"
                                    name="salesLinkedinUrl"
                                    value={form.salesLinkedinUrl}
                                    onChange={handleChange}
                                    placeholder="https://www.linkedin.com/in/candidate"
                                    maxLength={255}
                                    disabled={
                                        saving ||
                                        isProfileCreated ||
                                        isViewOnlyMode
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    {/* Documents */}
                    <div className="sales-form-group">
                        <h4 className="sales-form-group-title">
                            Documents
                        </h4>

                        <div className="sales-form-grid sales-form-grid--2">
                            {/* Sales resume */}
                            <div className="sales-form-field">
                                <label htmlFor="salesResume">
                                    Sales resume {!isProfileCreated && <span>*</span>}
                                </label>

                                {isProfileCreated ? (
                                    <div className="sales-current-resume">
                                        <div className="sales-file-meta">
                                            <span>Current resume</span>
                                            <strong>
                                                {show(profile?.salesResumeFileName)}
                                            </strong>
                                        </div>

                                        <button
                                            type="button"
                                            className="sales-file-view-btn"
                                            onClick={handleViewResume}
                                            disabled={saving}
                                        >
                                            View Resume
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <input
                                            id="salesResume"
                                            type="file"
                                            accept=".pdf,.doc,.docx"
                                            onChange={handleResumeChange}
                                            disabled={saving || isViewOnlyMode}
                                        />

                                        <small>
                                            PDF, DOC or DOCX. Maximum size 5 MB.
                                        </small>
                                    </>
                                )}
                            </div>

                            {/* ID proof */}
                            <div className="sales-form-field">
                                <label htmlFor="salesIdProof">
                                    ID proof
                                </label>

                                {profile?.idProofDocumentId ? (
                                    <div className="sales-current-resume">
                                        <div className="sales-file-meta">
                                            <span>Current ID proof</span>
                                            <strong>
                                                {show(profile.idProofFileName)}
                                            </strong>
                                        </div>

                                        <button
                                            type="button"
                                            className="sales-file-view-btn"
                                            onClick={handleViewIdProof}
                                            disabled={saving}
                                        >
                                            View ID Proof
                                        </button>
                                    </div>
                                ) : isProfileCreated || isViewOnlyMode ? (
                                    <small>
                                        No ID proof is available to view.
                                    </small>
                                ) : (
                                    <>
                                        <input
                                            id="salesIdProof"
                                            type="file"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={handleIdProofUpload}
                                            disabled={saving}
                                        />

                                        <small>
                                            PDF, JPG or PNG. Maximum size 5 MB.
                                            Upload is optional.
                                        </small>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Added by Shweta - Only create a new profile from this page */}
                    {!isProfileCreated && !isViewOnlyMode && (
                        <div className="sales-profile-actions">
                            <button
                                type="button"
                                className="sales-back-btn"
                                onClick={() => navigate("/sales/employee")}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="sales-primary-btn"
                                disabled={saving}
                            >
                                {saving ? "Creating..." : "Create Profile"}
                            </button>
                        </div>
                    )}
                </section>
            </form>
        </div>
    );
}

export default SalesStudentProfilePage;