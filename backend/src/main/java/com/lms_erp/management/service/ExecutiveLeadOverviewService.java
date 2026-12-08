package com.lms_erp.management.service;

import com.lms_erp.management.dto.ExecutiveLeadOverviewResponse;

// Added by Shweta - 2026-11-24
public interface ExecutiveLeadOverviewService {

    // Changed by Srishti - 2026-12-08 - date range filter
    ExecutiveLeadOverviewResponse getLeadOverview(String range);

    default ExecutiveLeadOverviewResponse getLeadOverview() {
        return getLeadOverview(null);
    }
}