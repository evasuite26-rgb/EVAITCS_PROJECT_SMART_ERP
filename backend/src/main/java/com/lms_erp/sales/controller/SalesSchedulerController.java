package com.lms_erp.sales.controller;

import com.lms_erp.sales.dto.*;
import com.lms_erp.sales.service.SalesSchedulerService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.annotation.PutMapping;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/sales")
@RequiredArgsConstructor
public class SalesSchedulerController {

 private final SalesSchedulerService service;

 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/scheduler/clients")
 public List<SalesClientResponse> clients() {
  return service.clients();
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/scheduler/clients")
 public SalesClientResponse createClient(@Valid @RequestBody SalesClientRequest r) {
  return service.createClient(r);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/scheduler/clients/{clientId}/contacts")
 public List<SalesClientContactResponse> contacts(@PathVariable Long clientId) {
  return service.contacts(clientId);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/scheduler/contacts")
 public SalesClientContactResponse createContact(@Valid @RequestBody SalesClientContactRequest r) {
  return service.createContact(r);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/scheduler/clients/{clientId}/jobs")
 public List<SalesClientJobResponse> jobs(@PathVariable Long clientId) {
  return service.jobs(clientId);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/scheduler/jobs")
 public SalesClientJobResponse createJob(@Valid @RequestBody SalesClientJobRequest r) {
  return service.createJob(r);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/scheduler/interviews")
 public SalesSchedulerInterviewResponse schedule(@Valid @RequestBody SalesSchedulerInterviewRequest r) {
  return service.schedule(r);
 }

 // Added by Shweta - 2026-10-31
 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/scheduler/calendar")
 public List<SalesSchedulerInterviewResponse> calendar(
         @RequestParam
         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
         LocalDate from,

         @RequestParam
         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
         LocalDate to,

         @RequestParam
         @NotBlank
         @Size(max = 64)
         String timeZone
 ) {
  return service.calendar(from, to, timeZone);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/scheduler/holds")
 public SalesSlotHoldResponse hold(@Valid @RequestBody SalesSlotHoldRequest r) {
  return service.hold(r);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/scheduler/holds/batch")
 public List<SalesSlotHoldResponse> holdBatch(@Valid @RequestBody SalesSlotHoldBatchRequest r) {
  return service.holdBatch(r);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/scheduler/holds/active")
 public List<SalesSlotHoldResponse> activeHolds() {
  return service.activeHolds();
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/scheduler/holds/{holdId}/request-release")
 public SalesSlotHoldResponse requestRelease(@PathVariable Long holdId, @Valid @RequestBody SalesSlotReleaseRequest r) {
  return service.requestRelease(holdId, r);
 }

 @PreAuthorize("hasRole('TEAMLEAD')")
 @PutMapping("/team-lead/scheduler/holds/{holdId}/release")
 public SalesSlotHoldResponse release(@PathVariable Long holdId, @Valid @RequestBody SalesSlotReleaseRequest r) {
  return service.release(holdId, r);
 }

 @PreAuthorize("hasRole('TEAMLEAD')")
 @GetMapping("/team-lead/scheduler/holds/active")
 public List<SalesSlotHoldResponse> teamLeadActiveHolds() {
  return service.teamLeadActiveHolds();
 }

 // Added by Shweta - Confirm interview slot without coordinator selection
 @PreAuthorize("hasRole('TEAMSALES')")
 // Added by Shweta - 2026-10-26
 @PostMapping("/employee/scheduler/holds/{holdId}/confirm")
 public SalesSchedulerInterviewResponse confirmHold(
         @PathVariable Long holdId
 ) {
  return service.confirmHold(holdId);
 }

 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/scheduler/students/{studentPersonId}/interviews")
 public List<SalesSchedulerInterviewResponse> interviewHistory(
         @PathVariable Long studentPersonId
 ) {
  return service.interviewHistory(studentPersonId);
 }

 // Added by Shweta - Sales dashboard interview feedback
 @PreAuthorize("hasRole('TEAMSALES')")
 @PutMapping("/employee/interviews/{interviewId}/feedback")
 public SalesSchedulerInterviewResponse updateInterviewFeedback(
         @PathVariable Long interviewId,
         @Valid @RequestBody SalesInterviewFeedbackRequest request
 ) {
  return service.updateInterviewFeedback(interviewId, request);
 }

 // Added by Shweta - Allow Sales employee to release only their own slot
 @PreAuthorize("hasRole('TEAMSALES')")
 @PutMapping("/employee/scheduler/holds/{holdId}/release")
 public SalesSlotHoldResponse releaseOwnHold(
         @PathVariable Long holdId,
         @Valid @RequestBody SalesSlotReleaseRequest request
 ) {
  return service.releaseOwnHold(holdId, request);
 }
 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/scheduler/coordinators")
 public List<CoordinatorOptionResponse> coordinators() {
  return service.coordinators();
 }
// Interview Coordinator dashboard: pending feedback.

 @PreAuthorize("hasRole('INTERVIEW_COORDINATOR')")
 @GetMapping("/interview-coordinator/interviews/pending-feedback")
 public List<SalesSchedulerInterviewResponse>
 getCoordinatorPendingFeedback() {

  return service.getCoordinatorPendingFeedback();
 }
// Interview Coordinator submits feedback for assigned interview.

 @PreAuthorize("hasRole('INTERVIEW_COORDINATOR')")
 @PutMapping("/interview-coordinator/interviews/{interviewId}/feedback")
 public SalesSchedulerInterviewResponse updateCoordinatorFeedback(
         @PathVariable Long interviewId,
         @Valid @RequestBody SalesInterviewFeedbackRequest request
 ) {

  return service.updateCoordinatorInterviewFeedback(
          interviewId,
          request
  );
 }

 // Added by Shweta - Admin read-only Sales scheduler interview history
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
 @GetMapping(
         "/admin/employees/{salesPersonId}/students/{studentPersonId}/scheduler-interviews"
 )
 public List<SalesSchedulerInterviewResponse> adminInterviewHistory(
         @PathVariable Long salesPersonId,
         @PathVariable Long studentPersonId
 ) {
  return service.adminInterviewHistory(
          salesPersonId,
          studentPersonId
  );
 }
 @PreAuthorize("hasRole('TEAMLEAD')")
 @PutMapping("/team-lead/interviews/{interviewId}/coordinator")
 public SalesSchedulerInterviewResponse assignInterviewCoordinator(
         @PathVariable Long interviewId,
         @RequestParam Long coordinatorPersonId
 ) {
  return service.assignInterviewCoordinator(
          interviewId,
          coordinatorPersonId
  );
 }

 @PreAuthorize("hasRole('TEAMLEAD')")
 @GetMapping("/team-lead/interviews/pending-coordinator-assignment")
 public List<SalesSchedulerInterviewResponse> pendingCoordinatorAssignments() {
  return service.getPendingCoordinatorAssignments();
 }
 // Added by Shweta - 2026-11-17
 @PreAuthorize("hasRole('TEAMLEAD')")
 @GetMapping("/team-lead/scheduler/coordinators")
 public List<CoordinatorOptionResponse> teamLeadCoordinators() {
  return service.coordinators();
 }
 // Confirm offer for an interview owned by the logged-in Sales employee.
 @PreAuthorize("hasRole('TEAMSALES')")
 @PostMapping("/employee/interviews/{interviewId}/confirm-offer")
 public SalesSchedulerInterviewResponse confirmOffer(
         @PathVariable Long interviewId,
         @RequestParam
         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
         LocalDate offerReceivedDate
 ) {
  return service.confirmOffer(
          interviewId,
          offerReceivedDate
  );
 }

 // Added by Shweta - 2026-10-24
 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/interviews/pending-offers")
 public List<SalesSchedulerInterviewResponse> pendingOfferConfirmations() {
  return service.pendingOfferConfirmations();
 }

 // Added by Shweta - 2026-10-24
 // Logged-in Sales employee confirmed offer history.
 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/interviews/confirmed-offers")
 public List<SalesSchedulerInterviewResponse> confirmedOffers() {
  return service.confirmedOffers();
 }

 // Added by Shweta - 2026-10-24
 // Admin confirmed offer history by Sales employee.
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
 @GetMapping("/admin/employees/{salesPersonId}/confirmed-offers")
 public List<SalesSchedulerInterviewResponse> adminConfirmedOffers(
         @PathVariable Long salesPersonId
 ) {
  return service.adminConfirmedOffers(salesPersonId);
 }
 // Added by Shweta - 2026-10-27
 @PreAuthorize("hasRole('TEAMSALES')")
 @GetMapping("/employee/interviews/pending-completion")
 public List<SalesSchedulerInterviewResponse>
 pendingUnscheduledCompletions() {

  return service.pendingUnscheduledCompletions();
 }
 // Added by Shweta - 2026-10-28
 @PreAuthorize("hasRole('TEAMSALES')")
 @PutMapping("/employee/interviews/{interviewId}/complete-unscheduled")
 public SalesSchedulerInterviewResponse completeUnscheduledInterview(
         @PathVariable Long interviewId,

         @RequestParam
         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
         LocalDateTime completedAt,

         @Valid @RequestBody
         SalesInterviewFeedbackRequest feedbackRequest
 ) {
  return service.completeUnscheduledInterview(
          interviewId,
          completedAt,
          feedbackRequest
  );
 }
 // Added by Shweta - 2026-11-17
// Upcoming interviews assigned to the logged-in Interview Coordinator.
 @PreAuthorize("hasRole('INTERVIEW_COORDINATOR')")
 @GetMapping("/interview-coordinator/interviews/upcoming")
 public List<SalesSchedulerInterviewResponse>
 getCoordinatorUpcomingInterviews() {

  return service.getCoordinatorUpcomingInterviews();
 }
}

