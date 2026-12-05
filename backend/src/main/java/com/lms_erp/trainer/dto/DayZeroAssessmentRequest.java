package com.lms_erp.trainer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public record DayZeroAssessmentRequest(
        @NotNull(message = "Student batch ID is required")
        Long studentBatchId,

        @NotEmpty(message = "At least one assessment rating is required")
        Map<@NotBlank String, @NotBlank String> ratings,

        @NotBlank(message = "Trainer feedback is required")
        String trainerFeedback
) {
}