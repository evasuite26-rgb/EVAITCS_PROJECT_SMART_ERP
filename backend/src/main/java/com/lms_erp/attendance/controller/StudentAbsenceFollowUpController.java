package com.lms_erp.attendance.controller;

import com.lms_erp.attendance.dto.AbsenceFollowUpRequest;
import com.lms_erp.attendance.dto.AbsenceIncidentResponse;
import com.lms_erp.attendance.service.StudentAbsenceFollowUpService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/absence-follow-ups")
@RequiredArgsConstructor
// Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
@PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
public class StudentAbsenceFollowUpController {

    private final StudentAbsenceFollowUpService followUpService;

    @GetMapping("/{incidentId}")
    public AbsenceIncidentResponse getIncident(@PathVariable Long incidentId) {
        return followUpService.getIncident(incidentId);
    }

    @PostMapping("/{incidentId}")
    public AbsenceIncidentResponse submitFollowUp(
            @PathVariable Long incidentId,
            @RequestBody AbsenceFollowUpRequest request
    ) {
        return followUpService.submitFollowUp(incidentId, request);
    }
}
