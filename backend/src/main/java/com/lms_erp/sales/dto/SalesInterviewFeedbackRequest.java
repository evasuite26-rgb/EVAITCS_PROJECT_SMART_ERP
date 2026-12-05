
package com.lms_erp.sales.dto;

import jakarta.validation.constraints.Size;

public record SalesInterviewFeedbackRequest(
        @Size(max = 30, message = "Outcome cannot exceed 30 characters")
        String outcome,

        @Size(max = 10000, message = "Feedback cannot exceed 10000 characters")
        String feedback
) {}
