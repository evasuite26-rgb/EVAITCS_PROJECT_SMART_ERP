
package com.lms_erp.management.dto.analytics;

import java.time.LocalDate;

// Added by Shweta - 2026-11-20
public record ExecutiveCandidateDailyActivityPoint(
        LocalDate date,
        long applicationsReceived,
        long applicationStageChanges,
        long batchStageChanges,
        long assessmentsCompleted,
        long attendanceRecords,
        long presentAttendanceRecords
) {
}
