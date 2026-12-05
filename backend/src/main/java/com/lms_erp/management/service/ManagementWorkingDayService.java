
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
}
