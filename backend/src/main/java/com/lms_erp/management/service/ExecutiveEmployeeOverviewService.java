package com.lms_erp.management.service;

import com.lms_erp.management.dto.ExecutiveEmployeeOverviewResponse;

// Added by Shweta - 2026-11-24
public interface ExecutiveEmployeeOverviewService {

    // Changed by Srishti - 2026-12-08 - date range filter
    ExecutiveEmployeeOverviewResponse getEmployeeOverview(String range);

    default ExecutiveEmployeeOverviewResponse getEmployeeOverview() {
        return getEmployeeOverview(null);
    }
}