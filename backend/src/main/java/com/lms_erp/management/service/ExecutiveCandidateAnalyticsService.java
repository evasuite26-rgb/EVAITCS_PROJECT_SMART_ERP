package com.lms_erp.management.service;

import com.lms_erp.management.dto.analytics.ExecutiveCandidateAnalyticsResponse;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse;

// Added by Shweta - 2026-11-21
public interface ExecutiveCandidateAnalyticsService {

    // Changed by Srishti - 2026-12-08 - date range filter
    ExecutiveCandidateAnalyticsResponse getCurrent15WorkingDayAnalytics(String range);

    ExecutiveCandidateLearningResponse
    getLearningDashboard(String range);

    default ExecutiveCandidateAnalyticsResponse getCurrent15WorkingDayAnalytics() {
        return getCurrent15WorkingDayAnalytics(null);
    }

    default ExecutiveCandidateLearningResponse getLearningDashboard() {
        return getLearningDashboard(null);
    }

    // Added by Shweta - 2026-11-25
    ExecutiveCandidateAnalyticsResponse.CandidatePage
    getCandidateList(String stage, int page, int size);
}