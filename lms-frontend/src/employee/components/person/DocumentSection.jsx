import React, { useEffect, useMemo, useRef, useState } from "react";
import api from "../../../api/axios";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ACCEPTED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
];

/**
 * ID proof configuration.
 * Each ID type decides how many upload slots appear and which documentType
 * is stored for each slot.
 */
const ID_TYPES = {
  DRIVING_LICENSE: {
    label: "Driving License",
    slots: [
      { type: "ID_DRIVING_LICENSE_FRONT", label: "Front Image" },
      { type: "ID_DRIVING_LICENSE_BACK", label: "Back Image" }
    ]
  },
  PASSPORT: {
    label: "Passport",
    slots: [{ type: "ID_PASSPORT", label: "Passport" }]
  },
  GOVERNMENT_ID: {
    label: "Other Government-Issued ID",
    slots: [{ type: "ID_GOVERNMENT_ID", label: "ID Document" }]
  }
};

const getCategory = (type = "") => {
  const value = String(type).toUpperCase();
  if (value.startsWith("RESUME")) return "RESUME";
  if (value.startsWith("ID_")) return "ID";
  if (value.startsWith("EDUCATION")) return "EDUCATION";
  return "OTHER";
};

const idKeyFromDocType = (docType = "") => {
  const value = String(docType).toUpperCase();
  if (value.includes("DRIVING_LICENSE")) return "DRIVING_LICENSE";
  if (value.includes("PASSPORT")) return "PASSPORT";
  if (value.includes("GOVERNMENT_ID")) return "GOVERNMENT_ID";
  return null;
};

const hasFile = (doc) => Boolean(doc?.fileName || doc?.personDocumentId || doc?.file);

