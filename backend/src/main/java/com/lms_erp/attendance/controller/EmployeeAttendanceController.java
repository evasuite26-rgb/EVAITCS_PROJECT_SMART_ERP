
package com.lms_erp.attendance.controller;

import com.lms_erp.attendance.dto.EmployeeAttendanceResponse;
import com.lms_erp.attendance.dto.MarkEmployeeAttendanceRequest;
import com.lms_erp.attendance.service.EmployeeAttendanceService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

// Added by Shweta - 2026-11-13
@RestController
@RequestMapping("/api/employee-attendance")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class EmployeeAttendanceController {

    private final EmployeeAttendanceService attendanceService;

    @GetMapping("/me")
    public EmployeeAttendanceResponse getMyAttendance() {
        return attendanceService.getMyAttendance();
    }

    @PostMapping("/mark")
    public EmployeeAttendanceResponse markPresent(
            @Valid @RequestBody MarkEmployeeAttendanceRequest request,
            HttpServletRequest httpRequest
    ) {
        // Trust forwarded IP headers only if a trusted proxy is configured.
        String ipAddress = httpRequest.getRemoteAddr();

        return attendanceService.markPresent(request, ipAddress);
    }
}
