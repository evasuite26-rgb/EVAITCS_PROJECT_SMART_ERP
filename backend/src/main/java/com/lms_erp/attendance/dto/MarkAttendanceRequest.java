package com.lms_erp.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record MarkAttendanceRequest(
        @NotNull Long studentBatchId,
        @NotBlank String attendanceStatus,
        String absenceNotice
) {
}
