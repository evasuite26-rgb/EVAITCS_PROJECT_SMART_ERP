import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { BACKEND_API_URL } from "../../shared/constants/env";
import { formatUtcDate } from "../../shared/utils/formatDate";
import { useToast } from "../../shared/components/ToastContext";
import {
    FiUser,
    FiMail,
    FiPhone,
    FiMapPin,
    FiChevronDown,
    FiEdit3,
    FiPlus,
    FiEye,
    FiDownload,
    FiUpload,
    FiFileText,
    FiBookOpen,
    FiBriefcase,
    FiCreditCard,
    FiX,
    FiSave,
    FiUsers
} from "react-icons/fi";
import "../styles/studentProfile.css";

const VISA_OPTIONS = [
    { visaId: "US_CITIZEN", visaName: "US Citizen" },
    { visaId: "GREEN_CARD", visaName: "Green Card" },
    { visaId: "EAD", visaName: "EAD" }
];

const isUnitedStatesNationality = (nationalityName) => {
    if (!nationalityName) {
        return false;
    }

    const normalizedName = String(nationalityName)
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

const eadTypes = [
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
    "Other"
];

const degreeOptions = [
    "High School",
    "Diploma",
    "Associate",
    "Bachelor",
    "Master",
    "PhD"
];

const emptyEducation = {
    qualification: "",
    instituteName: "",
    fieldOfStudy: "",
    passingYear: ""
};

const emptyExperience = {
    companyName: "",
    designation: "",
    startDate: "",
    endDate: "",
    currentlyWorking: false
};

export default function StudentProfileCard({ student }) {
    const { showToast } = useToast();

    const isAmerican = isUnitedStatesNationality(
        student?.nationality
    );

    const availableVisaOptions = isAmerican
        ? VISA_OPTIONS.filter(
            (visa) => visa.visaId === "US_CITIZEN"
        )
        : VISA_OPTIONS.filter(
            (visa) =>
                visa.visaId === "GREEN_CARD" ||
                visa.visaId === "EAD"
        );

    const [activeSection, setActiveSection] = useState(null);

    const [expandedSections, setExpandedSections] = useState({
        personal: false,
        visa: false,
        address: false,
        education: false,
        experience: false,
        emergencyContacts: false,
        documents: false
    });

    const [formData, setFormData] = useState({
        addressId: null,
        firstName: "",
        middleName: "",
        lastName: "",
        gender: "",
        genderId: "",
        birthYear: "",
        nationality: "",
        nationalityId: "",
        email: "",
        phone: "",
        phoneCountryCode: "",
        alternatePhone: "",
        alternateCountryCode: "",
        alternateEmail: "",
        addressLine: "",
        addressLine2: "",
        city: "",
        state: "",
        country: "",
        zipcode: "",
        visaType: "",
        visaExpiryDate: "",
        eadType: "",
        otherEadType: "",
        newEducation: { ...emptyEducation },
        newExperience: { ...emptyExperience },
        emergencyContacts: [],
        selectedDocType: "",
        documentFile: null
    });

    const currentYear = new Date().getUTCFullYear();
    const yearsArray = Array.from(
        { length: currentYear - 1950 + 1 },
        (_, index) => currentYear - index
    );

    const showEadType = formData.visaType === "EAD";
    const showOtherEadType = showEadType && formData.eadType === "Other";
    const showExpiryDate = formData.visaType === "EAD";

    useEffect(() => {
        if (!student) return;

        const address = student?.addresses?.[0] || {};
        const visa = student?.visas?.[0] || {};

        const nationalityName = student.nationality || "";
        const isAmericanNationality = isUnitedStatesNationality(
            nationalityName
        );
        const storedVisaType =
            student.visaType ||
            visa.visaType ||
            visa.visaTypeId ||
            "";
        const validVisaType = isAmericanNationality
            ? "US_CITIZEN"
            : storedVisaType === "GREEN_CARD" ||
            storedVisaType === "EAD"
                ? storedVisaType
                : "";

        setFormData((prev) => ({
            ...prev,
            addressId:
                student.addressId ??
                address.addressId ??
                null,
            firstName: student.firstName || "",
            middleName: student.middleName || "",
            lastName: student.lastName || "",
            gender: student.gender || "",
            genderId: student.genderId || "",
            birthYear: student.birthYear || "",
            nationality: student.nationality || "",
            nationalityId: student.nationalityId || "",
            email: student.email || "",
            phone: student.phone || "",
            phoneCountryCode: student.phoneCountryCode || "",
            alternatePhone: student.alternatePhone || "",
            alternateCountryCode: student.alternateCountryCode || "",
            alternateEmail: student.alternateEmail || "",
            addressLine: student.addressLine || address.addressLine || "",
            addressLine2: student.addressLine2 || address.addressLine2 || "",
            city: student.city || address.city || "",
            state: student.state || address.state || "",
            country: student.country || address.country || "",
            zipcode: student.zipcode || student.zipCode || address.zipcode || address.zipCode || "",
            visaType: validVisaType,
            visaExpiryDate:
                validVisaType === "EAD"
                    ? student.visaExpiryDate ||
                    visa.visaExpiryDate ||
                    ""
                    : "",
            eadType:
                validVisaType === "EAD"
                    ? student.eadType ||
                    visa.eadType ||
                    ""
                    : "",
            otherEadType:
                validVisaType === "EAD"
                    ? student.otherEadType ||
                    visa.otherEadType ||
                    ""
                    : "",
            emergencyContacts: Array.isArray(student?.emergencyContacts)
                ? student.emergencyContacts
                : []
        }));
    }, [student]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                closeAllModals();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const toggleSection = (section) => {
        setExpandedSections((prev) => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    const closeAllModals = () => {
        setActiveSection(null);
        setFormData((prev) => ({
            ...prev,
            newEducation: { ...emptyEducation },
            newExperience: { ...emptyExperience },
            selectedDocType: "",
            documentFile: null,
            otherEadType: ""
        }));
    };

    const handleOutsideClick = (e) => {
        if (e.target.classList.contains("modal-overlay")) {
            closeAllModals();
        }
    };

    const openModal = (section) => {
        setActiveSection(section);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleNestedChange = (section, e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [section]: {
                ...prev[section],
                [name]: value
            }
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) {
            setFormData((prev) => ({
                ...prev,
                documentFile: null
            }));
            return;
        }

        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ];

        if (!allowedTypes.includes(file.type)) {
            showToast(
                "Only PDF, JPG, PNG, DOC and DOCX files are allowed.",
                "error",
                "Invalid File"
            );
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showToast(
                "File size must not exceed 5 MB.",
                "error",
                "File Too Large"
            );
            e.target.value = "";
            return;
        }

        setFormData((prev) => ({
            ...prev,
            documentFile: file
        }));
    };

    const handleViewDocument = async (documentPath) => {
        if (!documentPath) {
            showToast(
                "Document is not available.",
                "error",
                "Document Not Available"
            );
            return;
        }

        try {
            const response = await api.get(documentPath, {
                responseType: "blob"
            });

            const blob = new Blob(
                [response.data],
                {
                    type: response.headers["content-type"] || "application/octet-stream"
                }
            );

            const blobUrl = window.URL.createObjectURL(blob);

            window.open(
                blobUrl,
                "_blank",
                "noopener,noreferrer"
            );

            setTimeout(() => {
                window.URL.revokeObjectURL(blobUrl);
            }, 10000);
        } catch (error) {
            console.error("Document View Error:", error);

            showToast(
                "Unable to open the document. Please try again.",
                "error",
                "Document Error"
            );
        }
    };

    const handleDownloadDocument = async (documentPath, fileName) => {
        if (!documentPath) {
            showToast(
                "Document is not available.",
                "error",
                "Document Not Available"
            );
            return;
        }

        try {
            const response = await api.get(documentPath, {
                responseType: "blob"
            });

            const blob = new Blob(
                [response.data],
                {
                    type: response.headers["content-type"] || "application/octet-stream"
                }
            );

            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = blobUrl;
            link.download = fileName || "document";
            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => {
                window.URL.revokeObjectURL(blobUrl);
            }, 10000);
        } catch (error) {
            console.error("Document Download Error:", error);

            showToast(
                "Unable to download the document. Please try again.",
                "error",
                "Download Error"
            );
        }
    };

    const handleSaveSection = async (section, e) => {
        e.preventDefault();

        let payload = {};
        let endpoint = "";

        if (section === "personal") {
            endpoint = "/student/profile/personal";

            payload = {
                firstName: formData.firstName,
                middleName: formData.middleName,
                lastName: formData.lastName,
                email: formData.email,
                phone: formData.phone,
                alternatePhone: formData.alternatePhone,
                alternateEmail: formData.alternateEmail,
                genderId: formData.genderId || null,
                nationalityId: formData.nationalityId || null,
                birthYear: formData.birthYear || null
            };
        } else if (section === "visa") {
            endpoint = "/student/profile/visa";

            payload = {
                visaType: formData.visaType,
                visaExpiryDate:
                    formData.visaType === "EAD"
                        ? formData.visaExpiryDate || null
                        : null,
                eadType:
                    formData.visaType === "EAD"
                        ? (
                            formData.eadType === "Other"
                                ? formData.otherEadType
                                : formData.eadType
                        )
                        : null
            };
        } else if (section === "address") {
            endpoint = "/student/profile/address";

            if (formData.addressId == null) {
                showToast(
                    "Address record not found. Please refresh the profile.",
                    "error",
                    "Address Not Found"
                );
                return;
            }
            payload = {
                addressId: formData.addressId,
                addressLine: formData.addressLine,
                addressLine2: formData.addressLine2,
                city: formData.city,
                state: formData.state,
                country: formData.country,
                zipcode: formData.zipcode
            };
        } else if (section === "education") {
            endpoint = "/student/profile/education";

            payload = {
                qualification: formData.newEducation.qualification,
                instituteName: formData.newEducation.instituteName,
                fieldOfStudy: formData.newEducation.fieldOfStudy,
                passingYear: formData.newEducation.passingYear
            };
        } else if (section === "experience") {
            endpoint = "/student/profile/experience";

            payload = {
                companyName: formData.newExperience.companyName,
                designation: formData.newExperience.designation,
                startDate: formData.newExperience.startDate,
                endDate: formData.newExperience.currentlyWorking
                    ? null
                    : (formData.newExperience.endDate || null),
                currentlyWorking: formData.newExperience.currentlyWorking
            };
        } else if (section === "emergencyContacts") {
            const contact = formData.emergencyContacts?.[0];

            if (!contact?.emergencyContactId) {
                showToast(
                    "Emergency contact record not found.",
                    "error",
                    "Emergency Contact"
                );
                return;
            }

            endpoint = `/student/profile/emergency-contact/${contact.emergencyContactId}`;

            payload = {
                contactName: contact.contactName || "",
                relationship: contact.relationship || "",
                phoneNumber: contact.phoneNumber || "",
                addressLine1: contact.addressLine1 || "",
                addressLine2: contact.addressLine2 || "",
                city: contact.city || "",
                state: contact.state || "",
                country: contact.country || "",
                zipcode: contact.zipcode || ""
            };
        } else if (section === "documents") {
            if (!formData.selectedDocType) {
                showToast(
                    "Please select a document type.",
                    "error",
                    "Document Type Required"
                );
                return;
            }

            if (!formData.documentFile) {
                showToast(
                    "Please select a file before uploading.",
                    "error",
                    "File Required"
                );
                return;
            }

            endpoint = "/student/profile/upload-document";

            payload = new FormData();

            payload.append(
                "documentType",
                formData.selectedDocType.trim()
            );

            payload.append(
                "file",
                formData.documentFile
            );
        }

        try {
            const isEmergencyContact = section === "emergencyContacts";

            if (isEmergencyContact) {
                await api.put(endpoint, payload);
            } else {
                await api.post(endpoint, payload);
            }

            showToast(
                "Your change request has been submitted successfully. It is pending approval.",
                "success",
                "Request Submitted"
            );

            closeAllModals();
        } catch (error) {
            console.error(
                "Profile Change Request Error:",
                error
            );

            const message =
                error?.response?.data?.message ||
                error?.response?.data ||
                "Failed to submit change request.";

            showToast(
                typeof message === "string"
                    ? message
                    : "Failed to submit change request.",
                "error",
                "Request Failed"
            );
        }
    };

    const formatPhoneNumber = (phoneStr) => {
        if (!phoneStr) return "N/A";

        const cleaned = String(phoneStr).replace(/\D/g, "");
        const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);

        if (match) {
            return `${match[1]}-${match[2]}-${match[3]}`;
        }

        return phoneStr;
    };

   // Added by Shweta - 2026-11-02
const formatDate = (date) => {
    if (!date) return "N/A";

    return formatUtcDate(date);
};

    const getFullName = () => {
        if (student?.firstName || student?.middleName || student?.lastName) {
            return [
                student.firstName,
                student.middleName,
                student.lastName
            ]
                .filter(Boolean)
                .join(" ");
        }

        return student?.name || "Student";
    };

    const getInitials = () => {
        const name = getFullName();

        if (!name || name === "Student") {
            return "ST";
        }

        const words = name.split(" ").filter(Boolean);

        if (words.length === 1) {
            return words[0].substring(0, 2).toUpperCase();
        }

        return (
            words[0][0] +
            words[words.length - 1][0]
        ).toUpperCase();
    };

    const getMainAddress = () => {
        const address = student?.addresses?.[0];

        if (address) {
            if (address.city && address.state) {
                return `${address.city}, ${address.state}`;
            }

            return (
                address.city ||
                address.state ||
                address.country ||
                "N/A"
            );
        }

        if (student?.city && student?.state) {
            return `${student.city}, ${student.state}`;
        }

        return (
            student?.city ||
            student?.state ||
            student?.country ||
            "N/A"
        );
    };

    const getVisaRecord = () => {
        return (
            student?.visas?.[0] || {
                visaType: student?.visaType,
                visaTypeName: student?.visaTypeName,
                eadType: student?.eadType,
                eadTypeName: student?.eadTypeName,
                otherEadType: student?.otherEadType,
                visaExpiryDate: student?.visaExpiryDate
            }
        );
    };

    const getAllowedVisaName = () => {
        const nationality = student?.nationality || "";

        const visaType =
            visaRecord?.visaTypeName ||
            visaRecord?.visaType ||
            "";

        if (isUnitedStatesNationality(nationality)) {
            return visaType === "US_CITIZEN" ||
            visaType === "US Citizen"
                ? "US Citizen"
                : "US Citizen";
        }

        if (
            visaType === "GREEN_CARD" ||
            visaType === "Green Card"
        ) {
            return "Green Card";
        }

        if (visaType === "EAD") {
            return "EAD";
        }

        return "N/A";
    };

    const getDocuments = () => {
        if (Array.isArray(student?.documents)) {
            return student.documents.filter(Boolean);
        }

        return [];
    };

    const getUploadedDocsCount = () => {
        return getDocuments().length;
    };

    const renderDocumentCard = (document) => {
        const documentPath =
            document?.fileUrl ||
            (
                document?.personDocumentId
                    ? `/api/person-documents/${document.personDocumentId}/file`
                    : null
            );

        const isUploaded = !!documentPath;

        return (
            <div
                className="document-card"
                key={
                    document?.personDocumentId ||
                    `${document?.documentType}-${document?.fileName}`
                }
            >
                <div className="document-card-top">
                    <div className="document-icon">
                        <FiFileText />
                    </div>

                    <span
                        className={`document-status-badge ${
                            isUploaded
                                ? "uploaded"
                                : "not-uploaded"
                        }`}
                    >
                        {isUploaded
                            ? "Uploaded"
                            : "Not Uploaded"}
                    </span>
                </div>

                <div className="document-card-info">
                    <h4>
                        {document?.documentType ||
                            "Document"}
                    </h4>

                    <p>
                        {document?.fileName ||
                            "Document available"}
                    </p>
                </div>

                <div className="document-card-actions">
                    <button
                        type="button"
                        className={`btn-document-view ${
                            !isUploaded
                                ? "disabled"
                                : ""
                        }`}
                        disabled={!isUploaded}
                        onClick={() =>
                            handleViewDocument(
                                documentPath
                            )
                        }
                    >
                        <FiEye />
                        View
                    </button>

                    <button
                        type="button"
                        className={`btn-document-download ${
                            !isUploaded
                                ? "disabled"
                                : ""
                        }`}
                        disabled={!isUploaded}
                        onClick={() =>
                            handleDownloadDocument(
                                documentPath,
                                document?.fileName
                            )
                        }
                    >
                        <FiDownload />
                        Download
                    </button>
                </div>
            </div>
        );
    };

    const SectionHeader = ({
                               section,
                               icon,
                               title,
                               subtitle,
                               badgeText,
                               themeClass,
                               actionLabel,
                               actionIcon: ActionIcon,
                               onAction
                           }) => {
        const isExpanded =
            expandedSections[section];

        return (
            <div className="profile-section-header">
                <button
                    type="button"
                    className="section-title-button"
                    onClick={() =>
                        toggleSection(section)
                    }
                >
                    <span
                        className={`section-icon ${themeClass}`}
                    >
                        {icon}
                    </span>

                    <span className="section-title-content">
                        <span className="section-title">
                            {title}
                        </span>

                        <span className="section-subtitle">
                            {subtitle}
                        </span>
                    </span>
                </button>

                <div className="section-header-right">
                    {badgeText && (
                        <span
                            className={`section-badge ${themeClass}`}
                        >
                            {badgeText}
                        </span>
                    )}

                    <button
                        type="button"
                        className="section-chevron-btn"
                        onClick={() =>
                            toggleSection(section)
                        }
                    >
                        <FiChevronDown
                            className={`section-chevron ${
                                isExpanded
                                    ? "expanded"
                                    : ""
                            }`}
                        />
                    </button>

                    {actionLabel && (
                        <button
                            type="button"
                            className="section-action-btn"
                            onClick={onAction}
                        >
                            {ActionIcon && (
                                <ActionIcon />
                            )}
                            {actionLabel}
                        </button>
                    )}
                </div>
            </div>
        );
    };

    const visaRecord = getVisaRecord();
    const documents = getDocuments();
    const educations = Array.isArray(student?.educations)
        ? student.educations
        : [];
    const experiences = Array.isArray(student?.experiences)
        ? student.experiences
        : [];
    const emergencyContacts =
        Array.isArray(student?.emergencyContacts)
            ? student.emergencyContacts
            : [];

    return (
        <div className="erp-profile-wrapper">
            <div className="erp-profile-page-header">
                <div>
                    <h1 className="erp-page-title">
                        My Profile
                    </h1>
                </div>
            </div>

            <div className="profile-summary-card">
                <div className="profile-summary-main">
                    <div className="profile-identity">
                        <h2>{getFullName()}</h2>

                        <p>
                            {student?.applicationNumber ||
                                student?.applicationNo
                            }
                        </p>
                    </div>
                </div>

                <div className="profile-summary-details">
                    <div className="summary-detail">
                        <span className="summary-detail-icon">
                            <FiMail />
                        </span>

                        <div>
                            <span className="summary-detail-label">
                                Email
                            </span>

                            <span className="summary-detail-value">
                                {student?.email ||
                                    "N/A"}
                            </span>
                        </div>
                    </div>

                    <div className="summary-detail">
                        <span className="summary-detail-icon">
                            <FiPhone />
                        </span>

                        <div>
                            <span className="summary-detail-label">
                                Phone
                            </span>

                            <span className="summary-detail-value">
                                {student?.phone
                                    ? (
                                        student.phoneCountryCode
                                            ? `${student.phoneCountryCode} ${formatPhoneNumber(student.phone)}`
                                            : formatPhoneNumber(student.phone)
                                    )
                                    : "N/A"}
                            </span>
                        </div>
                    </div>

                    <div className="summary-detail">
                        <span className="summary-detail-icon">
                            <FiMapPin />
                        </span>

                        <div>
                            <span className="summary-detail-label">
                                Address
                            </span>

                            <span className="summary-detail-value">
                                {getMainAddress()}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="profile-sections">
                <section className="profile-section">
                    <SectionHeader
                        section="personal"
                        icon={<FiUser />}
                        title="Personal Information"
                        subtitle="Personal details and contact information"
                        badgeText="10 Fields"
                        themeClass="theme-blue"
                        actionLabel="Update"
                        actionIcon={FiEdit3}
                        onAction={() =>
                            openModal("personal")
                        }
                    />

                    {expandedSections.personal && (
                        <div className="profile-section-body">
                            <div className="clean-cards-grid">
                                <div className="clean-info-card">
                                    <span className="card-label">
                                        First Name
                                    </span>
                                    <strong className="card-value">
                                        {student?.firstName ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Middle Name
                                    </span>
                                    <strong className="card-value">
                                        {student?.middleName ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Last Name
                                    </span>
                                    <strong className="card-value">
                                        {student?.lastName ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Gender
                                    </span>
                                    <strong className="card-value">
                                        {student?.gender ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Birth Year
                                    </span>
                                    <strong className="card-value">
                                        {student?.birthYear ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Nationality
                                    </span>
                                    <strong className="card-value">
                                        {student?.nationality ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Email Address
                                    </span>
                                    <strong className="card-value email-link">
                                        {student?.email ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Primary Phone
                                    </span>
                                    <strong className="card-value">
                                        {student?.phone
                                            ? (
                                                student.phoneCountryCode
                                                    ? `${student.phoneCountryCode} ${formatPhoneNumber(student.phone)}`
                                                    : formatPhoneNumber(student.phone)
                                            )
                                            : "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Alternate Phone
                                    </span>
                                    <strong className="card-value">
                                        {student?.alternatePhone
                                            ? (
                                                student.alternateCountryCode
                                                    ? `${student.alternateCountryCode} ${formatPhoneNumber(student.alternatePhone)}`
                                                    : formatPhoneNumber(student.alternatePhone)
                                            )
                                            : "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Alternate Email
                                    </span>
                                    <strong className="card-value">
                                        {student?.alternateEmail ||
                                            "N/A"}
                                    </strong>
                                </div>
                            </div>
                        </div>
                    )}
                </section>

                <section className="profile-section">
                    <SectionHeader
                        section="visa"
                        icon={<FiCreditCard />}
                        title="Visa & Immigration"
                        subtitle="Visa type and immigration information"
                        badgeText="3 Fields"
                        themeClass="theme-green"
                        actionLabel="Update"
                        actionIcon={FiEdit3}
                        onAction={() =>
                            openModal("visa")
                        }
                    />

                    {expandedSections.visa && (
                        <div className="profile-section-body">
                            <div className="clean-cards-grid">
                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Visa Type
                                    </span>
                                    <strong className="card-value">
                                        {getAllowedVisaName()}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        EAD Type
                                    </span>
                                    <strong className="card-value">
                                        {visaRecord?.eadTypeName ||
                                            visaRecord?.eadType ||
                                            "N/A"}
                                    </strong>
                                </div>

                                {(
                                    visaRecord?.eadTypeName === "Other" ||
                                    visaRecord?.eadType === "Other"
                                ) && (
                                    <div className="clean-info-card">
                                        <span className="card-label">
                                            Other EAD Type
                                        </span>

                                        <strong className="card-value">
                                            {visaRecord?.otherEadType || "N/A"}
                                        </strong>
                                    </div>
                                )}

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Visa Expiry Date
                                    </span>
                                    <strong className="card-value">
                                        {formatDate(
                                            visaRecord?.visaExpiryDate
                                        )}
                                    </strong>
                                </div>
                            </div>
                        </div>
                    )}
                </section>

                <section className="profile-section">
                    <SectionHeader
                        section="address"
                        icon={<FiMapPin />}
                        title="Address Information"
                        subtitle="Current residential address"
                        badgeText="7 Fields"
                        themeClass="theme-teal"
                        actionLabel="Update"
                        actionIcon={FiEdit3}
                        onAction={() =>
                            openModal("address")
                        }
                    />

                    {expandedSections.address && (
                        <div className="profile-section-body">
                            <div className="clean-cards-grid">
                                <div className="clean-info-card full-width-card">
                                    <span className="card-label">
                                        Address Line
                                    </span>
                                    <strong className="card-value">
                                        {student?.addressLine ||
                                            student?.addresses?.[0]?.addressLine ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card full-width-card">
                                    <span className="card-label">
                                        Address Line 2
                                    </span>
                                    <strong className="card-value">
                                        {student?.addressLine2 ||
                                            student?.addresses?.[0]?.addressLine2 ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        City
                                    </span>
                                    <strong className="card-value">
                                        {student?.city ||
                                            student?.addresses?.[0]?.city ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        State
                                    </span>
                                    <strong className="card-value">
                                        {student?.state ||
                                            student?.addresses?.[0]?.state ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        Country
                                    </span>
                                    <strong className="card-value">
                                        {student?.country ||
                                            student?.addresses?.[0]?.country ||
                                            "N/A"}
                                    </strong>
                                </div>

                                <div className="clean-info-card">
                                    <span className="card-label">
                                        ZIP Code
                                    </span>
                                    <strong className="card-value">
                                        {student?.zipcode ||
                                            student?.zipCode ||
                                            student?.addresses?.[0]?.zipcode ||
                                            student?.addresses?.[0]?.zipCode ||
                                            "N/A"}
                                    </strong>
                                </div>
                            </div>
                        </div>
                    )}
                </section>

                <section className="profile-section">
                    <SectionHeader
                        section="education"
                        icon={<FiBookOpen />}
                        title="Education Details"
                        subtitle="Academic qualifications and study background"
                        badgeText={`${educations.length} Records`}
                        themeClass="theme-purple"
                        actionLabel="Add"
                        actionIcon={FiPlus}
                        onAction={() =>
                            openModal("education")
                        }
                    />

                    {expandedSections.education && (
                        <div className="profile-section-body">
                            {educations.length > 0 ? (
                                <div className="record-list">
                                    {educations.map(
                                        (edu, index) => (
                                            <div
                                                key={
                                                    edu.personEducationId ||
                                                    index
                                                }
                                                className="professional-record"
                                            >
                                                <div className="record-number">
                                                    {index + 1}
                                                </div>

                                                <div className="record-content">
                                                    <div className="record-heading">
                                                        <h4>
                                                            {edu.qualification ||
                                                                edu.degreeName ||
                                                                "Education Record"}
                                                        </h4>
                                                    </div>

                                                    <div className="record-grid">
                                                        <div className="record-field">
                                                            <span className="field-label">
                                                                INSTITUTE NAME:
                                                            </span>
                                                            <strong className="field-value">
                                                                {edu.instituteName ||
                                                                    "N/A"}
                                                            </strong>
                                                        </div>

                                                        <div className="record-field">
                                                            <span className="field-label">
                                                                FIELD OF STUDY:
                                                            </span>
                                                            <strong className="field-value">
                                                                {edu.fieldOfStudy ||
                                                                    "N/A"}
                                                            </strong>
                                                        </div>

                                                        <div className="record-field">
                                                            <span className="field-label">
                                                                PASSING YEAR:
                                                            </span>
                                                            <strong className="field-value">
                                                                {edu.passingYear ||
                                                                    "N/A"}
                                                            </strong>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <div className="empty-state-icon">
                                        <FiBookOpen />
                                    </div>

                                    <h4>
                                        No Education Records
                                    </h4>

                                    <p>
                                        No academic information has been added yet.
                                    </p>

                                    <button
                                        type="button"
                                        className="empty-state-action"
                                        onClick={() =>
                                            openModal("education")
                                        }
                                    >
                                        <FiPlus />
                                        Add Education
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="profile-section">
                    <SectionHeader
                        section="experience"
                        icon={<FiBriefcase />}
                        title="Professional Experience"
                        subtitle="Work experience and professional background"
                        badgeText={`${experiences.length} Records`}
                        themeClass="theme-orange"
                        actionLabel="Add"
                        actionIcon={FiPlus}
                        onAction={() =>
                            openModal("experience")
                        }
                    />

                    {expandedSections.experience && (
                        <div className="profile-section-body">
                            {experiences.length > 0 ? (
                                <div className="record-list">
                                    {experiences.map(
                                        (exp, index) => (
                                            <div
                                                key={
                                                    exp.personWorkExperienceId ||
                                                    index
                                                }
                                                className="professional-record"
                                            >
                                                <div className="record-number">
                                                    {index + 1}
                                                </div>

                                                <div className="record-content">
                                                    <div className="record-heading">
                                                        <span className="record-company">
                                                            {exp.companyName ||
                                                                "N/A"}
                                                        </span>
                                                    </div>

                                                    <div className="record-grid">
                                                        <div className="record-field">
                                                            <span className="field-label">
                                                                COMPANY:
                                                            </span>
                                                            <strong className="field-value">
                                                                {exp.companyName ||
                                                                    "N/A"}
                                                            </strong>
                                                        </div>

                                                        <div className="record-field">
                                                            <span className="field-label">
                                                                JOB TITLE:
                                                            </span>
                                                            <strong className="field-value">
                                                                {exp.designation ||
                                                                    "N/A"}
                                                            </strong>
                                                        </div>

                                                        <div className="record-field">
                                                            <span className="field-label">
                                                                START DATE:
                                                            </span>
                                                            <strong className="field-value">
                                                                {formatDate(
                                                                    exp.startDate
                                                                )}
                                                            </strong>
                                                        </div>

                                                        <div className="record-field">
                                                            <span className="field-label">
                                                                END DATE:
                                                            </span>
                                                            <strong className="field-value">
                                                                {exp.endDate
                                                                    ? formatDate(
                                                                        exp.endDate
                                                                    )
                                                                    : "Currently Working"}
                                                            </strong>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <div className="empty-state-icon">
                                        <FiBriefcase />
                                    </div>

                                    <h4>
                                        No Experience Records
                                    </h4>

                                    <p>
                                        No professional experience has been added yet.
                                    </p>

                                    <button
                                        type="button"
                                        className="empty-state-action"
                                        onClick={() =>
                                            openModal("experience")
                                        }
                                    >
                                        <FiPlus />
                                        Add Experience
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="profile-section">
                    <SectionHeader
                        section="emergencyContacts"
                        icon={<FiUsers />}
                        title="Emergency Contacts"
                        subtitle="Emergency contact information"
                        badgeText={`${emergencyContacts.length} Records`}
                        themeClass="theme-red"
                        actionLabel="Update"
                        actionIcon={FiEdit3}
                        onAction={() =>
                            openModal("emergencyContacts")
                        }
                    />

                    {expandedSections.emergencyContacts && (
                        <div className="profile-section-body">
                            {emergencyContacts.length > 0 ? (
                                <div className="record-list">
                                    {emergencyContacts.map((contact, index) => (
                                        <div
                                            key={
                                                contact.emergencyContactId ||
                                                contact.personEmergencyContactId ||
                                                index
                                            }
                                            className="professional-record"
                                        >
                                            <div className="record-number">
                                                {index + 1}
                                            </div>

                                            <div className="record-content">
                                                <div className="record-heading">
                                                    <h4>
                                                        {contact.contactName ||
                                                            "Emergency Contact"}
                                                    </h4>
                                                </div>

                                                <div className="record-grid">
                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            NAME:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.contactName || "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            RELATIONSHIP:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.relationship || "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            PHONE:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.phoneNumber
                                                                ? formatPhoneNumber(
                                                                    contact.phoneNumber
                                                                )
                                                                : "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            ADDRESS LINE 1:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.addressLine1 || "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            ADDRESS LINE 2:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.addressLine2 || "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            CITY:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.city || "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            STATE:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.state || "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            COUNTRY:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.country || "N/A"}
                                                        </strong>
                                                    </div>

                                                    <div className="record-field">
                                                        <span className="field-label">
                                                            ZIP CODE:
                                                        </span>

                                                        <strong className="field-value">
                                                            {contact.zipcode || "N/A"}
                                                        </strong>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <div className="empty-state-icon">
                                        <FiUsers />
                                    </div>

                                    <h4>
                                        No Emergency Contacts
                                    </h4>

                                    <p>
                                        No emergency contact information has been added yet.
                                    </p>

                                    <button
                                        type="button"
                                        className="empty-state-action"
                                        onClick={() =>
                                            openModal(
                                                "emergencyContacts"
                                            )
                                        }
                                    >
                                        <FiPlus />
                                        Update Emergency Contact
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="profile-section">
                    <SectionHeader
                        section="documents"
                        icon={<FiFileText />}
                        title="Uploaded Documents"
                        subtitle="View and manage your documents"
                        badgeText={`${getUploadedDocsCount()} Uploaded`}
                        themeClass="theme-blue"
                        actionLabel="Upload"
                        actionIcon={FiUpload}
                        onAction={() =>
                            openModal("documents")
                        }
                    />

                    {expandedSections.documents && (
                        <div className="profile-section-body">
                            {documents.length > 0 ? (
                                <div className="documents-grid-layout">
                                    {documents.map(
                                        renderDocumentCard
                                    )}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <div className="empty-state-icon">
                                        <FiFileText />
                                    </div>

                                    <h4>
                                        No Documents Uploaded
                                    </h4>

                                    <p>
                                        No documents have been uploaded yet.
                                    </p>

                                    <button
                                        type="button"
                                        className="empty-state-action"
                                        onClick={() =>
                                            openModal("documents")
                                        }
                                    >
                                        <FiUpload />
                                        Upload Document
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>

            {activeSection === "personal" && (
                <div
                    className="modal-overlay"
                    onClick={handleOutsideClick}
                >
                    <div className="modal-container animated-modal">
                        <div className="modal-header">
                            <div className="modal-title-wrapper">
                                <span className="modal-title-icon">
                                    <FiUser />
                                </span>

                                <div>
                                    <h3>
                                        Personal Information
                                    </h3>
                                    <p>
                                        Update basic student details
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={closeAllModals}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form
                            onSubmit={(e) =>
                                handleSaveSection(
                                    "personal",
                                    e
                                )
                            }
                            className="modal-form-layout"
                        >
                            <div className="form-input-group">
                                <label>First Name</label>
                                <input
                                    type="text"
                                    name="firstName"
                                    className="form-control"
                                    value={formData.firstName}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Middle Name</label>
                                <input
                                    type="text"
                                    name="middleName"
                                    className="form-control"
                                    value={formData.middleName}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Last Name</label>
                                <input
                                    type="text"
                                    name="lastName"
                                    className="form-control"
                                    value={formData.lastName}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Gender</label>
                                <input
                                    type="text"
                                    className="form-control form-control-readonly"
                                    value={formData.gender || "N/A"}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Birth Year</label>
                                <input
                                    type="text"
                                    className="form-control form-control-readonly"
                                    value={formData.birthYear || "N/A"}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Nationality</label>
                                <input
                                    type="text"
                                    className="form-control form-control-readonly"
                                    value={formData.nationality || "N/A"}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Primary Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    className="form-control form-control-readonly"
                                    value={formData.email}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Primary Phone</label>
                                <input
                                    type="text"
                                    name="phone"
                                    className="form-control form-control-readonly"
                                    value={formData.phone}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Alternate Phone</label>
                                <input
                                    type="text"
                                    name="alternatePhone"
                                    className="form-control"
                                    placeholder="Enter 10-digit phone number"
                                    value={formData.alternatePhone}
                                    maxLength={10}
                                    onChange={(e) => {
                                        const onlyNums =
                                            e.target.value
                                                .replace(/\D/g, "")
                                                .slice(0, 10);

                                        setFormData(
                                            (prev) => ({
                                                ...prev,
                                                alternatePhone:
                                                onlyNums
                                            })
                                        );
                                    }}
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Alternate Email</label>
                                <input
                                    type="email"
                                    name="alternateEmail"
                                    className="form-control"
                                    value={formData.alternateEmail}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="form-action-buttons">
                                <button
                                    type="button"
                                    className="btn-modal-cancel"
                                    onClick={closeAllModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-modal-save"
                                >
                                    <FiSave />
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {activeSection === "visa" && (
                <div
                    className="modal-overlay"
                    onClick={handleOutsideClick}
                >
                    <div className="modal-container animated-modal visa-modal">
                        <div className="modal-header">
                            <div className="modal-title-wrapper">
                                <span className="modal-title-icon">
                                    <FiCreditCard />
                                </span>

                                <div>
                                    <h3>
                                        Visa & Immigration
                                    </h3>
                                    <p>
                                        Update immigration information
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={closeAllModals}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form
                            onSubmit={(e) =>
                                handleSaveSection(
                                    "visa",
                                    e
                                )
                            }
                            className="modal-form-layout"
                        >
                            <div className="form-input-group">
                                <label>Visa Type</label>

                                <select
                                    name="visaType"
                                    className="form-control select-dropdown"
                                    value={formData.visaType}
                                    onChange={(e) => {
                                        const value =
                                            e.target.value;

                                        setFormData(
                                            (prev) => ({
                                                ...prev,
                                                visaType: value,
                                                eadType:
                                                    value ===
                                                    "EAD"
                                                        ? prev.eadType
                                                        : "",
                                                otherEadType:
                                                    value ===
                                                    "EAD"
                                                        ? prev.otherEadType
                                                        : "",
                                                visaExpiryDate:
                                                    value ===
                                                    "EAD"
                                                        ? prev.visaExpiryDate
                                                        : ""
                                            })
                                        );
                                    }}
                                >
                                    <option value="">
                                        Select Visa
                                    </option>

                                    {availableVisaOptions.map(
                                        (visa) => (
                                            <option
                                                key={
                                                    visa.visaId
                                                }
                                                value={
                                                    visa.visaId
                                                }
                                            >
                                                {
                                                    visa.visaName
                                                }
                                            </option>
                                        )
                                    )}
                                </select>
                            </div>

                            {showEadType && (
                                <div className="form-input-group">
                                    <label>
                                        EAD Type
                                    </label>

                                    <select
                                        name="eadType"
                                        className="form-control select-dropdown"
                                        value={
                                            formData.eadType
                                        }
                                        onChange={(e) => {
                                            const value =
                                                e.target.value;

                                            setFormData(
                                                (prev) => ({
                                                    ...prev,
                                                    eadType:
                                                    value,
                                                    otherEadType:
                                                        value ===
                                                        "Other"
                                                            ? prev.otherEadType
                                                            : ""
                                                })
                                            );
                                        }}
                                    >
                                        <option value="">
                                            Select EAD Type
                                        </option>

                                        {eadTypes.map(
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
                                </div>
                            )}

                            {showOtherEadType && (
                                <div className="form-input-group">
                                    <label>
                                        Specify EAD Type
                                    </label>

                                    <input
                                        type="text"
                                        name="otherEadType"
                                        className="form-control"
                                        placeholder="Enter custom EAD type"
                                        value={
                                            formData.otherEadType
                                        }
                                        onChange={
                                            handleInputChange
                                        }
                                    />
                                </div>
                            )}

                            {showExpiryDate && (
                                <div className="form-input-group">
                                    <label>
                                        Visa Expiry Date
                                    </label>

                                    <input
                                        type="date"
                                        name="visaExpiryDate"
                                        className="form-control"
                                        value={
                                            formData.visaExpiryDate
                                        }
                                        onChange={
                                            handleInputChange
                                        }
                                    />
                                </div>
                            )}

                            <div className="form-action-buttons">
                                <button
                                    type="button"
                                    className="btn-modal-cancel"
                                    onClick={closeAllModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-modal-save"
                                >
                                    <FiSave />
                                    Save Visa
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {activeSection === "address" && (
                <div
                    className="modal-overlay"
                    onClick={handleOutsideClick}
                >
                    <div className="modal-container animated-modal">
                        <div className="modal-header">
                            <div className="modal-title-wrapper">
                                <span className="modal-title-icon">
                                    <FiMapPin />
                                </span>

                                <div>
                                    <h3>
                                        Address Information
                                    </h3>
                                    <p>
                                        Update current address
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={closeAllModals}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form
                            onSubmit={(e) =>
                                handleSaveSection(
                                    "address",
                                    e
                                )
                            }
                            className="modal-form-layout"
                        >
                            <div className="form-input-group full-width">
                                <label>
                                    Address Line
                                </label>

                                <input
                                    type="text"
                                    name="addressLine"
                                    className="form-control"
                                    value={
                                        formData.addressLine
                                    }
                                    onChange={
                                        handleInputChange
                                    }
                                />
                            </div>

                            <div className="form-input-group full-width">
                                <label>
                                    Address Line 2
                                </label>

                                <input
                                    type="text"
                                    name="addressLine2"
                                    className="form-control"
                                    value={
                                        formData.addressLine2
                                    }
                                    onChange={
                                        handleInputChange
                                    }
                                />
                            </div>

                            <div className="form-input-group">
                                <label>City</label>

                                <input
                                    type="text"
                                    name="city"
                                    className="form-control"
                                    value={
                                        formData.city
                                    }
                                    onChange={
                                        handleInputChange
                                    }
                                />
                            </div>

                            <div className="form-input-group">
                                <label>State</label>

                                <input
                                    type="text"
                                    name="state"
                                    className="form-control"
                                    value={
                                        formData.state
                                    }
                                    onChange={
                                        handleInputChange
                                    }
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Country</label>

                                <input
                                    type="text"
                                    name="country"
                                    className="form-control form-control-readonly"
                                    value={
                                        formData.country
                                    }
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>ZIP Code</label>

                                <input
                                    type="text"
                                    name="zipcode"
                                    className="form-control"
                                    value={
                                        formData.zipcode
                                    }
                                    onChange={
                                        handleInputChange
                                    }
                                />
                            </div>

                            <div className="form-action-buttons">
                                <button
                                    type="button"
                                    className="btn-modal-cancel"
                                    onClick={closeAllModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-modal-save"
                                >
                                    <FiSave />
                                    Save Address
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {activeSection === "education" && (
                <div
                    className="modal-overlay"
                    onClick={handleOutsideClick}
                >
                    <div className="modal-container animated-modal">
                        <div className="modal-header">
                            <div className="modal-title-wrapper">
                                <span className="modal-title-icon">
                                    <FiBookOpen />
                                </span>

                                <div>
                                    <h3>
                                        Add Education
                                    </h3>

                                    <p>
                                        Add academic qualification
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={closeAllModals}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form
                            onSubmit={(e) =>
                                handleSaveSection(
                                    "education",
                                    e
                                )
                            }
                            className="modal-form-layout"
                        >
                            <div className="form-input-group">
                                <label>
                                    Degree Name
                                </label>

                                <select
                                    name="qualification"
                                    className="form-control select-dropdown"
                                    value={
                                        formData
                                            .newEducation
                                            .qualification
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newEducation",
                                            e
                                        )
                                    }
                                    required
                                >
                                    <option value="">
                                        Select Degree
                                    </option>

                                    {degreeOptions.map(
                                        (degree) => (
                                            <option
                                                key={degree}
                                                value={degree}
                                            >
                                                {degree}
                                            </option>
                                        )
                                    )}
                                </select>
                            </div>

                            <div className="form-input-group">
                                <label>
                                    Passing Year
                                </label>

                                <select
                                    name="passingYear"
                                    className="form-control select-dropdown"
                                    value={
                                        formData
                                            .newEducation
                                            .passingYear
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newEducation",
                                            e
                                        )
                                    }
                                    required
                                >
                                    <option value="">
                                        Select Year
                                    </option>

                                    {yearsArray.map(
                                        (year) => (
                                            <option
                                                key={year}
                                                value={year}
                                            >
                                                {year}
                                            </option>
                                        )
                                    )}
                                </select>
                            </div>

                            <div className="form-input-group full-width">
                                <label>
                                    Institute Name
                                </label>

                                <input
                                    type="text"
                                    name="instituteName"
                                    className="form-control"
                                    value={
                                        formData
                                            .newEducation
                                            .instituteName
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newEducation",
                                            e
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div className="form-input-group full-width">
                                <label>
                                    Field of Study
                                </label>

                                <input
                                    type="text"
                                    name="fieldOfStudy"
                                    className="form-control"
                                    value={
                                        formData
                                            .newEducation
                                            .fieldOfStudy
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newEducation",
                                            e
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div className="form-action-buttons">
                                <button
                                    type="button"
                                    className="btn-modal-cancel"
                                    onClick={closeAllModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-modal-save"
                                >
                                    <FiPlus />
                                    Add Education
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {activeSection === "experience" && (
                <div
                    className="modal-overlay"
                    onClick={handleOutsideClick}
                >
                    <div className="modal-container animated-modal">
                        <div className="modal-header">
                            <div className="modal-title-wrapper">
                                <span className="modal-title-icon">
                                    <FiBriefcase />
                                </span>

                                <div>
                                    <h3>
                                        Add Professional Experience
                                    </h3>

                                    <p>
                                        Add employment history
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={closeAllModals}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form
                            onSubmit={(e) =>
                                handleSaveSection(
                                    "experience",
                                    e
                                )
                            }
                            className="modal-form-layout"
                        >
                            <div className="form-input-group full-width">
                                <label>
                                    Company Name
                                </label>

                                <input
                                    type="text"
                                    name="companyName"
                                    className="form-control"
                                    value={
                                        formData
                                            .newExperience
                                            .companyName
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newExperience",
                                            e
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div className="form-input-group">
                                <label>
                                    Job Title
                                </label>

                                <input
                                    type="text"
                                    name="designation"
                                    className="form-control"
                                    value={
                                        formData
                                            .newExperience
                                            .designation
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newExperience",
                                            e
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div className="form-input-group">
                                <label>
                                    Start Date
                                </label>

                                <input
                                    type="date"
                                    name="startDate"
                                    className="form-control"
                                    value={
                                        formData
                                            .newExperience
                                            .startDate
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newExperience",
                                            e
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div className="form-input-group">
                                <label>
                                    End Date
                                </label>

                                <input
                                    type="date"
                                    name="endDate"
                                    className="form-control"
                                    value={
                                        formData
                                            .newExperience
                                            .endDate
                                    }
                                    onChange={(e) =>
                                        handleNestedChange(
                                            "newExperience",
                                            e
                                        )
                                    }
                                    disabled={
                                        formData
                                            .newExperience
                                            .currentlyWorking
                                    }
                                />
                            </div>

                            <div className="form-input-group full-width">
                                <label className="currently-working-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={
                                            formData
                                                .newExperience
                                                .currentlyWorking
                                        }
                                        onChange={(e) => {
                                            const checked =
                                                e.target.checked;

                                            setFormData(
                                                (prev) => ({
                                                    ...prev,
                                                    newExperience:
                                                        {
                                                            ...prev.newExperience,
                                                            currentlyWorking:
                                                            checked,
                                                            endDate:
                                                                checked
                                                                    ? ""
                                                                    : prev
                                                                        .newExperience
                                                                        .endDate
                                                        }
                                                })
                                            );
                                        }}
                                    />

                                    <span>
                                        Currently Working
                                    </span>
                                </label>
                            </div>

                            <div className="form-action-buttons">
                                <button
                                    type="button"
                                    className="btn-modal-cancel"
                                    onClick={closeAllModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-modal-save"
                                >
                                    <FiPlus />
                                    Add Experience
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}


            {activeSection === "emergencyContacts" && (
                <div
                    className="modal-overlay"
                    onClick={handleOutsideClick}
                >
                    <div className="modal-container animated-modal">
                        <div className="modal-header">
                            <div className="modal-title-wrapper">
                                <span className="modal-title-icon">
                                    <FiUsers />
                                </span>

                                <div>
                                    <h3>Update Emergency Contact</h3>
                                    <p>Update emergency contact information</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={closeAllModals}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form
                            onSubmit={(e) =>
                                handleSaveSection(
                                    "emergencyContacts",
                                    e
                                )
                            }
                            className="modal-form-layout"
                        >
                            <div className="form-input-group full-width">
                                <label>Contact Name</label>

                                <input
                                    type="text"
                                    name="contactName"
                                    className="form-control"
                                    value={formData.emergencyContacts?.[0]?.contactName || ""}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            emergencyContacts: [
                                                {
                                                    ...(prev.emergencyContacts?.[0] || {}),
                                                    contactName: e.target.value
                                                }
                                            ]
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Relationship</label>

                                <input
                                    type="text"
                                    name="relationship"
                                    className="form-control"
                                    value={formData.emergencyContacts?.[0]?.relationship || ""}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            emergencyContacts: [
                                                {
                                                    ...(prev.emergencyContacts?.[0] || {}),
                                                    relationship: e.target.value
                                                }
                                            ]
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Phone Number</label>

                                <input
                                    type="text"
                                    name="phoneNumber"
                                    className="form-control"
                                    maxLength={15}
                                    value={formData.emergencyContacts?.[0]?.phoneNumber || ""}
                                    onChange={(e) => {
                                        const onlyNums = e.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 15);

                                        setFormData((prev) => ({
                                            ...prev,
                                            emergencyContacts: [
                                                {
                                                    ...(prev.emergencyContacts?.[0] || {}),
                                                    phoneNumber: onlyNums
                                                }
                                            ]
                                        }));
                                    }}
                                    required
                                />
                            </div>

                            <div className="form-input-group full-width">
                                <label>Address Line 1</label>

                                <input
                                    type="text"
                                    name="addressLine1"
                                    className="form-control"
                                    value={formData.emergencyContacts?.[0]?.addressLine1 || ""}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            emergencyContacts: [
                                                {
                                                    ...(prev.emergencyContacts?.[0] || {}),
                                                    addressLine1: e.target.value
                                                }
                                            ]
                                        }))
                                    }
                                />
                            </div>

                            <div className="form-input-group full-width">
                                <label>Address Line 2</label>

                                <input
                                    type="text"
                                    name="addressLine2"
                                    className="form-control"
                                    value={formData.emergencyContacts?.[0]?.addressLine2 || ""}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            emergencyContacts: [
                                                {
                                                    ...(prev.emergencyContacts?.[0] || {}),
                                                    addressLine2: e.target.value
                                                }
                                            ]
                                        }))
                                    }
                                />
                            </div>

                            <div className="form-input-group">
                                <label>City</label>

                                <input
                                    type="text"
                                    name="city"
                                    className="form-control form-control-readonly"
                                    value={formData.emergencyContacts?.[0]?.city || ""}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>State</label>

                                <input
                                    type="text"
                                    name="state"
                                    className="form-control form-control-readonly"
                                    value={formData.emergencyContacts?.[0]?.state || ""}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Country</label>

                                <input
                                    type="text"
                                    name="country"
                                    className="form-control form-control-readonly"
                                    value={formData.emergencyContacts?.[0]?.country || ""}
                                    readOnly
                                />
                            </div>

                            <div className="form-input-group">
                                <label>Zip Code</label>

                                <input
                                    type="text"
                                    name="zipcode"
                                    className="form-control"
                                    value={formData.emergencyContacts?.[0]?.zipcode || ""}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            emergencyContacts: [
                                                {
                                                    ...(prev.emergencyContacts?.[0] || {}),
                                                    zipcode: e.target.value
                                                }
                                            ]
                                        }))
                                    }
                                />
                            </div>

                            <div className="form-action-buttons">
                                <button
                                    type="button"
                                    className="btn-modal-cancel"
                                    onClick={closeAllModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-modal-save"
                                >
                                    <FiSave />
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}


            {activeSection === "documents" && (
                <div
                    className="modal-overlay"
                    onClick={handleOutsideClick}
                >
                    <div className="modal-container animated-modal">
                        <div className="modal-header">
                            <div className="modal-title-wrapper">
                                <span className="modal-title-icon">
                                    <FiUpload />
                                </span>

                                <div>
                                    <h3>
                                        Upload Document
                                    </h3>

                                    <p>
                                        Add a student document
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={closeAllModals}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form
                            onSubmit={(e) =>
                                handleSaveSection(
                                    "documents",
                                    e
                                )
                            }
                            className="modal-form-layout"
                        >
                            <div className="form-input-group full-width">
                                <label>
                                    Document Type
                                </label>

                                <input
                                    type="text"
                                    name="selectedDocType"
                                    className="form-control"
                                    placeholder="Enter document type"
                                    value={
                                        formData.selectedDocType
                                    }
                                    onChange={
                                        handleInputChange
                                    }
                                    required
                                />
                            </div>

                            <div className="form-input-group full-width">
                                <label>
                                    Choose File
                                </label>

                                <input
                                    type="file"
                                    className="form-control file-input-control"
                                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                                    onChange={
                                        handleFileChange
                                    }
                                    required
                                />

                                {formData.documentFile && (
                                    <span className="selected-file-name">
                                        {formData.documentFile.name}
                                    </span>
                                )}
                            </div>

                            <div className="form-action-buttons">
                                <button
                                    type="button"
                                    className="btn-modal-cancel"
                                    onClick={closeAllModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-modal-save"
                                >
                                    <FiUpload />
                                    Upload File
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}