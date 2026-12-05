package com.lms_erp.student.dto;

import com.lms_erp.student.enums.StudentAssessmentStatus;
import java.time.LocalDateTime;
import java.util.List;

public record StudentAssessmentResponse(
        Long studentAssessmentId,
        Long batchId,
        Long studentPersonId,
        Integer assessmentWeek,
        String evaluatorType,
        Long evaluatorPersonId,
        StudentAssessmentStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime completedAt,
        List<AssessmentTopicResultResponse> topics,
        List<Long> eligibleTopicIds,
        Double assessmentAverage,
        String assessmentPerformanceLevel
) {
}
