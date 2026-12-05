package com.lms_erp.student.dto;

import java.util.List;

public record StudentAssessmentRequest(
        Long batchId,
        Long studentPersonId,
        Integer assessmentWeek,
        String evaluatorType,
        List<AssessmentTopicResultRequest> topics
) {
}