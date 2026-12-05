package com.lms_erp.management.dto;

import java.time.LocalDate;
import java.util.List;

// Added by Shweta - 2026-11-24
public record ExecutiveActivityTrendResponse(
        LocalDate fromDate,
        LocalDate toDate,
        int workingDays,
        List<ExecutiveActivityTrendPoint> days
) {
}