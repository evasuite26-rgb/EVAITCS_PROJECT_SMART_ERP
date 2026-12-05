
package com.lms_erp.candidatecoordinator.controller;

import com.lms_erp.candidatecoordinator.service.CandidateCoordinatorSchedulerService;
import com.lms_erp.candidatecoordinator.service.CandidateCoordinatorService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/candidate-coordinator")
@RequiredArgsConstructor
public class CandidateCoordinatorController {

    private final CandidateCoordinatorService coordinatorService;
    private final CandidateCoordinatorSchedulerService schedulerService;

    public record AssignCandidateRequest(
            @NotNull Long candidatePersonId,
            @NotNull Long coordinatorPersonId
    ) {}

    public record ApiMessage(
            String message,
            Long id
    ) {}

    // =========================================================
    // ADMIN / MANAGEMENT - ASSIGN CANDIDATE
    // =========================================================

    @PostMapping("/assignments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGEMENT')")
    public ApiMessage assignCandidate(
            @Valid @RequestBody AssignCandidateRequest request
    ) {

        Long assignmentId = coordinatorService.assignCandidate(
                request.candidatePersonId(),
                request.coordinatorPersonId()
        );

        return new ApiMessage(
                "Candidate assigned successfully.",
                assignmentId
        );
    }

    // =========================================================
    // COORDINATOR DASHBOARD
    // =========================================================

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('CANDIDATE_COORDINATOR')")
    public CandidateCoordinatorService.DashboardResponse getDashboard() {
        return coordinatorService.getMyDashboard();
    }

    // =========================================================
    // COORDINATOR FOLLOW-UP TASKS
    // =========================================================

    @GetMapping("/tasks")
    @PreAuthorize("hasRole('CANDIDATE_COORDINATOR')")
    public List<CandidateCoordinatorSchedulerService.TaskRow> getTasks(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate from,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate to
    ) {

        LocalDate today = LocalDate.now(Clock.systemUTC());

        LocalDate fromDate = from == null ? today.minusDays(180) : from;
        LocalDate toDate = to == null ? today.plusDays(60) : to;

        if (toDate.isBefore(fromDate)) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date."
            );
        }

        if (java.time.temporal.ChronoUnit.DAYS.between(fromDate, toDate) > 366) {
            throw new IllegalArgumentException(
                    "Date range cannot exceed 366 days."
            );
        }

        return schedulerService.getMyTasks(fromDate, toDate);
    }

    // =========================================================
    // LOG A CALL
    // =========================================================

    @PostMapping("/tasks/{taskId}/calls")
    @PreAuthorize("hasRole('CANDIDATE_COORDINATOR')")
    public ApiMessage logCall(
            @PathVariable Long taskId,
            @Valid @RequestBody CandidateCoordinatorSchedulerService.CallRequest request
    ) {

        Long callLogId = schedulerService.logCall(taskId, request);

        return new ApiMessage(
                "Call activity saved successfully.",
                callLogId
        );
    }

    // =========================================================
    // CALL HISTORY
    // =========================================================

    @GetMapping("/call-history")
    @PreAuthorize("hasRole('CANDIDATE_COORDINATOR')")
    public List<CandidateCoordinatorSchedulerService.CallHistoryRow>
    getCallHistory() {
        return schedulerService.getMyCallHistory();
    }

    // Added by Shweta - 2026-11-27
// Admin / Management coordinator dropdown.
    @GetMapping("/eligible-coordinators")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGEMENT')")
    public List<CandidateCoordinatorService.CoordinatorOption>
    getEligibleCoordinators() {

        return coordinatorService.getEligibleCoordinators();
    }
}
