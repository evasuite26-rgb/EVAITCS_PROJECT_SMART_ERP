package com.lms_erp.management.controller;

import com.lms_erp.management.dto.ExecutiveActivityTrendResponse;
import com.lms_erp.management.dto.ExecutiveEmployeeOverviewResponse;
import com.lms_erp.management.dto.ExecutiveLeadOverviewResponse;
import com.lms_erp.management.dto.ExecutiveOverviewResponse;
import com.lms_erp.management.dto.analytics.ExecutiveSalesPerformanceResponse;
import com.lms_erp.management.service.ExecutiveDashboardService;
import com.lms_erp.management.service.ExecutiveEmployeeOverviewService;
import com.lms_erp.management.service.ExecutiveLeadOverviewService;
import com.lms_erp.management.service.ExecutiveSalesPerformanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Added by Shweta - 2026-11-24
@RestController
@RequestMapping("/api/management/dashboard")
@RequiredArgsConstructor
public class ExecutiveDashboardController {

    private final ExecutiveDashboardService dashboardService;
    private final ExecutiveSalesPerformanceService salesPerformanceService;
    private final ExecutiveEmployeeOverviewService employeeOverviewService;
    private final ExecutiveLeadOverviewService leadOverviewService;

    @GetMapping
    public ResponseEntity<ExecutiveOverviewResponse> getDashboard() {

        return ResponseEntity.ok(
                dashboardService.getDashboard()
        );
    }

    @GetMapping("/activity-trend")
    public ResponseEntity<ExecutiveActivityTrendResponse>
    getActivityTrend() {

        return ResponseEntity.ok(
                dashboardService.getPerformanceTrend()
        );
    }

    @GetMapping("/sales-performance")
    public ResponseEntity<ExecutiveSalesPerformanceResponse>
    getSalesPerformance() {

        return ResponseEntity.ok(
                salesPerformanceService
                        .getCurrent15WorkingDaySalesPerformance()
        );
    }

    // Added by Shweta - 2026-11-24
    @GetMapping("/employees")
    public ResponseEntity<ExecutiveEmployeeOverviewResponse>
    getEmployeeOverview() {

        return ResponseEntity.ok(
                employeeOverviewService.getEmployeeOverview()
        );
    }

    // Added by Shweta - 2026-11-24
    @GetMapping("/leads")
    public ResponseEntity<ExecutiveLeadOverviewResponse>
    getLeadOverview() {

        return ResponseEntity.ok(
                leadOverviewService.getLeadOverview()
        );
    }
}