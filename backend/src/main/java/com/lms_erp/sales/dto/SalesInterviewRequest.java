package com.lms_erp.sales.dto;

import com.lms_erp.sales.enums.SalesInterviewMode;
import com.lms_erp.sales.enums.SalesInterviewRoundType;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;

public record SalesInterviewRequest(

        @NotNull(message = "Student is required.")
        Long studentPersonId,

        @NotBlank(message = "Client company name is required.")
        @Size(max = 255, message = "Client company name cannot exceed 255 characters.")
        String clientCompanyName,


        @NotNull(message = "Round type is required.")
        SalesInterviewRoundType roundType,

        @NotNull(message = "Interview mode is required.")
        SalesInterviewMode interviewMode,

        @NotNull(message = "Interview start time is required.")
        LocalDateTime scheduledStart
) {
}