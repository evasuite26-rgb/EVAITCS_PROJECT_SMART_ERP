package com.lms_erp.student.dto;

public record AssessmentTopicResultRequest(
        Long curriculumTopicId,
        String performanceLevel,
        String comment
) {
}