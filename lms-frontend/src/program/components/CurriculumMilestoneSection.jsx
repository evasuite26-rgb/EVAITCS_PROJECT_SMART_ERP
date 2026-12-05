import React from "react";
import "../styles/curriculum.css";
const CurriculumMilestoneSection = ({ milestones = [], totalWeeks = 0, editable = false, onAdd, onEdit, onDelete }) => {
    const ordered = [...milestones].sort((a, b) => Number(a.endWeekNumber) - Number(b.endWeekNumber));
    let previousEndWeek = 0;

    return (
        <section className="curriculum-milestone-section">
            <div className="section-header">
                <div>
                    <h3>Assessment Milestones</h3>
                    <p className="milestone-section-subtitle">Assessment phases across the curriculum</p>
                </div>
                {editable && <button type="button" onClick={onAdd}>+ Add Milestone</button>}
            </div>
            {ordered.length === 0 ? (
                <div className="empty-state milestone-empty-state">
                    <strong>No milestones configured yet</strong>
                    <span>Add milestones to define assessment phases, such as Weeks 1–3 and Weeks 4–5.</span>
                    {editable && <button type="button" onClick={onAdd}>Add First Milestone</button>}
                </div>
            ) : (
                <div className="milestones-list milestone-dashboard-style">
                    {ordered.map((milestone, index) => {
                        const startWeek = previousEndWeek + 1;
                        previousEndWeek = Number(milestone.endWeekNumber);
                        const endWeek = Number(milestone.endWeekNumber);
                        const order = Number(milestone.displayOrder) || index + 1;
                        return (
                            <article className="milestone-card milestone-admin-card" key={milestone.milestoneId}>
                                <div className="milestone-card-main">
                                    <div className="milestone-card-heading">
                                        <span className="milestone-card-index">Milestone {order}</span>
                                        <span className="milestone-range">Weeks {startWeek}–{endWeek}</span>
                                    </div>
                                    <h4>{milestone.milestoneName}</h4>
                                    <p>Assessment window: {milestone.assessmentWindowDays} days</p>
                                    {endWeek === Number(totalWeeks) && <span className="milestone-final-label">Final milestone</span>}
                                </div>
                                {editable && <div className="milestone-actions">
                                    <button type="button" onClick={() => onEdit(milestone)}>Edit</button>
                                    <button type="button" onClick={() => onDelete(milestone)}>Delete</button>
                                </div>}
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
};

export default CurriculumMilestoneSection;
