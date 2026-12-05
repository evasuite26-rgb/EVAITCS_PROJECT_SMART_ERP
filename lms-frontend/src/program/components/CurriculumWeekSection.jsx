import React, { useState } from "react";
import CurriculumTopicSection from "./CurriculumTopicSection";
import "../styles/curriculum.css";

const CurriculumWeekSection = ({
                                   weeks = [], editable = false, totalWeeks = 0,
                                   onAddWeek, onEditWeek, onDeleteWeek,
                                   onAddTopic, onEditTopic, onDeleteTopic,
                                   inlineTopicEditor, onSubmitInlineTopic, onCancelInlineTopic, topicSaving
                               }) => {
    const sortedWeeks = weeks.slice().sort(
        (a, b) => Number(a.weekNumber) - Number(b.weekNumber)
    );
    const canAddWeek = editable && sortedWeeks.length < Number(totalWeeks || 0);
    const [expandedWeeks, setExpandedWeeks] = useState(() => new Set());

    const toggleWeek = (weekId) => {
        setExpandedWeeks((previous) => {
            const next = new Set(previous);
            if (next.has(weekId)) next.delete(weekId);
            else next.add(weekId);
            return next;
        });
    };

    return (
        <section className="curriculum-week-section">
            <div className="section-header">
                <h3>Curriculum Content</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span className="curriculum-weeks-count">{sortedWeeks.length} / {totalWeeks || sortedWeeks.length} weeks</span>
                    {canAddWeek && <button type="button" className="primary-button" onClick={onAddWeek}>+ Add Week</button>}
                </div>
            </div>

            {sortedWeeks.length === 0 ? (
                <div className="empty-state">
                    <p>This draft has no weeks yet.</p>
                    {editable && canAddWeek
                        ? <button type="button" className="primary-button" onClick={onAddWeek}>+ Add First Week</button>
                        : <p>Weeks can be added while this curriculum version is in Draft status.</p>}
                </div>
            ) : (
                <div className="weeks-list">
                    {sortedWeeks.map((week) => {
                        const weekId = week.curriculumWeekId;
                        const isExpanded = expandedWeeks.has(weekId);
                        return (
                            <article className={`week-card${isExpanded ? " week-card-expanded" : ""}`} key={weekId}>
                                <div className="week-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                                    <button
                                        type="button"
                                        className="week-accordion-trigger"
                                        aria-expanded={isExpanded}
                                        aria-controls={`week-content-${weekId}`}
                                        onClick={() => toggleWeek(weekId)}
                                        style={{ display: "flex", flex: 1, alignItems: "flex-start", gap: 12, textAlign: "left", background: "transparent", border: 0, padding: 0, cursor: "pointer", color: "#111827", minWidth: 0 }}
                                    >
                                        <span aria-hidden="true" style={{ color: "#64748b", fontSize: 18, lineHeight: "22px", minWidth: 18 }}>
                                            {isExpanded ? "▾" : "▸"}
                                        </span>
                                        <span style={{ display: "block", minWidth: 0 }}>
                                            <span className="week-number-label">Week {week.weekNumber} of {totalWeeks || sortedWeeks.length}</span>
                                            <span style={{ display: "block", fontSize: "1rem", fontWeight: 700, lineHeight: 1.45, color: "#111827" }}>
                                                {week.weekTitle || `Week ${week.weekNumber}`}
                                            </span>
                                            {!isExpanded && (
                                                <span style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                                                    <span className="week-topic-count">
                                                        {week.topics?.length || 0} topic{week.topics?.length === 1 ? "" : "s"}
                                                    </span>
                                                    <span className="week-expand-hint">
                                                        Click to {isExpanded ? "collapse" : "expand"}
                                                    </span>
                                                </span>
                                            )}
                                        </span>
                                    </button>
                                    {editable && <div className="topic-actions" style={{ flexShrink: 0 }}>
                                        <button type="button" onClick={() => onEditWeek(week)}>Edit Week</button>
                                        <button type="button" onClick={() => onDeleteWeek(week)}>Delete Week</button>
                                    </div>}
                                </div>

                                {isExpanded && (
                                    <div id={`week-content-${weekId}`} className="week-accordion-content" style={{ marginTop: 16 }}>
                                        {week.weekFocus && <p>{week.weekFocus}</p>}
                                        <CurriculumTopicSection
                                            week={week}
                                            topics={week.topics || []}
                                            editable={editable}
                                            onAdd={onAddTopic}
                                            onEdit={onEditTopic}
                                            onDelete={onDeleteTopic}
                                            inlineTopicEditor={inlineTopicEditor}
                                            onSubmitInlineTopic={onSubmitInlineTopic}
                                            onCancelInlineTopic={onCancelInlineTopic}
                                            topicSaving={topicSaving}
                                        />
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
};

export default CurriculumWeekSection;
