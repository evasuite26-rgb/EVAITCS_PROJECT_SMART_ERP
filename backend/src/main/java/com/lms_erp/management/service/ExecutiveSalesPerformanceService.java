package com.lms_erp.management.service;

import com.lms_erp.management.dto.analytics.ExecutiveSalesPerformanceResponse;

// Added by Shweta - 2026-11-20
public interface ExecutiveSalesPerformanceService {

    ExecutiveSalesPerformanceResponse
    getCurrent15WorkingDaySalesPerformance();
}