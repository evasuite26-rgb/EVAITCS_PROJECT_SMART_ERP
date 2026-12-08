package com.lms_erp.management.service;

import com.lms_erp.management.dto.ExecutiveActivityTrendResponse;
import com.lms_erp.management.dto.ExecutiveOverviewResponse;

// Added by Shweta - 2026-11-24
public interface ExecutiveDashboardService {

    // Changed by Srishti - 2026-12-08 - date range filter, old no-arg methods kept as defaults
    ExecutiveOverviewResponse getDashboard(String range);

    ExecutiveActivityTrendResponse getPerformanceTrend(String range);

    default ExecutiveOverviewResponse getDashboard() {
        return getDashboard(null);
    }

    default ExecutiveActivityTrendResponse getPerformanceTrend() {
        return getPerformanceTrend(null);
    }
}