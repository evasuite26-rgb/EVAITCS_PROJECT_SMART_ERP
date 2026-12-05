package com.lms_erp.management.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

// Added by Shweta - 2026-11-24
public record ExecutiveLeadOverviewResponse(
        LocalDate fromDate,
        LocalDate toDate,
        int workingDays,

        long totalLeads,
        long newLeadsInPeriod,
        long convertedLeads,

        long followupsScheduled,
        long followupsCompleted,
        BigDecimal followupCompletionPercentage,

        // status name -> number of (non archived) leads
        Map<String, Long> leadsByStatus,

        List<CounsellorRow> counsellors
) {

    public record CounsellorRow(
            Long personId,
            String employeeName,

            // currently assigned, non archived leads
            long activeLeads,

            // within the reporting period
            long assignedInPeriod,
            long convertedInPeriod,
            BigDecimal conversionPercentage,

            long followupsScheduled,
            long followupsCompleted,
            BigDecimal followupCompletionPercentage
    ) {}
}