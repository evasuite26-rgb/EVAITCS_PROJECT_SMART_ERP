package com.lms_erp.dashboard.controller;

import com.lms_erp.dashboard.dto.CounsellorDashboardResponse;
import com.lms_erp.dashboard.dto.LeadAnalyticsResponse;
import com.lms_erp.dashboard.dto.MyEmployeeDashboardResponse;
import com.lms_erp.dashboard.service.DashboardService;
import com.lms_erp.security.CurrentUserService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    private final CurrentUserService currentUserService;

    @GetMapping("/admin")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    public ResponseEntity<Map<String, Object>> adminDashboard() {

        return ResponseEntity.ok(
                dashboardService.adminDashboard()
        );
    }
    @GetMapping("/counsellor")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<CounsellorDashboardResponse>
    counsellorDashboard() {

        Long employeePersonId =
                currentUserService
                        .getCurrentEmployee()
                        .getPersonId();

        return ResponseEntity.ok(
                dashboardService.counsellorDashboard(
                        employeePersonId
                )
        );
    }

    @GetMapping("/employee/{employeeId}")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<MyEmployeeDashboardResponse>
    employeeDashboard(
            @PathVariable Long employeeId
    ) {

        return ResponseEntity.ok(
                dashboardService.employeeDashboard(
                        employeeId
                )
        );
    }

    @GetMapping("/lead-analytics")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<LeadAnalyticsResponse>
    getLeadAnalytics(

            @RequestParam(
                    required = false
            )
            Long employeePersonId,

            @RequestParam(
                    required = false
            )
            String fromDate,

            @RequestParam(
                    required = false
            )
            String toDate
    ) {

        LocalDateTime start = null;

        LocalDateTime end = null;

        if (
                fromDate != null
                        && !fromDate.isBlank()
        ) {

            start =
                    LocalDate
                            .parse(fromDate)
                            .atStartOfDay();
        }

        if (
                toDate != null
                        && !toDate.isBlank()
        ) {

            end =
                    LocalDate
                            .parse(toDate)
                            .plusDays(1)
                            .atStartOfDay();
        }

        return ResponseEntity.ok(
                dashboardService.getLeadAnalytics(
                        employeePersonId,
                        start,
                        end
                )
        );
    }
}