function DocumentSection({
                           formData,
                           handleDocumentFileChange,
                           addDocument,      // (type) => void           (fallback)
                           addDocuments,     // (types[]) => void        (preferred, batch)
                           removeDocuments,  // (indices[]) => void      (preferred, batch)
                           removeDocument,   // (index) => void          (fallback)
                           starStyle,
                           errors = {}
                         }) {
  const documents = formData?.documents || [];
  const [viewingIndex, setViewingIndex] = useState(null);

  /* ---------- parent helpers (batch-safe) ---------- */
  const addMany = (types) => {
    if (!types.length) return;
    if (addDocuments) addDocuments(types);
    else types.forEach((t) => addDocument(t));
  };

  const removeMany = (indices) => {
    if (!indices.length) return;
    if (removeDocuments) {
      removeDocuments(indices);
    } else {
      // remove from the end so earlier indices stay valid
      [...indices].sort((a, b) => b - a).forEach((i) => removeDocument(i));
    }
  };

  /* ---------- categorised documents ---------- */
  const indexed = useMemo(
      () => documents.map((doc, index) => ({ doc, index })),
      [documents]
  );

  const resumeDocs = useMemo(
      () => indexed.filter(({ doc }) => getCategory(doc.documentType) === "RESUME"),
      [indexed]
  );

  const educationDocs = useMemo(
      () => indexed.filter(({ doc }) => getCategory(doc.documentType) === "EDUCATION"),
      [indexed]
  );

  /* ---------- ID proof entries (each entry = one dropdown + its uploads) ---------- */
  const [idEntries, setIdEntries] = useState(() => {
    const keys = [];
    documents.forEach((doc) => {
      if (getCategory(doc.documentType) !== "ID" || !hasFile(doc)) return;
      const key = idKeyFromDocType(doc.documentType);
      if (key && !keys.includes(key)) keys.push(key);
    });
    return keys.length ? keys : [""];
  });

  // If saved ID documents arrive after first render (edit mode), sync them once.
  const idSynced = useRef(false);
  useEffect(() => {
    if (idSynced.current) return;
    const keys = [];
    documents.forEach((doc) => {
      if (getCategory(doc.documentType) !== "ID" || !hasFile(doc)) return;
      const key = idKeyFromDocType(doc.documentType);
      if (key && !keys.includes(key)) keys.push(key);
    });
    if (keys.length) {
      idSynced.current = true;
      setIdEntries(keys);
    }
  }, [documents]);

  /* ---------- make sure Resume & Education always have 1 slot ---------- */
  const seeding = useRef(false);
  useEffect(() => {
    const missing = [];
    if (!resumeDocs.length) missing.push("RESUME");
    if (!educationDocs.length) missing.push("EDUCATION");

    if (missing.length && !seeding.current) {
      seeding.current = true;
      addMany(missing);
    }
    if (!missing.length) seeding.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeDocs.length, educationDocs.length]);

  const upload = (index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const documentType = String(
        documents[index]?.documentType || ""
    ).toUpperCase();

    const isResume = documentType.startsWith("RESUME");

    // Resume: PDF only
    if (isResume) {
      const isPdf =
          file.type === "application/pdf" &&
          file.name.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        alert("Resume must be uploaded in PDF format only.");
        event.target.value = "";
        return;
      }
    } else {
      // ID Proof and Education: existing allowed formats
      if (!ACCEPTED_TYPES.includes(file.type)) {
        alert(
            "Only PDF, JPG, JPEG, PNG, DOC and DOCX files are allowed."
        );
        event.target.value = "";
        return;
      }
    }

    // Maximum 5 MB for all documents
    if (file.size > MAX_FILE_SIZE) {
      alert("File size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    handleDocumentFileChange(index, event);
  };

  const viewDocument = async (doc, index) => {
    if (!doc.personDocumentId) {
      alert("Save the document before opening it.");
      return;
    }

    try {
      setViewingIndex(index);

      const response = await api.get(
          `/api/person-documents/${doc.personDocumentId}/file`,
          { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(
          new Blob([response.data], {
            type: response.headers?.["content-type"] || "application/octet-stream"
          })
      );

      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (error) {
      alert(
          error.response?.status === 403 || error.response?.status === 401
              ? "You are not authorized to view this document."
              : "Failed to open document."
      );
    } finally {
      setViewingIndex(null);
    }
  };

  /* ---------- single upload field ---------- */
  const renderUpload = (item, label, { required = false, onRemove } = {}) => {
    const { doc, index } = item;
    const errorKey = `document_${index}_file`;

    return (
        <div className="form-group" key={`${doc.personDocumentId || "new"}-${index}`}>
          <label>
            {label} {required && <span style={starStyle}>*</span>}
          </label>


          <input
              type="file"
              accept={
                getCategory(doc.documentType) === "RESUME"
                    ? ".pdf,application/pdf"
                    : ".pdf,.jpg,.jpeg,.png,.doc,.docx"
              }
              onChange={(event) => upload(index, event)}
              className={errors[errorKey] ? "invalid-field" : ""}
          />


          {doc.fileName && (
              <small style={{ display: "block", marginTop: 6 }}>{doc.fileName}</small>
          )}

          {doc.personDocumentId && (
              <button
                  type="button"
                  className="view-btn"
                  disabled={viewingIndex === index}
                  onClick={() => viewDocument(doc, index)}
              >
                {viewingIndex === index ? "Opening..." : "View Uploaded Document"}
              </button>
          )}

          {errors[errorKey] && (
              <small style={{ color: "#dc3545" }}>{errors[errorKey]}</small>
          )}

          {onRemove && (
              <button type="button" className="btn btn-danger" onClick={onRemove}>
                Remove
              </button>
          )}
        </div>
    );
  };

  /* ---------- ID proof actions ---------- */
  const slotItemsForKey = (key) => {
    if (!key) return [];
    return ID_TYPES[key].slots
        .map((slot) => {
          const item = indexed.find(({ doc }) => doc.documentType === slot.type);
          return item ? { item, label: slot.label } : null;
        })
        .filter(Boolean);
  };

  const changeIdType = (entryIdx, newKey) => {
    const oldKey = idEntries[entryIdx];
    if (oldKey === newKey) return;

    // remove this entry's old slots plus any leftover/default ID slots
    // (keep only the ones that belong to the other ID entries)
    const keptTypes = idEntries
        .filter((k, i) => i !== entryIdx && k)
        .flatMap((k) => ID_TYPES[k].slots.map((s) => s.type));
    removeMany(
        indexed
            .filter(
                ({ doc }) =>
                    getCategory(doc.documentType) === "ID" &&
                    !keptTypes.includes(doc.documentType)
            )
            .map(({ index }) => index)
    );

    // create the new type's slots
    if (newKey) addMany(ID_TYPES[newKey].slots.map((s) => s.type));

    setIdEntries((prev) => prev.map((k, i) => (i === entryIdx ? newKey : k)));
  };

  const removeIdEntry = (entryIdx) => {
    const key = idEntries[entryIdx];
    if (key) {
      const types = ID_TYPES[key].slots.map((s) => s.type);
      removeMany(
          indexed
              .filter(({ doc }) => types.includes(doc.documentType))
              .map(({ index }) => index)
      );
    }
    setIdEntries((prev) => prev.filter((_, i) => i !== entryIdx));
  };

  const lastIdKey = idEntries[idEntries.length - 1];
  const lastIdUploaded = slotItemsForKey(lastIdKey).some(({ item }) =>
      hasFile(item.doc)
  );
  const canAddId =
      idEntries.length < Object.keys(ID_TYPES).length && lastIdKey && lastIdUploaded;

  /* ---------- Education actions ---------- */
  const lastEducation = educationDocs[educationDocs.length - 1];
  const canAddEducation = lastEducation && hasFile(lastEducation.doc);

  return (
      <div>
        <h3 className="form-section-title">Document Information</h3>

        {errors.documents && (
            <div style={{ color: "#dc3545", marginBottom: 15 }}>{errors.documents}</div>
        )}

        {/* 1. Resume — exactly one */}
        <section className="document-category">
          <h4>
            1. Resume <span style={starStyle}>*</span>
          </h4>
          <p>Upload your resume in PDF format only; maximum 5 MB.</p>

          <div className="form-grid">
            {resumeDocs
                .slice(0, 1)
                .map((item) => renderUpload(item, "Resume", { required: true }))}
          </div>
        </section>

        <hr />

        {/* 2. ID Proof */}
        <section className="document-category">
          <h4>
            2. ID Proof <span style={starStyle}>*</span>
          </h4>
          <p>Select an ID type and upload the document. PDF, JPG, PNG; maximum 5 MB.</p>

          {idEntries.map((key, entryIdx) => {
            const usedByOthers = idEntries.filter((_, i) => i !== entryIdx);
            const options = Object.entries(ID_TYPES).filter(
                ([k]) => k === key || !usedByOthers.includes(k)
            );

            return (
                <div
                    key={`id-entry-${entryIdx}`}
                    style={{ marginBottom: 16 }}
                >
                  <div className="form-group">
                    <label>
                      ID Proof Type <span style={starStyle}>*</span>
                    </label>
                    <select
                        style={{ width: 260, maxWidth: "32%" }}
                        value={key}
                        onChange={(e) => changeIdType(entryIdx, e.target.value)}

                    >
                      <option value="" disabled hidden>
                        Select
                      </option>
                      {options.map(([k, cfg]) => (
                          <option key={k} value={k}>
                            {cfg.label}
                          </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-grid">
                    {slotItemsForKey(key).map(({ item, label }) =>
                        renderUpload(item, label, { required: true })
                    )}
                  </div>

                  {entryIdx > 0 && (
                      <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => removeIdEntry(entryIdx)}
                      >
                        Remove
                      </button>
                  )}
                </div>
            );
          })}

          {canAddId && (
              <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setIdEntries((prev) => [...prev, ""])}
              >
                + Add Document
              </button>
          )}
        </section>

        <hr />

        {/* 3. Educational documents */}
        <section className="document-category">
          <h4>3. Educational Documents </h4>
          <p>
            Upload your diploma, transcript, degree certificate or other educational
            document.
          </p>

          <div className="form-grid">
            {educationDocs.map((item, position) =>
                renderUpload(item, "Educational Document", {
                  onRemove: position > 0 ? () => removeMany([item.index]) : undefined
                })
            )}
          </div>

          {canAddEducation && (
              <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => addMany(["EDUCATION"])}
              >
                + Add Document
              </button>
          )}
        </section>
      </div>
  );
}

export default DocumentSection;