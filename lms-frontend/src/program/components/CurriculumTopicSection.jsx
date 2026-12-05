import React from "react";
import CurriculumTopicForm from "./CurriculumTopicForm";
import "../styles/curriculum.css";

const CurriculumTopicSection = ({
                                    week,
                                    topics = [],
                                    editable = false,
                                    onAdd,
                                    onEdit,
                                    onDelete,
                                    inlineTopicEditor,
                                    onSubmitInlineTopic,
                                    onCancelInlineTopic,
                                    topicSaving = false
                                }) => (
    <div className="curriculum-topic-section">
        <div className="section-header">
            <h4>Topics</h4>
            {editable && (
                <button type="button" onClick={() => onAdd(week)}>
                    + Add Topic
                </button>
            )}
        </div>

        {inlineTopicEditor?.weekId === week.curriculumWeekId && (
            <div className="inline-topic-editor" style={{ margin: "12px 0", padding: 16, border: "1px solid #d1d5db", borderRadius: 8, background: "#f9fafb" }}>
                <CurriculumTopicForm
                    key={`${week.curriculumWeekId}-${inlineTopicEditor.mode}-${inlineTopicEditor.initialData?.curriculumTopicId || "new"}`}
                    initialData={inlineTopicEditor.initialData}
                    curriculumWeekId={week.curriculumWeekId}
                    onSubmit={onSubmitInlineTopic}
                    onCancel={onCancelInlineTopic}
                    loading={topicSaving}
                />
            </div>
        )}

        {topics.length === 0 ? (
            <div className="empty-state">No topics added.</div>
        ) : (
            <div className="topics-list">
                {topics.map((topic, index) => (
                    <div className="topic-item-inline" key={topic.curriculumTopicId}>
                        <div className="topic-content-inline">
                            <span className="topic-index" style={{ color: "#000000" }}>{index + 1}.</span>
                            <div className="topic-main-content">
                                <strong className="whatsapp-green-title" style={{ color: "#008000" }}>{topic.topicName}</strong>
                                {topic.topicDescription && <p>{topic.topicDescription}</p>}
                            </div>
                        </div>
                        {editable && (
                            <div className="topic-actions">
                                <button type="button" onClick={() => onEdit(week, topic)}>Edit</button>
                                <button type="button" onClick={() => onDelete(topic)}>Delete</button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        )}
    </div>
);

export default CurriculumTopicSection;