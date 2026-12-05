package com.lms_erp.attendance.dto;

import com.lms_erp.attendance.enums.EmployeeAttendanceStatus;
import jakarta.validation.constraints.NotNull;

// Added by Shweta - 2026-11-13
public record MarkEmployeeAttendanceRequest(

        @NotNull(message = "Attendance status is required.")
        EmployeeAttendanceStatus attendanceStatus

) {
}