package com.lms_erp.student.dto;

import java.time.LocalDateTime;

// Added by Srishti Nigam | 03-Dec-2026 - Remark submission and approval state.
public record ScreeningRemarkResponse(
        Long meetingId, Long studentPersonId, Long authorPersonId,
        String authorRole, String remark, boolean submitted,
        boolean canSubmit, String approvalStatus, Long reviewedByPersonId,
        String reviewerRole, String reviewNote, LocalDateTime submittedAt,
        LocalDateTime reviewedAt
) {}
