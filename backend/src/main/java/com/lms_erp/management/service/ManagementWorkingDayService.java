
package com.lms_erp.management.service;

import java.time.LocalDate;

// Added by Shweta - 2026-11-20
public interface ManagementWorkingDayService {

    long countWorkingDays(
            LocalDate startDate,
            LocalDate endDate
    );

    long countEmployeeEligibleWorkingDays(
            Long personId,
            LocalDate startDate,
            LocalDate endDate
    );

    // Returns the date on which the Nth working day falls.
    LocalDate calculateWorkingPeriodEndDate(
            LocalDate startDate,
            int workingDays
    );
    ManagementWorkingPeriod getLatestWorkingPeriod(int workingDays);

    // Changed by Srishti - 2026-12-08 - date range filter (Monthly / 3 / 6 months / Yearly)
    // Reporting period for the executive dashboard date-range filter.
    // range = MONTHLY | QUARTERLY | HALF_YEARLY | YEARLY, optional ":anchor" (e.g. MONTHLY:2026-11, YEARLY:2025)
    // The period always starts on day 1 of a month and ends yesterday.
    // A missing / unknown range keeps the old "latest 15 working days".
    ManagementWorkingPeriod resolvePeriod(String range);

    // Changed by Srishti - 2026-12-08 - working days inside the selected period
    // Working days (weekdays that are not holidays) inside a period.
    int countPeriodWorkingDays(ManagementWorkingPeriod period);
}
