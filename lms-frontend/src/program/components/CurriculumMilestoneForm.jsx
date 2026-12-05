import React, { useEffect, useMemo, useState } from "react";
import { validateCurriculumMilestone } from "../utils/curriculumValidation";

const CurriculumMilestoneForm = ({
                                     initialData = null,
                                     curriculumVersionId,
                                     totalWeeks = 0,
                                     milestones = [],
                                     onSubmit,
                                     onCancel,
                                     loading = false
                                 }) => {
    const ordered = useMemo(() => [...milestones]
            .filter(item => item.milestoneId !== initialData?.milestoneId)
            .sort((a, b) => Number(a.endWeekNumber) - Number(b.endWeekNumber)),
        [milestones, initialData?.milestoneId]);

    const previousMilestone = useMemo(() => {
        const end = Number(initialData?.endWeekNumber || Number.MAX_SAFE_INTEGER);
        return ordered.filter(item => Number(item.endWeekNumber) < end)
            .sort((a, b) => Number(b.endWeekNumber) - Number(a.endWeekNumber))[0] || null;
    }, [ordered, initialData?.endWeekNumber]);

    const startWeek = previousMilestone ? Number(previousMilestone.endWeekNumber) + 1 : 1;
    const nextOrder = Math.max(0, ...milestones
        .filter(item => item.milestoneId !== initialData?.milestoneId)
        .map(item => Number(item.displayOrder) || 0)) + 1;

    const [form, setForm] = useState({
        curriculumVersionId: curriculumVersionId || "",
        milestoneName: "",
        endWeekNumber: "",
        assessmentWindowDays: 5,
        displayOrder: nextOrder
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        const editStart = initialData
            ? (ordered.filter(item => Number(item.endWeekNumber) < Number(initialData.endWeekNumber))
                .reduce((max, item) => Math.max(max, Number(item.endWeekNumber)), 0) + 1)
            : startWeek;
        const order = initialData?.displayOrder ?? nextOrder;
        const suggestedEnd = initialData?.endWeekNumber ?? Math.min(Number(totalWeeks) || 1, editStart + 2);
        setForm({
            curriculumVersionId: initialData?.curriculumVersionId || curriculumVersionId || "",
            milestoneName: initialData?.milestoneName || `Phase ${order} Assessment`,
            endWeekNumber: suggestedEnd,
            assessmentWindowDays: initialData?.assessmentWindowDays ?? 5,
            displayOrder: order
        });
        setErrors({});
    }, [initialData, curriculumVersionId, totalWeeks, nextOrder, startWeek, ordered]);

    const handleChange = event => {
        const { name, value } = event.target;
        setForm(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = event => {
        event.preventDefault();
        const payload = {
            ...form,
            curriculumVersionId: Number(form.curriculumVersionId),
            endWeekNumber: Number(form.endWeekNumber),
            assessmentWindowDays: Number(form.assessmentWindowDays),
            displayOrder: Number(form.displayOrder)
        };
        const validation = validateCurriculumMilestone(payload, totalWeeks);
        const conflict = milestones.find(item =>
            item.milestoneId !== initialData?.milestoneId &&
            (Number(item.endWeekNumber) === payload.endWeekNumber || Number(item.displayOrder) === payload.displayOrder)
        );
        if (conflict) validation.endWeekNumber = "Another milestone already ends at this week. Choose a different end week.";
        if (payload.endWeekNumber < startWeek) validation.endWeekNumber = `End week must be ${startWeek} or later.`;
        if (Object.keys(validation).length) {
            setErrors(validation);
            return;
        }
        onSubmit(payload);
    };

    const endWeekOptions = Array.from({ length: Math.max(0, Number(totalWeeks) - startWeek + 1) }, (_, index) => startWeek + index);

    return (
        <form className="curriculum-form milestone-modal-clean" onSubmit={handleSubmit}>
            <div className="form-header">
                <h2>{initialData?.milestoneId ? "Edit Assessment Milestone" : "Add Assessment Milestone"}</h2>
                <p>Configure assessment phase and week range.</p>
            </div>

            <div className="form-grid compact-milestone-grid">
                <div className="form-group full-width">
                    <label>Milestone Name</label>
                    <input
                        type="text"
                        name="milestoneName"
                        value={form.milestoneName}
                        onChange={handleChange}
                        maxLength="150"
                        placeholder="Enter milestone name..."
                        required
                    />
                    {errors.milestoneName && <small className="field-error">{errors.milestoneName}</small>}
                </div>

                <div className="form-group">
                    <label>Start Week</label>
                    <input
                        type="text"
                        value={`Week ${startWeek}`}
                        disabled
                        className="disabled-input"
                    />
                </div>

                <div className="form-group">
                    <label>End Week</label>
                    <select name="endWeekNumber" value={form.endWeekNumber} onChange={handleChange} required>
                        <option value="">Select end week</option>
                        {endWeekOptions.map(week => <option key={week} value={week}>Week {week}</option>)}
                    </select>
                    {errors.endWeekNumber && <small className="field-error">{errors.endWeekNumber}</small>}
                </div>

                <div className="form-group">
                    <label>Assessment Window (Days)</label>
                    <input
                        type="number"
                        name="assessmentWindowDays"
                        value={form.assessmentWindowDays}
                        onChange={handleChange}
                        min="1"
                        required
                    />
                    {errors.assessmentWindowDays && <small className="field-error">{errors.assessmentWindowDays}</small>}
                </div>

                <div className="form-group">
                    <label>Display Order</label>
                    <input
                        type="number"
                        name="displayOrder"
                        value={form.displayOrder}
                        onChange={handleChange}
                        min="1"
                        required
                    />
                    {errors.displayOrder && <small className="field-error">{errors.displayOrder}</small>}
                </div>
            </div>

            <div className="form-actions">
                <button type="button" onClick={onCancel}>Cancel</button>
                <button type="submit" disabled={loading}>
                    {loading ? "Saving..." : initialData?.milestoneId ? "Save Changes" : "Add Milestone"}
                </button>
            </div>
        </form>
    );
};

export default CurriculumMilestoneForm;