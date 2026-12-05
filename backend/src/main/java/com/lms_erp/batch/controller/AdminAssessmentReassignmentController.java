package com.lms_erp.batch.controller;

import com.lms_erp.batch.dto.AssessmentReassignmentResponse;
import com.lms_erp.batch.service.AssessmentCounselorReassignmentService;
import com.lms_erp.batch.service.AssessmentTriggerService;
import com.lms_erp.employee.dto.CounsellorDropdownResponse;
import com.lms_erp.lead.dto.AdminReassignCounsellorRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/assessment-reassignments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminAssessmentReassignmentController {

    private final AssessmentCounselorReassignmentService reassignmentService;
    private final AssessmentTriggerService assessmentTriggerService;

    @GetMapping("/pending")
    public ResponseEntity<List<AssessmentReassignmentResponse>> pending() {
        return ResponseEntity.ok(reassignmentService.getPendingRequests());
    }

    @GetMapping("/{reassignmentId}/eligible-counselors")
    public ResponseEntity<List<CounsellorDropdownResponse>> eligible(
            @PathVariable Long reassignmentId
    ) {
        return ResponseEntity.ok(
                reassignmentService.getEligibleCounsellors(reassignmentId));
    }

    @PutMapping("/{reassignmentId}/assign")
    public ResponseEntity<String> assign(
            @PathVariable Long reassignmentId,
            @Valid @RequestBody AdminReassignCounsellorRequest request
    ) {
        assessmentTriggerService.assignReassignedCounsellor(
                reassignmentId,
                request.getEmployeePersonId()
        );

        return ResponseEntity.ok(
                "Counsellor assigned. The assessment scheduling notification has been sent.");
    }
}
