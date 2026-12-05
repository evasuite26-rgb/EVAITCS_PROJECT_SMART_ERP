package com.lms_erp.trainer.dto;

import java.time.LocalDate;
import java.util.Map;

public record DayZeroAssessmentResponse(
        Long trainerDayZeroAssessmentId,
        Long studentBatchId,
        Long studentPersonId,
        String studentName,
        Long trainerPersonId,
        String trainerName,
        Map<String, String> ratings,
        String trainerFeedback,
        LocalDate assessmentDate
) {
}