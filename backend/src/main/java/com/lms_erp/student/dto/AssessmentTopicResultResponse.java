package com.lms_erp.student.dto;

public record AssessmentTopicResultResponse(
        Long studentAssessmentTopicResultId,
        Long curriculumTopicId,
        String topicName,
        Integer weekNumber,
        Integer displayOrder,
        String performanceLevel,
        String comment,
        Integer derivedScore
) {
}
