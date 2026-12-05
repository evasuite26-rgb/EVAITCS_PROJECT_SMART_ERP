
package com.lms_erp.sales.controller;

import com.lms_erp.sales.service.SalesAssignmentLifecycleService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// Added by Shweta - 2026-10-24
@RestController
@RequestMapping("/api/sales/lifecycle")
@RequiredArgsConstructor
public class SalesAssignmentLifecycleController {

    private final SalesAssignmentLifecycleService lifecycleService;

    // Team Lead and Admin can review lifecycle flags.
    @GetMapping("/reviews")
    @PreAuthorize("hasAnyRole('TEAMLEAD', 'ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> reviews() {
        return ResponseEntity.ok(
                lifecycleService.getPendingReviews()
        );
    }

    // Complete historical ownership timeline.
    @GetMapping("/candidates/{studentPersonId}/history")
    @PreAuthorize("hasAnyRole('TEAMLEAD', 'ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> history(
            @PathVariable Long studentPersonId
    ) {
        return ResponseEntity.ok(
                lifecycleService.getCandidateHistory(
                        studentPersonId
                )
        );
    }

    // 90-day expiry: Team Lead reassigns for 60 days.
    @PostMapping("/{assignmentId}/reassign")
    @PreAuthorize("hasRole('TEAMLEAD')")
    public ResponseEntity<Map<String, Object>> reassign(
            @PathVariable Long assignmentId,
            @RequestParam Long salesEmployeePersonId
    ) {
        return ResponseEntity.ok(
                lifecycleService.reassignCandidate(
                        assignmentId,
                        salesEmployeePersonId
                )
        );
    }

    // 60/150-day expiry: Admin marks candidate inactive.
    @PostMapping("/{assignmentId}/inactive")
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    public ResponseEntity<Map<String, Object>> inactive(
            @PathVariable Long assignmentId
    ) {
        return ResponseEntity.ok(
                lifecycleService.markInactive(assignmentId)
        );
    }

    // Added by Shweta - 2026-10-24
// Admin only approves the restart.
// No Sales employee is selected here.
    @PostMapping("/{assignmentId}/restart")
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    public ResponseEntity<Map<String, Object>> restart(
            @PathVariable Long assignmentId
    ) {
        return ResponseEntity.ok(
                lifecycleService.restartCandidate(assignmentId)
        );
    }

    // Added by Shweta - 2026-10-24
// Approved candidates awaiting Team Lead assignment.
    @GetMapping("/pending-restarts")
    @PreAuthorize("hasRole('TEAMLEAD')")
    public ResponseEntity<List<Map<String, Object>>> pendingRestarts() {
        return ResponseEntity.ok(
                lifecycleService.getPendingRestarts()
        );
    }

    // Added by Shweta - 2026-10-24
// Only Team Lead selects the Sales employee.
    @PostMapping("/{assignmentId}/assign-restart")
    @PreAuthorize("hasRole('TEAMLEAD')")
    public ResponseEntity<Map<String, Object>> assignRestart(
            @PathVariable Long assignmentId,
            @RequestParam Long salesEmployeePersonId
    ) {
        return ResponseEntity.ok(
                lifecycleService.assignRestartCandidate(
                        assignmentId,
                        salesEmployeePersonId
                )
        );
    }

}
