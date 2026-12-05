package com.lms_erp.attendance.dto;

import com.lms_erp.attendance.enums.EmployeeAttendanceStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Added by Shweta - 2026-11-13
public record EmployeeAttendanceResponse(

        Long attendanceId,

        Long employeePersonId,

        LocalDate attendanceDate,

        EmployeeAttendanceStatus attendanceStatus,

        LocalDateTime markedAt,

        boolean projectCoordinator,

        boolean windowOpen,

        boolean canMark,

        LocalDateTime opensAtUtc,

        LocalDateTime closesAtUtc,

        LocalDateTime currentUtcTime,

        String message

) {
}