package com.lms_erp.management.controller;

import com.lms_erp.management.dto.analytics.ExecutiveCandidateAnalyticsResponse;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse;
import com.lms_erp.management.service.ExecutiveCandidateAnalyticsService;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

// Added by Shweta - 2026-11-24
@RestController
@RequestMapping("/api/management/analytics")
@RequiredArgsConstructor
public class ExecutiveAnalyticsController {

    private final ExecutiveCandidateAnalyticsService candidateAnalyticsService;

    // Changed by Srishti - 2026-12-08 - optional ?range= date range filter
    @GetMapping("/candidates/current-15-working-days")
    public ResponseEntity<ExecutiveCandidateAnalyticsResponse>
    getCurrent15WorkingDayCandidateAnalytics(
            @RequestParam(required = false) String range
    ) {

        return ResponseEntity.ok(
                candidateAnalyticsService
                        .getCurrent15WorkingDayAnalytics(range)
        );
    }

    // Changed by Srishti - 2026-12-08 - optional ?range= date range filter
    @GetMapping("/candidates/learning-dashboard")
    public ResponseEntity<ExecutiveCandidateLearningResponse>
    getCandidateLearningDashboard(
            @RequestParam(required = false) String range
    ) {

        return ResponseEntity.ok(
                candidateAnalyticsService.getLearningDashboard(range)
        );
    }

    // Added by Shweta - 2026-11-25
    // Latest candidates first, 10 per page by default ("Load more").
    @GetMapping("/candidates/list")
    public ResponseEntity<ExecutiveCandidateAnalyticsResponse.CandidatePage>
    getCandidateList(
            @RequestParam(required = false) String stage,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {

        return ResponseEntity.ok(
                candidateAnalyticsService
                        .getCandidateList(stage, page, size)
        );
    }
}