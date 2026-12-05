package com.lms_erp.management.service;

import com.lms_erp.management.dto.analytics.ExecutiveCandidateAnalyticsResponse;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse;

// Added by Shweta - 2026-11-21
public interface ExecutiveCandidateAnalyticsService {

    ExecutiveCandidateAnalyticsResponse getCurrent15WorkingDayAnalytics();

    ExecutiveCandidateLearningResponse
    getLearningDashboard();

    // Added by Shweta - 2026-11-25
    ExecutiveCandidateAnalyticsResponse.CandidatePage
    getCandidateList(String stage, int page, int size);
}