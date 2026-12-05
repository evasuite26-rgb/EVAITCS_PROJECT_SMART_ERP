import React, { useEffect, useState } from "react";
import { validateCurriculumWeek } from "../utils/curriculumValidation";

const CurriculumWeekForm = ({
                                initialData = null,
                                curriculumVersionId,
                                totalWeeks,
                                existingWeeks = [],
                                onSubmit,
                                onCancel,
                                loading = false
                            }) => {
    const getNextWeekNumber = () => {
        const used = new Set(
            (existingWeeks || [])
                .filter(week => week.curriculumWeekId !== initialData?.curriculumWeekId)
                .map(week => Number(week.weekNumber))
                .filter(Number.isFinite)
        );

        let candidate = 1;
        while (used.has(candidate)) candidate += 1;
        return candidate;
    };

    const [form, setForm] = useState({
        curriculumVersionId: curriculumVersionId || "",
        weekNumber: 1,
        weekTitle: "",
        teachingDays: 5
    });

    const [errors, setErrors] = useState({});

    useEffect(() => {
        const weekNumber = initialData?.weekNumber ?? getNextWeekNumber();

        setForm({
            curriculumVersionId:
                initialData?.curriculumVersionId || curriculumVersionId || "",
            weekNumber,
            weekTitle: initialData?.weekTitle || "",
            teachingDays: initialData?.teachingDays ?? 5
        });

        setErrors({});
    }, [initialData, curriculumVersionId, existingWeeks]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));

        setErrors(prev => ({
            ...prev,
            [name]: undefined
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const weekNumber = Number(form.weekNumber);

        const payload = {
            ...form,
            curriculumVersionId: Number(form.curriculumVersionId),
            weekNumber,
            weekTitle: form.weekTitle.trim(),
            teachingDays: Number(form.teachingDays),
            displayOrder: weekNumber
        };

        const validation = validateCurriculumWeek(payload, totalWeeks);

        if (Object.keys(validation).length) {
            setErrors(validation);
            return;
        }

        onSubmit(payload);
    };

    return (
        <form className="curriculum-form week-modal-compact" onSubmit={handleSubmit}>
            <div className="form-header">
                <h2>{initialData ? "Update Week" : "Add Week"}</h2>
            </div>

            <div className="form-grid compact-week-grid">
                {/* Row 1: Week Number & Teaching Days (Side-by-side) */}
                <div className="form-group">
                    <label>Week Number</label>
                    <input
                        type="number"
                        name="weekNumber"
                        value={form.weekNumber}
                        readOnly
                        required
                        className="read-only-input"
                    />
                    <small className="help-text">Auto-assigned</small>
                    {errors.weekNumber && (
                        <small className="field-error">{errors.weekNumber}</small>
                    )}
                </div>

                <div className="form-group">
                    <label>Teaching Days</label>
                    <input
                        type="number"
                        name="teachingDays"
                        value={form.teachingDays}
                        onChange={handleChange}
                        min={1}
                        max={7}
                        required
                    />
                    {errors.teachingDays && (
                        <small className="field-error">{errors.teachingDays}</small>
                    )}
                </div>

                {/* Row 2: Week Title (Full Width) */}
                <div className="form-group full-width">
                    <label>Week Title</label>
                    <small style={{ display: "block", color: "#6b7280", margin: "0 0 8px", lineHeight: 1.45 }}>
                        Write a clear heading for the topics covered this week.
                    </small>
                    <input
                        type="text"
                        name="weekTitle"
                        value={form.weekTitle}
                        onChange={handleChange}
                        maxLength={255}
                        placeholder={`e.g., Week ${form.weekNumber}: Java Fundamentals`}
                        style={{
                            backgroundColor: "#ffffff",
                            color: "#1f2937"
                        }}
                        required
                    />
                    {errors.weekTitle && (
                        <small className="field-error">{errors.weekTitle}</small>
                    )}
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
                </button>
                <button type="submit" disabled={loading}>
                    {loading
                        ? "Saving..."
                        : initialData
                            ? "Update Week"
                            : "Add Week"}
                </button>
            </div>
        </form>
    );
};

export default CurriculumWeekForm;