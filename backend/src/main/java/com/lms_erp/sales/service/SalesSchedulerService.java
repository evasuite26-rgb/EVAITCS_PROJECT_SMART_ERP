package com.lms_erp.sales.service;
import com.lms_erp.sales.dto.*;
import java.time.LocalDate;
import java.util.List;
public interface SalesSchedulerService {
 List<SalesClientResponse> clients(); SalesClientResponse createClient(SalesClientRequest r);
 List<SalesClientContactResponse> contacts(Long clientId); SalesClientContactResponse createContact(SalesClientContactRequest r);
 List<SalesClientJobResponse> jobs(Long clientId); SalesClientJobResponse createJob(SalesClientJobRequest r);
 SalesSchedulerInterviewResponse schedule(SalesSchedulerInterviewRequest r);
 List<SalesSchedulerInterviewResponse> calendar(LocalDate from,LocalDate to,  String timeZone);
 SalesSlotHoldResponse hold(SalesSlotHoldRequest r); List<SalesSlotHoldResponse> holdBatch(SalesSlotHoldBatchRequest r); List<SalesSlotHoldResponse> activeHolds();

 SalesSlotHoldResponse release(Long holdId,SalesSlotReleaseRequest r); SalesSlotHoldResponse requestRelease(Long holdId,SalesSlotReleaseRequest r);

 List<SalesSlotHoldResponse> teamLeadActiveHolds();

 SalesSchedulerInterviewResponse confirmHold(Long holdId);

 List<SalesSchedulerInterviewResponse> interviewHistory(
         Long studentPersonId
 );
 SalesSchedulerInterviewResponse updateInterviewFeedback(
         Long interviewId,
         SalesInterviewFeedbackRequest request
 );
 // Added by Shweta - Student's own interview history
 List<SalesSchedulerInterviewResponse> myInterviewHistory();

 SalesSlotHoldResponse releaseOwnHold(
         Long holdId,
         SalesSlotReleaseRequest request
 );

 List<CoordinatorOptionResponse> coordinators();



 // Added by Shweta - Admin read-only Sales scheduler history
 List<SalesSchedulerInterviewResponse> adminInterviewHistory(
         Long salesPersonId,
         Long studentPersonId
 );


 SalesSchedulerInterviewResponse confirmOffer(
         Long interviewId,
         LocalDate offerReceivedDate
 );

 List<SalesSchedulerInterviewResponse> pendingOfferConfirmations();

 List<SalesSchedulerInterviewResponse> confirmedOffers();

 List<SalesSchedulerInterviewResponse> adminConfirmedOffers(
         Long salesPersonId
 );

 List<SalesSchedulerInterviewResponse> pendingUnscheduledCompletions();

 SalesSchedulerInterviewResponse completeUnscheduledInterview(
         Long interviewId,
         java.time.LocalDateTime completedAt,
         SalesInterviewFeedbackRequest feedbackRequest
 );

// Interview Coordinator dashboard and feedback workflow.

 List<SalesSchedulerInterviewResponse> getCoordinatorPendingFeedback();

 SalesSchedulerInterviewResponse updateCoordinatorInterviewFeedback(
         Long interviewId,
         SalesInterviewFeedbackRequest request
 );

// Team Lead coordinator assignment workflow.

 List<SalesSchedulerInterviewResponse> getPendingCoordinatorAssignments();

 SalesSchedulerInterviewResponse assignInterviewCoordinator(
         Long interviewId,
         Long coordinatorPersonId
 );
 List<SalesSchedulerInterviewResponse> getCoordinatorUpcomingInterviews();
}
