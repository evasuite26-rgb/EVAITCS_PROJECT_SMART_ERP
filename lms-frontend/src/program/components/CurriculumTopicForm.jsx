import React, { useEffect, useState } from "react";
import { validateCurriculumTopic } from "../utils/curriculumValidation";
import "../styles/curriculum.css";
const CurriculumTopicForm = ({ initialData = null, curriculumWeekId, onSubmit, onCancel, loading = false }) => {
    const [form, setForm] = useState({
        curriculumWeekId: curriculumWeekId || "",
        topicName: "",
        topicDescription: "",
        displayOrder: 1
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        setForm({
            curriculumWeekId: initialData?.curriculumWeekId || curriculumWeekId || "",
            topicName: initialData?.topicName || "",
            topicDescription: initialData?.topicDescription || "",
            displayOrder: initialData?.displayOrder ?? 1
        });
        setErrors({});
    }, [initialData, curriculumWeekId]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            ...form,
            curriculumWeekId: Number(form.curriculumWeekId),
            displayOrder: Number(form.displayOrder || 1)
        };
        const validation = validateCurriculumTopic(payload);
        if (Object.keys(validation).length) {
            setErrors(validation);
            return;
        }
        onSubmit(payload);
    };

    return (
        <form className="curriculum-form" onSubmit={handleSubmit}>
            <div className="form-header">
                <h2>{initialData?.curriculumTopicId ? "Update Topic" : "Add Topic"}</h2>
            </div>
            <div className="form-grid">
                <div className="form-group full-width">
                    <label>Topic Name</label>
                    <input type="text" name="topicName" value={form.topicName} onChange={handleChange} maxLength="500" required />
                    {errors.topicName && <small className="field-error">{errors.topicName}</small>}
                </div>
                {/*<div className="form-group full-width">*/}
                {/*    <label>Topic Description</label>*/}
                {/*    <textarea name="topicDescription" value={form.topicDescription} onChange={handleChange} maxLength="5000" rows="4" />*/}
                {/*    {errors.topicDescription && <small className="field-error">{errors.topicDescription}</small>}*/}
                {/*</div>*/}

            </div>
            <div className="form-actions">
                <button type="button" onClick={onCancel}>Cancel</button>
                <button type="submit" disabled={loading}>{loading ? "Saving..." : initialData?.curriculumTopicId ? "Update Topic" : "Add Topic"}</button>
            </div>
        </form>
    );
};

export default CurriculumTopicForm;
