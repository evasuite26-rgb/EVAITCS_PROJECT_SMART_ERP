package com.lms_erp.attendance.dto;

import java.time.LocalDate;

public record AttendanceBatchDto(
        Long batchId,
        String batchCode,
        String batchName,
        String programName,
        LocalDate startDate,
        LocalDate endDate
) {
}
