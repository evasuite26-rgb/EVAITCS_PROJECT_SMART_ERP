package com.lms_erp.management.service;

import com.lms_erp.management.dto.ExecutiveActivityTrendResponse;
import com.lms_erp.management.dto.ExecutiveOverviewResponse;

// Added by Shweta - 2026-11-24
public interface ExecutiveDashboardService {

    ExecutiveOverviewResponse getDashboard();

    ExecutiveActivityTrendResponse getPerformanceTrend();
}