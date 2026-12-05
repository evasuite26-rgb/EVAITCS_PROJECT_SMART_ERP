package com.lms_erp.attendance.dto;

import java.time.LocalDate;

public record AttendanceStudentDto(
        Long studentBatchId,
        Long studentPersonId,
        String studentName,
        String attendanceStatus,
        String absenceNotice,
        LocalDate attendanceDate
) {
}
