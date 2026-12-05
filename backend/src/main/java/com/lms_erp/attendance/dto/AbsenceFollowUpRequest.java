package com.lms_erp.attendance.dto;

public record AbsenceFollowUpRequest(
        Boolean contacted,
        String followUpResult,
        String counsellorRemarks
) {
}
