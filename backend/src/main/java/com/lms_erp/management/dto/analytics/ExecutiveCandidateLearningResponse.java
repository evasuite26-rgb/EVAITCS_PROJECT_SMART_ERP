
package com.lms_erp.management.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// Added by Shweta - 2026-11-21
public record ExecutiveCandidateLearningResponse(
        LocalDate fromDate,
        LocalDate toDate,

        long totalBatches,
        long totalAssessments,
        long completedAssessments,
        long candidatesAssessed,

        BigDecimal averageAssessmentScoreOutOf10,

        PerformanceDistribution performanceDistribution,

        List<BatchPerformance> batches,
        List<CandidatePerformance> candidates
) {

    public record PerformanceDistribution(
            long excellent,
            long good,
            long average,
            long poor,
            long unscored
    ) {}

    public record BatchPerformance(
            Long batchId,
            String batchName,
            long assessmentsCompleted,
            long candidatesAssessed,
            BigDecimal averageScoreOutOf10,
            PerformanceDistribution distribution
    ) {}

    public record CandidatePerformance(
            Long personId,
            String candidateName,
            Long batchId,
            String batchName,
            long assessmentsCompleted,
            BigDecimal averageScoreOutOf10,
            String performanceCategory
    ) {}
}
