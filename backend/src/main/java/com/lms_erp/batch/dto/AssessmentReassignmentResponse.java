package com.lms_erp.batch.dto;

import java.time.LocalDate;

/** Data for the Admin "Counselor Reassignment Request" card. */
public record AssessmentReassignmentResponse(
        Long reassignmentId,
        Long triggerId,
        Long batchId,
        String batchName,
        String batchCode,
        Integer assessmentWeek,
        Long originalCounselorPersonId,
        String originalCounselorName,
        LocalDate leaveStartDate,
        LocalDate leaveEndDate,
        LocalDate periodStartDate,
        LocalDate periodEndDate
) {
}
