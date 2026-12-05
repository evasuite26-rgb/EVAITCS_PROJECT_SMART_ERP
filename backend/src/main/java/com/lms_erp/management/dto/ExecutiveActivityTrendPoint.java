package com.lms_erp.management.dto;

import java.time.LocalDate;

// Added by Shweta - 2026-11-24
public record ExecutiveActivityTrendPoint(
        LocalDate date,
        long applicationsReceived,
        long candidateStageChanges,
        long assessmentsCompleted,
        long attendanceRecords,
        long presentAttendanceRecords
) {
}