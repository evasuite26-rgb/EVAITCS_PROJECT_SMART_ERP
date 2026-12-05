import React from "react";
import CurriculumWeekSection from "./CurriculumWeekSection";
import CurriculumMilestoneSection from "./CurriculumMilestoneSection";
import "../styles/curriculum.css";
const CurriculumVersionDetails = ({
                                      curriculum,
                                      editable = false,
                                      onAddWeek,
                                      onEditWeek,
                                      onDeleteWeek,
                                      onAddMilestone,
                                      onEditMilestone,
                                      onDeleteMilestone,
                                      onAddTopic,
                                      onEditTopic,
                                      onDeleteTopic,
                                      inlineTopicEditor,
                                      onSubmitInlineTopic,
                                      onCancelInlineTopic,
                                      topicSaving
                                  }) => {
    if (!curriculum) {
        return <div>No curriculum selected.</div>;
    }

    return (
        <div className="curriculum-version-details">
            <CurriculumWeekSection
                weeks={curriculum.weeks || []}
                totalWeeks={curriculum.totalWeeks}
                editable={editable}
                onAddWeek={onAddWeek}
                onEditWeek={onEditWeek}
                onDeleteWeek={onDeleteWeek}
                onAddTopic={onAddTopic}
                onEditTopic={onEditTopic}
                onDeleteTopic={onDeleteTopic}
                inlineTopicEditor={inlineTopicEditor}
                onSubmitInlineTopic={onSubmitInlineTopic}
                onCancelInlineTopic={onCancelInlineTopic}
                topicSaving={topicSaving}
            />

            <CurriculumMilestoneSection
                milestones={curriculum.milestones || []}
                totalWeeks={curriculum.totalWeeks}
                editable={editable}
                onAdd={onAddMilestone}
                onEdit={onEditMilestone}
                onDelete={onDeleteMilestone}
            />
        </div>
    );
};

export default CurriculumVersionDetails;