package com.lms_erp.sales.dto;

import com.lms_erp.sales.enums.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;

// Added by Shweta - 2026-10-31
public record SalesSchedulerInterviewRequest(

        @NotNull Long studentPersonId,

        @NotNull Long clientId,

        Long contactId,

        Long clientJobId,

        @NotNull SalesInterviewRoundType roundType,

        @NotNull SalesInterviewMode interviewMode,

        // Added by Shweta - 2026-10-31
        @NotBlank
        @Size(max = 64)
        String timeZone,

        LocalDateTime scheduledStart,

        @Min(15)
        @Max(480)
        Integer durationMinutes,

        @Size(max = 5000)
        String notes,

        @Size(max = 1000)
        String meetingLink,

        Long slotHoldId
) {}