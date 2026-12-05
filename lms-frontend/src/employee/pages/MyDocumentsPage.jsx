import React, { useEffect, useMemo, useState } from "react";
import { FiUploadCloud, FiFileText, FiCheckCircle, FiClock, FiAlertCircle, FiRefreshCw } from "react-icons/fi";
import api from "../../api/axios";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/my-documents.css";

const DOCUMENTS = [
    { type: "IDENTITY_PROOF", label: "Identity Proof", required: true, hint: "Government-issued identity document" },
    { type: "EDUCATION_CERTIFICATE", label: "Education Certificates", required: true, hint: "Upload your applicable education certificates" },
    { type: "OFFER_LETTER", label: "Offer Letter", group: "experience", required: false, hint: "For experienced employees — one of Offer Letter or Experience Letter is required" },
    { type: "EXPERIENCE_LETTER", label: "Experience Letter", group: "experience", required: false, hint: "For experienced employees — one of Offer Letter or Experience Letter is required" },
    { type: "PROFESSIONAL_CERTIFICATE", label: "Other Professional Certificates", required: false, hint: "Optional — upload if you have any" },
];

function MyDocumentsPage() {
    const { showToast } = useToast();
    const [documents, setDocuments] = useState([]);
    const [files, setFiles] = useState({});
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState("");
    const [error, setError] = useState("");

    const loadDocuments = async () => {
        setLoading(true);
        setError("");
        try {
            const response = await api.get("/api/person-documents/me");
            const data = Array.isArray(response.data) ? response.data : [];
            setDocuments(data);
        } catch (e) {
            setError(e?.response?.data?.message || "Unable to load your documents. Please sign in again or contact HR.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadDocuments(); }, []);

    const uploadedTypes = useMemo(() => new Set(documents.map(d => normalizeType(d.documentType))), [documents]);
    const requiredUploaded = DOCUMENTS.filter(d => d.required && uploadedTypes.has(d.type)).length;
    const experienceDocumentUploaded = uploadedTypes.has("OFFER_LETTER") || uploadedTypes.has("EXPERIENCE_LETTER");

    const handleFileSelect = (docType, file) => {
        if (!file) {
            setFiles(current => ({ ...current, [docType]: null }));
            return;
        }
        const allowedTypes = ["application/pdf", "image/png", "image/jpeg"];
        const allowedExtensions = /\.(pdf|png|jpe?g)$/i;
        if (!allowedTypes.includes(file.type) || !allowedExtensions.test(file.name)) {
            showToast("Only PDF, PNG, JPG or JPEG files are allowed.", "error");
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            showToast("Maximum file size is 10 MB.", "error");
            return;
        }
        setFiles(current => ({ ...current, [docType]: file }));
    };

    const handleUpload = async (docType) => {
        const file = files[docType];
        if (!file) {
            showToast("Please choose a file first.", "error");
            return;
        }
        const form = new FormData();
        form.append("documentType", docType);
        form.append("file", file);
        setUploading(docType);
        try {
            await api.post("/api/person-documents/me", form, { headers: { "Content-Type": "multipart/form-data" } });
            setFiles(current => ({ ...current, [docType]: null }));
            showToast("Document uploaded successfully.", "success");
            await loadDocuments();
            // Refresh the bell after backend removes the document reminder on checklist completion.
            window.dispatchEvent(new Event("notification-created"));
            window.dispatchEvent(new Event("notification-read"));
            window.dispatchEvent(new Event("notification-removed"));
        } catch (e) {
            showToast(e?.response?.data?.message || "Document upload failed. Please try again.", "error");
        } finally {
            setUploading("");
        }
    };

    const latestFor = (type) => documents.filter(d => normalizeType(d.documentType) === type).sort((a,b) => (b.personDocumentId || 0) - (a.personDocumentId || 0))[0];

    return (
        <main className="my-documents-page">
            <header className="my-documents-header">
                <div className="my-documents-title-icon"><FiFileText /></div>
                <div className="my-documents-heading">
                    <p className="my-documents-eyebrow">EMPLOYEE SELF-SERVICE</p>
                    <h1>My Documents</h1>
                    <p>Upload your onboarding documents securely. Required documents are marked clearly below.</p>
                </div>
                <button className="my-documents-refresh" type="button" onClick={loadDocuments} disabled={loading}><FiRefreshCw /> Refresh</button>
            </header>

            <section className="my-documents-progress-card">
                <div><span className="my-documents-progress-label">Required documents uploaded</span><strong>{requiredUploaded + (experienceDocumentUploaded ? 1 : 0)} of {DOCUMENTS.filter(d => d.required).length + 1}</strong></div>
                <div className="my-documents-progress-track"><span style={{ width: `${(requiredUploaded + (experienceDocumentUploaded ? 1 : 0)) / (DOCUMENTS.filter(d => d.required).length + 1) * 100}%` }} /></div>
                <p>Identity Proof and applicable Education Certificates are compulsory. Experienced employees must upload at least one of Offer Letter or Experience Letter. Other professional certificates are optional.</p>
                <div className={`my-documents-experience-rule ${experienceDocumentUploaded ? "is-satisfied" : "is-pending"}`}><strong>Experienced employee requirement:</strong> {experienceDocumentUploaded ? "Satisfied — an Offer Letter or Experience Letter is uploaded." : "Pending — upload either an Offer Letter or an Experience Letter if you have prior work experience."}</div>
            </section>

            {error && <div className="my-documents-error"><FiAlertCircle /><span>{error}</span><button type="button" onClick={loadDocuments}>Try again</button></div>}
            {loading ? <div className="my-documents-state"><span className="my-documents-spinner" /> Loading your documents…</div> : !error && (
                <section className="my-documents-grid" aria-label="Document checklist">
                    {DOCUMENTS.map(item => {
                        const uploaded = latestFor(item.type);
                        const experienceType = item.group === "experience";
                        const experienceGroupSatisfied = experienceDocumentUploaded;
                        return <article className={`my-document-card ${uploaded ? "is-uploaded" : ""}`} key={item.type}>
                            <div className="my-document-card-top">
                                <div className="my-document-icon"><FiFileText /></div>
                                <span className={`my-document-status ${uploaded ? "status-uploaded" : item.required ? "status-pending" : "status-optional"}`}>
                  {uploaded ? <><FiCheckCircle /> Uploaded</> : item.required ? <><FiClock /> Pending</> : experienceType ? (experienceGroupSatisfied ? "Alternative met" : "One of two required") : "Optional"}
                </span>
                            </div>
                            <h2>{item.label} {item.required && <span className="my-document-required">Required</span>}{experienceType && <span className="my-document-required">One-of requirement</span>}</h2>
                            <p className="my-document-hint">{item.hint}</p>
                            {uploaded && <div className="my-document-existing"><FiCheckCircle /><span title={uploaded.fileName}>{uploaded.fileName || "File uploaded"}</span></div>}
                            <label className="my-document-file-label" htmlFor={`file-${item.type}`}><FiUploadCloud /> {files[item.type]?.name || "Choose a file"}</label>
                            <input id={`file-${item.type}`} type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => handleFileSelect(item.type, e.target.files?.[0] || null)} />
                            <button className="my-document-upload-btn" type="button" disabled={!files[item.type] || uploading === item.type} onClick={() => handleUpload(item.type)}>
                                <FiUploadCloud /> {uploading === item.type ? "Uploading…" : uploaded ? "Upload replacement" : "Upload document"}
                            </button>
                        </article>;
                    })}
                </section>
            )}
            <p className="my-documents-footer-note">Accepted formats: PDF, JPG, JPEG and PNG. Do not upload another person's personal documents.</p>
        </main>
    );
}

function normalizeType(value) {
    const text = String(value || "").trim().toUpperCase().replace(/[ -]+/g, "_");
    const aliases = {
        IDENTITY: "IDENTITY_PROOF", ID_PROOF: "IDENTITY_PROOF", AADHAAR: "IDENTITY_PROOF", PASSPORT: "IDENTITY_PROOF",
        EDUCATION: "EDUCATION_CERTIFICATE", EDUCATIONAL_CERTIFICATE: "EDUCATION_CERTIFICATE", DEGREE_CERTIFICATE: "EDUCATION_CERTIFICATE",
        OFFERLETTER: "OFFER_LETTER", EXPERIENCE: "EXPERIENCE_LETTER", PROFESSIONAL_CERTIFICATE_OTHER: "PROFESSIONAL_CERTIFICATE"
    };
    return aliases[text] || text;
}

export default MyDocumentsPage;
