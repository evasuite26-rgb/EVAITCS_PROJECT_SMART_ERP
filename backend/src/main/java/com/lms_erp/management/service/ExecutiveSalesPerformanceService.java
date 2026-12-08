package com.lms_erp.management.service;

import com.lms_erp.management.dto.analytics.ExecutiveSalesPerformanceResponse;

// Added by Shweta - 2026-11-20
public interface ExecutiveSalesPerformanceService {

    // Changed by Srishti - 2026-12-08 - date range filter
    ExecutiveSalesPerformanceResponse
    getCurrent15WorkingDaySalesPerformance(String range);

    default ExecutiveSalesPerformanceResponse
    getCurrent15WorkingDaySalesPerformance() {
        return getCurrent15WorkingDaySalesPerformance(null);
    }
}