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
// Changed by Srishti - 2026-12-08 - range parameter
import org.springframework.web.bind.annotation.RequestParam;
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

    // Changed by Srishti - 2026-12-08 - optional ?range= date range filter
    @GetMapping
    public ResponseEntity<ExecutiveOverviewResponse> getDashboard(
            @RequestParam(required = false) String range
    ) {

        return ResponseEntity.ok(
                dashboardService.getDashboard(range)
        );
    }

    // Changed by Srishti - 2026-12-08 - optional ?range= date range filter
    @GetMapping("/activity-trend")
    public ResponseEntity<ExecutiveActivityTrendResponse>
    getActivityTrend(@RequestParam(required = false) String range) {

        return ResponseEntity.ok(
                dashboardService.getPerformanceTrend(range)
        );
    }

    // Changed by Srishti - 2026-12-08 - optional ?range= date range filter
    @GetMapping("/sales-performance")
    public ResponseEntity<ExecutiveSalesPerformanceResponse>
    getSalesPerformance(@RequestParam(required = false) String range) {

        return ResponseEntity.ok(
                salesPerformanceService
                        .getCurrent15WorkingDaySalesPerformance(range)
        );
    }

    // Added by Shweta - 2026-11-24
    // Changed by Srishti - 2026-12-08 - optional ?range= date range filter
    @GetMapping("/employees")
    public ResponseEntity<ExecutiveEmployeeOverviewResponse>
    getEmployeeOverview(@RequestParam(required = false) String range) {

        return ResponseEntity.ok(
                employeeOverviewService.getEmployeeOverview(range)
        );
    }

    // Added by Shweta - 2026-11-24
    // Changed by Srishti - 2026-12-08 - optional ?range= date range filter
    @GetMapping("/leads")
    public ResponseEntity<ExecutiveLeadOverviewResponse>
    getLeadOverview(@RequestParam(required = false) String range) {

        return ResponseEntity.ok(
                leadOverviewService.getLeadOverview(range)
        );
    }
}