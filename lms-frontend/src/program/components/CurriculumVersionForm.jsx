import React, { useEffect, useState } from "react";
import { validateCurriculumVersion } from "../utils/curriculumValidation";
import "../styles/curriculum.css";
const CurriculumVersionForm = ({
                                   initialData = null,
                                   programId,
                                   onSubmit,
                                   onCancel,
                                   loading = false,
                                   programName = ""
                               }) => {
    const isEdit = Boolean(initialData?.curriculumVersionId);
    const [form, setForm] = useState({
        programId: programId || "",
        versionNumber: "",
        versionName: "",
        description: "",
        totalWeeks: ""
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        setForm({
            programId: initialData?.programId || programId || "",
            versionNumber: initialData?.versionNumber ?? "",
            versionName: initialData?.versionName || "",
            description: initialData?.description || "",
            totalWeeks: initialData?.totalWeeks ?? ""
        });
        setErrors({});
    }, [initialData, programId]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            ...form,
            programId: Number(form.programId),
            versionNumber: Number(form.versionNumber),
            totalWeeks: Number(form.totalWeeks)
        };
        const validation = validateCurriculumVersion(payload);
        if (Object.keys(validation).length) {
            setErrors(validation);
            return;
        }
        onSubmit(payload);
    };

    return (
        <form className="curriculum-form" onSubmit={handleSubmit} noValidate>
            <div className="form-header">
                <h2>{isEdit ? "Update Curriculum Version" : "Create Curriculum Version"}</h2>
                {!isEdit && <p>Version details are generated from the selected program.</p>}
            </div>
            <div className="form-grid">
                <div className="form-group">
                    <label>Version Number</label>
                    <input
                        id="versionNumber"
                        type="number"
                        name="versionNumber"
                        value={form.versionNumber}
                        placeholder="Version number…"
                        onChange={handleChange}
                        min="1"
                        required
                        readOnly={!isEdit}
                    />
                    {errors.versionNumber && <small className="field-error">{errors.versionNumber}</small>}
                </div>
                <div className="form-group">
                    <label>Version Name</label>
                    <input
                        id="versionName"
                        type="text"
                        name="versionName"
                        value={form.versionName}
                        placeholder="Version name…"
                        onChange={handleChange}
                        maxLength="100"
                        required
                        readOnly={false}
                    />
                    {errors.versionName && <small className="field-error">{errors.versionName}</small>}
                </div>
                <div className="form-group full-width">
                    <label>Program Description</label>
                    <textarea
                        id="description"
                        name="description"
                        value={form.description}
                        placeholder="Program description…"
                        onChange={handleChange}
                        maxLength="5000"
                        rows="4"
                        readOnly={false}
                    />
                    {errors.description && <small className="field-error">{errors.description}</small>}
                </div>
                <div className="form-group">
                    <label>Total Weeks</label>
                    <input
                        id="totalWeeks"
                        type="number"
                        name="totalWeeks"
                        value={form.totalWeeks}
                        placeholder="Total weeks…"
                        onChange={handleChange}
                        min="1"
                        required
                        readOnly={false}
                    />
                    {errors.totalWeeks && <small className="field-error">{errors.totalWeeks}</small>}
                </div>
            </div>
            <div className="form-actions">
                <button
                    type="button"
                    onClick={(event) => {
                        event.preventDefault();
                        if (!loading && typeof onCancel === "function") {
                            onCancel();
                        }
                    }}
                    disabled={loading}
                >
                    Cancel
                </button>                <button type="submit" disabled={loading} aria-busy={loading}>
                {loading ? "Saving..." : isEdit ? "Update Version" : "Create Version"}
            </button>
            </div>
        </form>
    );
};

export default CurriculumVersionForm;