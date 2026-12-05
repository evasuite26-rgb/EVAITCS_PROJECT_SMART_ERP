package com.lms_erp.management.dto;

import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse.PerformanceDistribution;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// Added by Shweta - 2026-11-24
public record ExecutiveEmployeeOverviewResponse(
        LocalDate fromDate,
        LocalDate toDate,
        int workingDays,

        long totalEmployees,
        long scoredEmployees,

        BigDecimal averagePerformancePercentage,
        BigDecimal attendanceCompliancePercentage,

        // Reuses the candidate distribution record
        // (excellent / good / average / poor / unscored)
        PerformanceDistribution performanceDistribution,

        List<EmployeeRow> employees
) {

    public record EmployeeRow(
            Long personId,
            String employeeCode,
            String employeeName,
            String departmentName,
            String designationName,

            BigDecimal performancePercentage,
            String performanceCategory,

            // what the performance % is based on
            String performanceBasis,

            // short proof, e.g. "12 of 15 topics completed"
            String performanceDetail,

            long presentDays,
            long eligibleDays,
            BigDecimal attendancePercentage
    ) {}
}