
package com.lms_erp.management.service;

import java.time.LocalDate;

// Added by Shweta - 2026-11-20
public record ManagementWorkingPeriod(
        LocalDate startDate,
        LocalDate endDate
) {
}
