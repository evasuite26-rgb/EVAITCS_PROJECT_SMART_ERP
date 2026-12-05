package com.lms_erp.attendance.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record AbsenceIncidentResponse(
        Long incidentId,
        Long studentPersonId,
        String studentName,
        String batchName,
        List<LocalDate> absentDates,
        boolean followUpSubmitted,
        Boolean contacted,
        String followUpResult,
        String counsellorRemarks,
        LocalDateTime followUpAt
) {
}
