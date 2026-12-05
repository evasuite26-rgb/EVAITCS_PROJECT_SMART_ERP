package com.lms_erp.student.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Added by Shweta - 2026-11-30
public record CancelMeetingRequest(

        @NotBlank(message = "Cancellation reason is required")
        @Size(max = 500, message = "Cancellation reason cannot exceed 500 characters")
        String reason

) {
}