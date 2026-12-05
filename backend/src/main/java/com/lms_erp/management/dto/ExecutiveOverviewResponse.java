package com.lms_erp.management.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

// Added by Shweta - 2026-11-24
public record ExecutiveOverviewResponse(
        LocalDate fromDate,
        LocalDate toDate,
        int workingDays,

        long totalActiveEmployees,

        long totalCandidates,
        Map<String, Long> candidatesByStage,
        Map<String, List<String>> candidateNamesByStage,

        long totalAssessments,
        long completedAssessments,
        BigDecimal assessmentCompletionPercentage,

        long totalAttendanceRecords,
        long presentAttendanceRecords,
        BigDecimal attendanceCompliancePercentage
) {
}