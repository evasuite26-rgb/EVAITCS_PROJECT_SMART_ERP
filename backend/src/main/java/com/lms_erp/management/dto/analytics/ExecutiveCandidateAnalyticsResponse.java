package com.lms_erp.management.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// Added by Shweta - 2026-11-20
public record ExecutiveCandidateAnalyticsResponse(
        LocalDate fromDate,
        LocalDate toDate,
        int workingDays,

        long totalCandidates,
        Map<String, Long> applicationStageDistribution,

        long totalEnrollments,
        Map<String, Long> enrollmentStageDistribution,
        long activeEnrollments,
        long completedEnrollments,
        long droppedEnrollments,

        long totalAssessments,
        long completedAssessments,
        long assessmentsCompletedInPeriod,
        BigDecimal assessmentCompletionPercentage,
        BigDecimal averageAssessmentScoreOutOf10,

        long attendanceRecords,
        long presentAttendanceRecords,
        long absentAttendanceRecords,
        BigDecimal attendanceCompliancePercentage,

        List<ExecutiveCandidateDailyActivityPoint> dailyActivity
) {

    // Added by Shweta - 2026-11-25
    // One candidate in the executive candidate register.
    public record CandidateRow(
            Long personId,
            String candidateName,
            String applicationStage,
            LocalDate appliedDate,
            LocalDate admissionDate,
            String counsellorName,
            String batchName,
            String enrollmentStage,
            LocalDateTime enrolledAt
    ) {}

    // Added by Shweta - 2026-11-25
    public record CandidatePage(
            List<CandidateRow> candidates,
            int page,
            int size,
            long totalCandidates,
            boolean hasMore
    ) {}
}