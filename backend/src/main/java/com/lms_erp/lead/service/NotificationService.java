package com.lms_erp.lead.service;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.dto.NotificationPageResponse;
import com.lms_erp.lead.dto.NotificationResponse;
import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.repository.NotificationRepository;
import com.lms_erp.person.entity.Person;
import com.lms_erp.sales.entity.SalesInterview;
import com.lms_erp.sales.entity.SalesInterviewSlotHold;
import com.lms_erp.sales.entity.SalesStudentAssignment;
import com.lms_erp.sales.entity.SalesStudentProfile;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import com.lms_erp.sales.enums.SalesInterviewStatus;
import com.lms_erp.sales.repository.SalesInterviewRepository;
import com.lms_erp.sales.repository.SalesStudentAssignmentRepository;
import com.lms_erp.sales.repository.SalesStudentProfileRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.Meeting;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.enums.MeetingType;
import com.lms_erp.student.repository.MeetingRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.student.entity.StudentApplication;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final CurrentUserService currentUserService;
    private final ReminderService reminderService;
    private final MeetingRepository meetingRepository;
    // Added by Shweta - Sales notification dependencies
    private final SalesStudentAssignmentRepository salesStudentAssignmentRepository;
    private final SalesStudentProfileRepository salesStudentProfileRepository;
    private final SalesInterviewRepository salesInterviewRepository;
    // Added by Shweta - Resolve student for Sales interview notifications
    private final StudentApplicationRepository studentApplicationRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeCredentialCryptoService employeeCredentialCryptoService;


    // External trainers should only receive their assessment/meeting and document-upload reminders.
    private boolean isExternalTrainerNotification(NotificationResponse n) {
        if (n == null) return false;
        NotificationType type = n.getNotificationType();
        if (type == NotificationType.MEETING_SCHEDULED
                || type == NotificationType.MEETING_REMINDER
                || type == NotificationType.ASSESSMENT_REQUIRED) return true;
        return type == NotificationType.REMINDER
                && "Upload Required Documents".equalsIgnoreCase(n.getTitle());
    }

    private List<NotificationResponse> filterExternalTrainerNotifications(List<NotificationResponse> notifications) {
        return notifications.stream().filter(this::isExternalTrainerNotification).toList();
    }

    // =====================================================
    // GET MY NOTIFICATIONS
    // =====================================================

    @Transactional(readOnly = true)
    public List<NotificationResponse> getUserNotifications() {

        Long personId =
                currentUserService.getCurrentPersonId();

        // Added by Shweta - 29 September 2026
        LocalDateTime normalCutoff =
                UtcDateTime.now().minusHours(48);

        // Added by Shweta - 29 September 2026
        LocalDateTime reminderCutoff =
                UtcDateTime.now().minusHours(24);
        // =================================================
        // STUDENT
        // =================================================

        if (currentUserService.hasRole("STUDENT")) {

            return notificationRepository
                    .findActiveStudentNotifications(
                            personId,
                            normalCutoff,
                            reminderCutoff
                    )
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        if (currentUserService.hasRole("TRAINER")
                || currentUserService.hasRole("PROJECT_COORDINATOR")) {

            return notificationRepository
                    .findActiveTrainerNotifications(
                            personId,
                            normalCutoff,
                            reminderCutoff
                    )
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }


        // =================================================
        // EMPLOYEE / ADMIN / COUNSELLOR
        // =================================================

        List<NotificationResponse> notifications = (isLeadAccount()
                ? notificationRepository.findByRecipientPersonIdOrderByCreatedAtDesc(personId)
                : notificationRepository.findNonCredentialNotifications(personId))
                .stream()
                .filter(n -> !isLeadAccount() || n.getEmployee() == null)
                .map(this::mapToResponse).toList();
        return currentUserService.hasRole("EXTERNAL_TRAINER")
                ? filterExternalTrainerNotifications(notifications) : notifications;
    }


    // =====================================================
    // PAGINATED NOTIFICATIONS
    // =====================================================

    @Transactional(readOnly = true)
    public Page<NotificationResponse> getUserNotifications(
            int page,
            int size
    ) {

        Long personId =
                currentUserService.getCurrentPersonId();


        // =================================================
        // VALIDATE PAGINATION
        // =================================================

        if (page < 0) {
            page = 0;
        }

        if (size <= 0) {
            size = 20;
        }

        // Maximum page size
        if (size > 100) {
            size = 100;
        }


        Pageable pageable =
                PageRequest.of(
                        page,
                        size,
                        Sort.by(
                                Sort.Direction.DESC,
                                "createdAt"
                        )
                );


        // Added by Shweta - 29 September 2026
        LocalDateTime normalCutoff =
                UtcDateTime.now().minusHours(48);

        // Added by Shweta - 29 September 2026
        LocalDateTime reminderCutoff =
                UtcDateTime.now().minusHours(24);
        // =================================================
        // STUDENT
        // =================================================

        if (currentUserService.hasRole("STUDENT")) {

            return notificationRepository
                    .findActiveStudentNotifications(
                            personId,
                            normalCutoff,
                            reminderCutoff,
                            pageable
                    )
                    .map(this::mapToResponse);
        }

        if (currentUserService.hasRole("TRAINER")
                || currentUserService.hasRole("PROJECT_COORDINATOR")) {

            return notificationRepository
                    .findActiveTrainerNotifications(
                            personId,
                            normalCutoff,
                            reminderCutoff,
                            pageable
                    )
                    .map(this::mapToResponse);
        }

        // =================================================
        // EMPLOYEE / ADMIN / COUNSELLOR
        // =================================================

        if (isLeadAccount()) {
            return notificationRepository
                    .findLeadAccountNotifications(personId, pageable)
                    .map(this::mapToResponse);
        }

        return notificationRepository
                .findNonCredentialNotifications(
                        personId,
                        pageable
                )
                .map(this::mapToResponse);
    }


    // =====================================================
    // UNREAD NOTIFICATIONS
    // =====================================================

    @Transactional(readOnly = true)
    public List<NotificationResponse> getUnreadNotifications() {

        Long personId =
                currentUserService.getCurrentPersonId();


        // =================================================
        // STUDENT
        // =================================================

        if (currentUserService.hasRole("STUDENT")) {

            return notificationRepository
                    .findActiveUnreadStudentNotifications(
                            personId,
                            UtcDateTime.now().minusHours(24)
                    )
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }


        // =================================================
        // EMPLOYEE / ADMIN / COUNSELLOR
        // =================================================

        List<NotificationResponse> notifications = (isLeadAccount()
                ? notificationRepository.findByRecipientPersonIdAndIsReadFalseOrderByCreatedAtDesc(personId)
                : notificationRepository.findUnreadNonCredentialNotifications(personId))
                .stream()
                .filter(n -> !isLeadAccount() || n.getEmployee() == null)
                .map(this::mapToResponse).toList();
        return currentUserService.hasRole("EXTERNAL_TRAINER")
                ? filterExternalTrainerNotifications(notifications) : notifications;
    }


    // =====================================================
    // NOTIFICATION PAGE
    // =====================================================

    @Transactional(readOnly = true)
    public NotificationPageResponse getNotificationPage(
            int pageNumber,
            int pageSize
    ) {

        // =================================================
        // STUDENT
        // =================================================

        if (currentUserService.hasRole("STUDENT")) {

            Page<NotificationResponse> notificationPage =
                    getUserNotifications(
                            pageNumber,
                            pageSize
                    );


            return NotificationPageResponse.builder()
                    .today(Collections.emptyList())
                    .pending(Collections.emptyList())
                    .notifications(
                            notificationPage.getContent()
                    )
                    .build();
        }


        // =================================================
        // EMPLOYEE / ADMIN / COUNSELLOR
        // =================================================

        // Existing reminder functionality
        NotificationPageResponse page =
                reminderService.getNotificationPage();


        // Get only requested notification page
        Page<NotificationResponse> notificationPage =
                getUserNotifications(
                        pageNumber,
                        pageSize
                );


        page.setNotifications(
                notificationPage.getContent()
        );


        return page;
    }


    // =====================================================
    // MARK AS READ
    // =====================================================

    @Transactional
    public void markAsRead(Long notificationId) {

        LeadNotification notification =
                notificationRepository
                        .findById(notificationId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Notification not found"
                                )
                        );


        Long currentPersonId =
                currentUserService.getCurrentPersonId();


        boolean isStudent =
                currentUserService.hasRole("STUDENT")
                        || ("EMPLOYEE_CREDENTIALS".equals(notification.getEntityType())
                        && isLeadAccount());


        // =================================================
        // STUDENT
        // =================================================

        if (isStudent) {

            boolean belongsToStudent =
                    notification.getRecipientPersonId() != null
                            && notification.getRecipientPersonId().equals(currentPersonId)
                            && notification.getEmployee() == null
                            && (
                            notification.getStudent() == null
                                    || notification.getStudent().getPersonId().equals(currentPersonId)
                    );

            if (!belongsToStudent) {
                throw new RuntimeException(
                        "You are not authorized to update this notification."
                );
            }
        }


        // =================================================
        // EMPLOYEE / ADMIN / COUNSELLOR
        // =================================================

        else {

            if (notification.getEmployee() == null ||
                    !notification
                            .getEmployee()
                            .getPersonId()
                            .equals(currentPersonId)) {

                throw new RuntimeException(
                        "You are not authorized to update this notification."
                );
            }
        }


        // Added by Srishti Nigam | 04-Dec-2026 - markAsRead: every remark workflow notification is removed as soon as
        // the logged-in person opens it from the bell / notification page (whether or not the action was performed).
        NotificationType type = notification.getNotificationType();

        // Remark workflow: Add Remark (Counsellor), Review Remark (Admin / Team Lead),
        // Remark Approved -> Schedule Meeting and Remark Rejected (Counsellor).
        // Once seen, the notification must not appear again on the notification page.
        // The remark itself stays available from My Meetings > Remarks tab.
        if (type == NotificationType.TECHNICAL_ASSESSMENT_COMPLETED
                || type == NotificationType.TECHNICAL_REMARK_APPROVAL_REQUIRED
                || type == NotificationType.TECHNICAL_REMARK_APPROVED
                || type == NotificationType.TECHNICAL_REMARK_REJECTED) {
            notificationRepository.delete(notification);
            return;
        }

        notification.setIsRead(true);

        notificationRepository.save(notification);
    }


    // =====================================================
    // UNREAD COUNT
    // =====================================================

    @Transactional(readOnly = true)
    public Long getUnreadCount() {

        Long personId =
                currentUserService.getCurrentPersonId();


        // =================================================
        // STUDENT
        // =================================================

        if (currentUserService.hasRole("STUDENT")) {

            return notificationRepository
                    .countActiveUnreadStudentNotifications(
                            personId,
                            UtcDateTime.now().minusHours(24)
                    );
        }


        // =================================================
        // EMPLOYEE / ADMIN / COUNSELLOR
        // =================================================

        if (currentUserService.hasRole("EXTERNAL_TRAINER")) {
            return filterExternalTrainerNotifications(
                    notificationRepository.findByRecipientPersonIdAndIsReadFalseOrderByCreatedAtDesc(personId)
                            .stream().map(this::mapToResponse).toList()).stream().count();
        }
        if (isLeadAccount()) {
            // Employee-role notices (e.g. "Upload Required Documents") belong to
            // the Employee login only, never to the Student/Lead login.
            return notificationRepository
                    .findByRecipientPersonIdAndIsReadFalseOrderByCreatedAtDesc(personId)
                    .stream()
                    .filter(n -> n.getEmployee() == null)
                    .count();
        }
        return notificationRepository.countUnreadNonCredentialNotifications(personId);
    }


    // Student-side login that is still a LEAD (no batch assigned yet).
    private boolean isLeadAccount() {
        return currentUserService.hasRole("LEAD")
                && !currentUserService.hasRole("STUDENT");
    }

    // =====================================================
    // MAP DTO
    // =====================================================



    // Employee credential notices store the temporary password AES-GCM encrypted;
    // decrypt only for display (never the BCrypt hash, never persisted as plain text).
    private String resolveMessage(LeadNotification notification) {
        if (!"EMPLOYEE_CREDENTIALS".equals(notification.getEntityType())) {
            return notification.getMessage();
        }
        try {
            return employeeCredentialCryptoService
                    .decryptPasswordInMessage(notification.getMessage());
        } catch (RuntimeException ex) {
            return "Employee login credentials are unavailable. "
                    + "Please contact the Administrator.";
        }
    }

    private NotificationResponse mapToResponse(
            LeadNotification notification
    ) {

        Long studentPersonId =
                notification.getStudent() != null
                        ? notification.getStudent().getPersonId()
                        : null;

        Meeting scheduledMeeting = null;
        // Added by Shweta - Map Sales interview details to notification response
        SalesInterview salesInterview = null;


        if (notification.getInterviewId() != null) {
            salesInterview = salesInterviewRepository
                    .findById(notification.getInterviewId())
                    .orElse(null);
        }

// Added by Shweta - Resolve candidate from Sales interview notification
        Person candidatePerson = notification.getStudent() != null
                ? notification.getStudent().getPerson()
                : null;

// Sales feedback notifications link through interviewId, not student relation.
        if (candidatePerson == null && salesInterview != null) {
            candidatePerson = salesInterview.getStudent();
        }

// Recover candidate identity for notification details and navigation.
        if (studentPersonId == null && candidatePerson != null) {
            studentPersonId = candidatePerson.getPersonId();
        }


        if (
                studentPersonId != null
                        && (
                        notification.getNotificationType() == NotificationType.APPLICATION_SUBMITTED
                                || notification.getNotificationType() == NotificationType.TECHNICAL_ASSESSMENT_COMPLETED
                )
        ) {

            MeetingType meetingType =
                    notification.getNotificationType()
                            == NotificationType.APPLICATION_SUBMITTED
                            ? MeetingType.TECHNICAL_SCREEN
                            : MeetingType.FINAL_REVIEW;

            scheduledMeeting =
                    meetingRepository
                            .findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
                                    studentPersonId,
                                    meetingType
                            )
                            .orElse(null);
        }

        // Added by Shweta - 2026-10-26
// Resolve current Sales assignment before looking up its profile.
        SalesStudentAssignment activeAssignment = null;
        LocalDateTime profileCreatedAt = null;

        if (studentPersonId != null) {

            activeAssignment = salesStudentAssignmentRepository
                    .findFirstByStudentPersonIdAndAssignmentStatusOrderByAssignedAtDesc(
                            studentPersonId,
                            SalesAssignmentStatus.ACTIVE
                    )
                    .orElse(null);

            // Read only the profile belonging to the current assignment.
            if (activeAssignment != null) {

                profileCreatedAt = salesStudentProfileRepository
                        .findByAssignmentSalesStudentAssignmentId(
                                activeAssignment.getSalesStudentAssignmentId()
                        )
                        .map(SalesStudentProfile::getCreatedAt)
                        .orElse(null);
            }
        }
// Added by Shweta - 2026-10-27
// Resolve historical Sales assignment for lifecycle notifications.
// Expired assignments must not depend on ACTIVE assignment status.

        SalesStudentAssignment notificationAssignment = null;

        if (notification.getSalesStudentAssignmentId() != null) {
            notificationAssignment = salesStudentAssignmentRepository
                    .findById(notification.getSalesStudentAssignmentId())
                    .orElse(null);
        }

        SalesStudentAssignment detailsAssignment =
                notificationAssignment != null
                        ? notificationAssignment
                        : activeAssignment;

// Resolve candidate from original assignment when notification.student is null.
        if (candidatePerson == null
                && detailsAssignment != null) {
            candidatePerson = detailsAssignment.getStudent();
        }

        if (studentPersonId == null && candidatePerson != null) {
            studentPersonId = candidatePerson.getPersonId();
        }

        String studentName = salesFullName(candidatePerson);

        String employeeName = detailsAssignment != null
                && detailsAssignment.getSalesEmployee() != null
                ? salesFullName(detailsAssignment.getSalesEmployee())
                : null;

        LocalDateTime assignedAt = detailsAssignment != null
                ? detailsAssignment.getAssignedAt()
                : null;

        return NotificationResponse
                .builder()

                // =================================================
                // BASIC
                // =================================================

                .notificationId(
                        notification.getNotificationId()
                )

                .title(
                        notification.getTitle()
                )

                .message(
                        resolveMessage(notification)
                )

                .entityType(
                        notification.getEntityType()
                )

                .notificationType(
                        notification.getNotificationType()
                )

                .batchId(
                        notification.getBatch() != null
                                ? notification.getBatch().getBatchId()
                                : null
                )


                // =================================================
                // LEAD
                // =================================================

                .leadPersonId(
                        notification.getLead() != null
                                ? notification
                                .getLead()
                                .getPersonId()
                                : null
                )


                // =================================================
                // FOLLOW-UP
                // =================================================

                .followupId(
                        notification.getFollowup() != null
                                ? notification
                                .getFollowup()
                                .getFollowupId()
                                : null
                )


                // =================================================
                // FOLLOW-UP ACTION RESULT
                // =================================================

                .actionResult(
                        notification.getFollowup() != null
                                ? notification
                                .getFollowup()
                                .getActionResult()
                                : null
                )


                // =================================================
                // NEXT FOLLOW-UP
                // =================================================

                .nextFollowupAt(
                        notification.getFollowup() != null
                                ? notification
                                .getFollowup()
                                .getNextFollowupAt()
                                : null
                )


                // =================================================
                // CALLBACK
                // =================================================

                .callbackScheduledAt(
                        notification.getFollowup() != null
                                ? notification
                                .getFollowup()
                                .getCallbackScheduledAt()
                                : null
                )


                // =================================================
                // STUDENT
                // =================================================

                .studentPersonId(
                        studentPersonId
                )

                // Added by Shweta - Sales assignment details in Team Lead notifications

                .studentName(studentName)
                .employeeName(employeeName)
                .assignedAt(assignedAt)


                .meetingScheduled(
                        scheduledMeeting != null
                )

                .meetingStatus(
                        scheduledMeeting != null
                                ? scheduledMeeting.getStatus()
                                : null
                )


                // =================================================
                // READ
                // =================================================

                .isRead(
                        notification.getIsRead()
                )

                .profileCreatedAt(profileCreatedAt)

                // Added by Shweta - Sales interview round and scheduled time
                .interviewId(
                        notification.getInterviewId()
                )
                .roundType(
                        salesInterview != null && salesInterview.getRoundType() != null
                                ? salesInterview.getRoundType().name()
                                : null
                )
                .scheduledStart(
                        salesInterview != null
                                ? salesInterview.getScheduledStart()
                                : null
                )

                // Added by Shweta - 2026-10-24
                .salesStudentAssignmentId(
                        notification.getSalesStudentAssignmentId()
                )

                // Student absence alert / follow-up incident
                .absenceIncidentId(
                        "STUDENT_ABSENCE_INCIDENT".equals(notification.getEntityType())
                                ? notification.getEntityId()
                                : null
                )
                // =================================================
                // CREATED
                // =================================================

                .createdAt(
                        notification.getCreatedAt()
                )

                .build();
    }

    // =====================================================
// CREATE EMPLOYEE NOTIFICATION
// =====================================================

    public void notifyEmployee(
            Employee employee,
            StudentApplication student,
            Batch batch,
            String title,
            String message,
            NotificationType notificationType
    ) {

        if (employee == null) {
            return;
        }

        LeadNotification notification =
                LeadNotification.builder()
                        .employee(employee)

                        .student(student)
                        .batch(batch)
                        .lead(null)
                        .followup(null)
                        .title(title)
                        .message(message)
                        .notificationType(notificationType)
                        .isRead(false)
                        .build();

        notificationRepository.save(notification);
    }


// =====================================================
// CREATE STUDENT ABSENCE NOTIFICATION (counsellor / admin)
// =====================================================

    public void notifyAbsenceEvent(
            Employee employee,
            StudentApplication student,
            Batch batch,
            String title,
            String message,
            NotificationType notificationType,
            String entityType,
            Long entityId
    ) {

        if (employee == null) {
            return;
        }

        LeadNotification notification =
                LeadNotification.builder()
                        .employee(employee)
                        .student(student)
                        .batch(batch)
                        .entityType(entityType)
                        .entityId(entityId)
                        .title(title)
                        .message(message)
                        .notificationType(notificationType)
                        .isRead(false)
                        .build();

        notificationRepository.save(notification);
    }


// =====================================================
// CREATE MULTIPLE EMPLOYEE NOTIFICATIONS
// =====================================================

    public void notifyEmployees(
            List<Employee> employees,
            StudentApplication student,
            Batch batch,
            String title,
            String message,
            NotificationType notificationType
    ) {

        if (employees == null || employees.isEmpty()) {
            return;
        }

        for (Employee employee : employees) {

            notifyEmployee(
                    employee,
                    student,
                    batch,
                    title,
                    message,
                    notificationType
            );
        }
    }




    private List<NotificationType> getTrainerNotificationTypes() {
        return List.of(
                NotificationType.MEETING_SCHEDULED,
                NotificationType.MEETING_REMINDER
        );
    }

    public void removeAssessmentRequiredNotificationIfBatchWeekCompleted(
            Long batchId,
            Integer assessmentWeek
    ) {
        if (batchId == null || assessmentWeek == null) {
            return;
        }

        // Keep the counsellor notification until every assessment meeting
        // scheduled for this batch and assessment week is completed.
        long totalMeetings = meetingRepository
                .countByBatchIdAndAssessmentWeekAndMeetingType(
                        batchId,
                        assessmentWeek,
                        MeetingType.BATCH_ASSESSMENT
                );

        if (totalMeetings == 0) {
            return;
        }

        long completedMeetings = meetingRepository
                .countByBatchIdAndAssessmentWeekAndMeetingTypeAndStatus(
                        batchId,
                        assessmentWeek,
                        MeetingType.BATCH_ASSESSMENT,
                        MeetingStatus.COMPLETED
                );

        if (completedMeetings < totalMeetings) {
            return;
        }

        notificationRepository.deleteAssessmentRequiredNotificationForBatchWeek(
                batchId,
                NotificationType.ASSESSMENT_REQUIRED,
                "Week " + assessmentWeek
        );
    }

//    added by shweta for sales

    @Transactional
    public void notifySalesCandidateAssigned(
            Employee salesEmployee,
            StudentApplication student
    ) {
        if (salesEmployee == null || student == null) {
            return;
        }

        String candidateName = salesFullName(student.getPerson());

        LeadNotification notification = LeadNotification.builder()
                .employee(salesEmployee)
                .title("New Candidate Assigned")
                .student(student)
                .message(
                        (candidateName == null ? "A candidate" : candidateName)
                                + " has been assigned to you. "
                                + "Please complete the marketing profile within 48 hours."
                )
                .notificationType(NotificationType.SALES_CANDIDATE_ASSIGNED)
                .isRead(false)
                .build();

        notificationRepository.save(notification);
    }


    // Added by Shweta - Sales profile pending escalation after 48 hours
    @Transactional
    public void notifySalesProfilePending(
            Employee teamLead,
            Employee salesEmployee,
            StudentApplication student,
            SalesStudentAssignment assignment
    ) {
        if (teamLead == null || student == null || assignment == null) {
            return;
        }

        boolean alreadyNotified =
                notificationRepository
                        .existsByEmployee_PersonIdAndNotificationTypeAndCreatedAtGreaterThanEqual(
                                teamLead.getPersonId(),
                                NotificationType.SALES_PROFILE_PENDING_ESCALATION,
                                assignment.getAssignedAt()
                        );

        if (alreadyNotified) {
            return;
        }

        String candidateName = salesFullName(student.getPerson());
        String salesEmployeeName = salesEmployee == null
                ? "the assigned Sales employee"
                : salesFullName(salesEmployee.getPerson());

        notificationRepository.save(
                LeadNotification.builder()
                        .employee(teamLead)
                        .title("Candidate Not Marketed Yet")
                        .student(student)
                        .message(
                                (candidateName == null ? "The candidate" : candidateName)
                                        + " has not been marketed for 48+ hours by "
                                        + (salesEmployeeName == null
                                        ? "the assigned Sales employee"
                                        : salesEmployeeName)
                                        + "."
                        )
                        .notificationType(
                                NotificationType.SALES_PROFILE_PENDING_ESCALATION
                        )
                        .isRead(false)
                        .build()
        );
    }

    // Added by Shweta - Sales interview reminder
    @Transactional
    public void notifySalesInterviewToday(
            Employee salesEmployee,
            StudentApplication student,
            SalesInterview interview
    ) {
        if (salesEmployee == null || student == null || interview == null
                || interview.getInterviewId() == null) {
            return;
        }

        boolean alreadyNotified =
                notificationRepository.existsByNotificationTypeAndInterviewId(
                        NotificationType.SALES_INTERVIEW_TODAY,
                        interview.getInterviewId()
                );

        if (alreadyNotified) {
            return;
        }

        String candidateName = salesFullName(student.getPerson());

        notificationRepository.save(
                LeadNotification.builder()
                        .employee(salesEmployee)
                        .interviewId(interview.getInterviewId())
                        .title("Interview Scheduled Today")

                        .message(
                                "Your interview with "
                                        + (candidateName == null
                                        ? "your candidate"
                                        : candidateName)
                                        + " is scheduled in approximately two hours."
                        )
                        .notificationType(NotificationType.SALES_INTERVIEW_TODAY)

                        .isRead(false)
                        .build()
        );
    }


    // Added by Shweta - Notify student when Sales interview is scheduled
    @Transactional
    public void notifyStudentInterviewScheduled(
            SalesInterview interview
    ) {
        if (interview == null
                || interview.getInterviewId() == null
                || interview.getStudent() == null
                || interview.getScheduledStart() == null
                || interview.getStatus()
                != com.lms_erp.sales.enums.SalesInterviewStatus.SCHEDULED) {
            return;
        }

        Long studentPersonId =
                interview.getStudent().getPersonId();

        StudentApplication student =
                studentApplicationRepository
                        .findByPersonPersonId(studentPersonId)
                        .orElse(null);

        if (student == null) {
            // Do not create a notification without a valid student recipient.
            // The scheduling workflow can still complete.
            return;
        }

        boolean alreadyNotified =
                notificationRepository.existsByNotificationTypeAndInterviewId(
                        NotificationType.SALES_INTERVIEW_SCHEDULED,
                        interview.getInterviewId()
                );

        if (alreadyNotified) {
            return;
        }

        String companyName =
                interview.getClientCompanyName() == null
                        ? "the company"
                        : interview.getClientCompanyName();

        String roundName =
                interview.getRoundType() == null
                        ? "Interview"
                        : interview.getRoundType().name()
                        .replace("_", " ");

        String interviewMode =
                interview.getInterviewMode() == null
                        ? "To be confirmed"
                        : interview.getInterviewMode().name()
                        .replace("_", " ");

        String message =
                "Your " + roundName
                        + " with " + companyName
                        + " has been scheduled for "
                        + interview.getScheduledStart()
                        + ". Interview mode: " + interviewMode;

        notificationRepository.save(
                LeadNotification.builder()
                        .student(student)
                        .interviewId(interview.getInterviewId())
                        .title("New Interview Scheduled")
                        .message(message)
                        .notificationType(
                                NotificationType.SALES_INTERVIEW_SCHEDULED
                        )
                        .isRead(false)
                        .build()
        );
    }


    // Added by Shweta - Resolve profile notifications after profile creation
    @Transactional
    public void resolveSalesProfileNotifications(Long studentPersonId) {
        if (studentPersonId == null) {
            return;
        }

        notificationRepository.markSalesProfileNotificationsRead(
                studentPersonId,
                List.of(
                        NotificationType.SALES_CANDIDATE_ASSIGNED,
                        NotificationType.SALES_PROFILE_PENDING_ESCALATION
                )
        );
    }

    // Added by Shweta - Sales candidate display name
    private String salesFullName(Person person) {
        if (person == null) {
            return null;
        }

        return java.util.stream.Stream.of(
                        person.getFirstName(),
                        person.getMiddleName(),
                        person.getLastName()
                )
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(" "));
    }

    // Added by Shweta - Clear reminder for completed or cancelled interview
    @Transactional
    public void resolveSalesInterviewNotification(Long interviewId) {
        if (interviewId == null) {
            return;
        }

        notificationRepository.deleteByInterviewIdAndNotificationType(
                interviewId,
                NotificationType.SALES_INTERVIEW_TODAY
        );
    }

    // Added by Shweta - Notify Sales employee about pending interview feedback
    @Transactional
    public void notifySalesFeedbackPending(
            Employee salesEmployee,
            StudentApplication student,
            SalesInterview interview
    ) {
        if (salesEmployee == null || student == null || interview == null
                || interview.getInterviewId() == null) {
            return;
        }

        boolean alreadyNotified =
                notificationRepository.existsByNotificationTypeAndInterviewId(
                        NotificationType.SALES_FEEDBACK_PENDING,
                        interview.getInterviewId()
                );

        if (alreadyNotified) {
            return;
        }

        String candidateName = salesFullName(student.getPerson());

        notificationRepository.save(
                LeadNotification.builder()
                        .employee(salesEmployee)
                        .interviewId(interview.getInterviewId())
                        .title("Interview Feedback Pending")
                        .message(
                                "Feedback for your interview with "
                                        + (candidateName == null
                                        ? "your candidate"
                                        : candidateName)
                                        + " at "
                                        + interview.getClientCompanyName()
                                        + " is still pending. Please update the "
                                        + "interview outcome and submit your feedback."
                        )
                        .notificationType(
                                NotificationType.SALES_FEEDBACK_PENDING
                        )
                        .isRead(false)
                        .build()
        );
    }

    // Added by Shweta - Clear pending feedback notification after submission
    @Transactional
    public void resolveSalesFeedbackNotification(Long interviewId) {
        if (interviewId == null) {
            return;
        }

        notificationRepository.deleteByInterviewIdAndNotificationType(
                interviewId,
                NotificationType.SALES_FEEDBACK_PENDING
        );
    }

    // Added by Shweta - Notify student two hours before interview
    @Transactional
    public void notifyStudentInterviewReminder(
            StudentApplication student,
            SalesInterview interview
    ) {
        if (student == null
                || interview == null
                || interview.getInterviewId() == null
                || interview.getScheduledStart() == null
                || interview.getStatus() != SalesInterviewStatus.SCHEDULED) {
            return;
        }

        boolean alreadyNotified =
                notificationRepository.existsByNotificationTypeAndInterviewId(
                        NotificationType.SALES_STUDENT_INTERVIEW_REMINDER,
                        interview.getInterviewId()
                );

        if (alreadyNotified) {
            return;
        }

        String roundType = interview.getRoundType() == null
                ? "Interview"
                : interview.getRoundType().name().replace('_', ' ');

        notificationRepository.save(
                LeadNotification.builder()
                        .student(student)
                        .interviewId(interview.getInterviewId())
                        .title("Interview Reminder")
                        .message(
                                "Your " + roundType
                                        + " with " + interview.getClientCompanyName()
                                        + " is scheduled in approximately two hours."
                        )
                        .notificationType(
                                NotificationType.SALES_STUDENT_INTERVIEW_REMINDER
                        )
                        .isRead(false)
                        .build()
        );
    }

    // Added by Shweta - Notify Team Leads when a Sales slot release is requested
    @Transactional
    public void notifySalesSlotReleaseRequested(
            SalesInterviewSlotHold hold
    ) {
        if (hold == null || hold.getSalesInterviewSlotHoldId() == null) {
            return;
        }

        List<Employee> teamLeads = employeeRepository.findActiveTeamLeads();

        if (teamLeads.isEmpty()) {
            return;
        }

        String salesEmployeeName = salesFullName(hold.getSalesPerson());
        String candidateName = salesFullName(hold.getStudent());

        DateTimeFormatter dateFormatter =
                DateTimeFormatter.ofPattern("dd MMM yyyy");

        DateTimeFormatter timeFormatter =
                DateTimeFormatter.ofPattern("hh:mm a");

        String slotDate = hold.getSlotStart() == null
                ? "Date not available"
                : hold.getSlotStart().format(dateFormatter);

        String startTime = hold.getSlotStart() == null
                ? "--"
                : hold.getSlotStart().format(timeFormatter);

        String endTime = hold.getSlotEnd() == null
                ? "--"
                : hold.getSlotEnd().format(timeFormatter);

        String message =
                (salesEmployeeName == null ? "A Sales employee" : salesEmployeeName)
                        + " has requested the release of a held interview slot for "
                        + (candidateName == null ? "a candidate" : candidateName)
                        + " with "
                        + hold.getClient().getSalesClientName()
                        + ". Slot: "
                        + slotDate
                        + ", "
                        + startTime
                        + " - "
                        + endTime
                        + ". Reason: "
                        + hold.getReleaseRequestReason()
                        + ". Please review the request in Interview Scheduler.";

        for (Employee teamLead : teamLeads) {
            var existing = notificationRepository
                    .findByEmployee_PersonIdAndSalesSlotHoldIdAndNotificationType(
                            teamLead.getPersonId(),
                            hold.getSalesInterviewSlotHoldId(),
                            NotificationType.SALES_SLOT_RELEASE_REQUESTED
                    );

            LeadNotification notification = existing.orElseGet(
                    () -> LeadNotification.builder()
                            .employee(teamLead)
                            .salesSlotHoldId(hold.getSalesInterviewSlotHoldId())
                            .notificationType(
                                    NotificationType.SALES_SLOT_RELEASE_REQUESTED
                            )
                            .isRead(false)
                            .build()
            );

            notification.setTitle("Sales Slot Release Request");
            notification.setMessage(message);
            notification.setIsRead(false);

            notificationRepository.save(notification);
        }
    }

    // Added by Shweta - Remove slot-release notifications after the hold is released
    @Transactional
    public void resolveSalesSlotReleaseNotification(Long holdId) {
        if (holdId == null) {
            return;
        }

        notificationRepository.deleteBySalesSlotHoldIdAndNotificationType(
                holdId,
                NotificationType.SALES_SLOT_RELEASE_REQUESTED
        );
    }


    // Added by Shweta - 2026-10-24
// Save a lifecycle notification for an employee only.
    @Transactional
    public void notifySalesLifecycle(
            Employee recipient,
            StudentApplication candidate,
            SalesStudentAssignment assignment,
            NotificationType type,
            String title,
            String message
    ) {
        if (recipient == null
                || candidate == null
                || assignment == null) {
            throw new IllegalArgumentException(
                    "Lifecycle notification data is incomplete."
            );
        }

        Long assignmentId =
                assignment.getSalesStudentAssignmentId();

        if (assignmentId == null) {
            throw new IllegalStateException(
                    "Lifecycle assignment must be saved first."
            );
        }

        boolean exists = notificationRepository
                .existsBySalesStudentAssignmentIdAndEmployee_PersonIdAndNotificationType(
                        assignmentId,
                        recipient.getPersonId(),
                        type
                );

        if (exists) {
            return;
        }

        LeadNotification notification =
                LeadNotification.builder()
                        .employee(recipient)
                        .student(null)
                        .salesStudentAssignmentId(assignmentId)
                        .notificationType(type)
                        .title(title)
                        .message(message)
                        .isRead(false)
                        .build();

        notificationRepository.save(notification);
    }


    // Added by Shweta - 2026-10-24
// Route expiry notifications according to lifecycle phase.
    @Transactional
    public void notifySalesAssignmentExpired(
            SalesStudentAssignment assignment,
            StudentApplication candidate
    ) {
        if (assignment == null || candidate == null) {
            throw new IllegalArgumentException(
                    "Assignment and candidate are required."
            );
        }

        String candidateName =
                salesFullName(candidate.getPerson());

        if (candidateName == null || candidateName.isBlank()) {
            candidateName = "Candidate #" +
                    candidate.getPersonId();
        }

        switch (assignment.getLifecyclePhase()) {

            case INITIAL_90 -> {
                String title = "90-Day Sales Assignment Expired";

                String message = candidateName
                        + " has completed the initial 90-day "
                        + "Sales assignment without a confirmed offer. "
                        + "Team Lead must reassign the candidate.";

                // Team Leads receive actionable reassignment notification.
                for (Employee teamLead :
                        employeeRepository.findActiveTeamLeads()) {

                    notifySalesLifecycle(
                            teamLead,
                            candidate,
                            assignment,
                            NotificationType.SALES_INITIAL_90_EXPIRED,
                            title,
                            message
                    );
                }

                // Admin receives visibility of the expiry.
                for (Employee admin :
                        employeeRepository.findAllAdmins()) {

                    notifySalesLifecycle(
                            admin,
                            candidate,
                            assignment,
                            NotificationType.SALES_INITIAL_90_EXPIRED,
                            title,
                            message
                    );
                }
            }

            case RESHUFFLED_60 -> {
                for (Employee admin :
                        employeeRepository.findAllAdmins()) {

                    notifySalesLifecycle(
                            admin,
                            candidate,
                            assignment,
                            NotificationType.SALES_RESHUFFLE_60_EXPIRED,
                            "60-Day Sales Reassignment Expired",
                            candidateName
                                    + " completed the 60-day reassignment "
                                    + "without a confirmed offer. "
                                    + "Please mark inactive or restart "
                                    + "the Sales cycle."
                    );
                }
            }

            case ADMIN_RESTART_150 -> {
                for (Employee admin :
                        employeeRepository.findAllAdmins()) {

                    notifySalesLifecycle(
                            admin,
                            candidate,
                            assignment,
                            NotificationType.SALES_ADMIN_150_EXPIRED,
                            "150-Day Sales Cycle Expired",
                            candidateName
                                    + " completed the restarted 150-day "
                                    + "Sales cycle. Admin review is required."
                    );
                }
            }
        }
    }

    // Added by Shweta - 2026-10-24
// Resolve Admin expiry notifications after a successful lifecycle decision.
    @Transactional
    public void resolveAdminSalesLifecycleNotification(
            Long assignmentId
    ) {
        if (assignmentId == null) {
            throw new IllegalArgumentException(
                    "Assignment ID is required."
            );
        }

        notificationRepository.deleteResolvedSalesLifecycleNotifications(
                assignmentId,
                List.of(
                        NotificationType.SALES_RESHUFFLE_60_EXPIRED,
                        NotificationType.SALES_ADMIN_150_EXPIRED
                )
        );
    }
    // Added by Shweta - 2026-11-23
// Notify all Admins when a completed batch is ready for Sales handover.
    @Transactional
    public void notifyAdminsBatchReadyForSalesHandover(Batch batch) {

        if (batch == null || batch.getBatchId() == null) {
            return;
        }

        List<Employee> admins = employeeRepository.findAllAdmins();

        if (admins == null || admins.isEmpty()) {
            return;
        }

        for (Employee admin : admins) {

            if (admin == null) {
                continue;
            }

            boolean alreadyNotified =
                    notificationRepository
                            .existsByBatch_BatchIdAndEmployee_PersonIdAndNotificationType(
                                    batch.getBatchId(),
                                    admin.getPersonId(),
                                    NotificationType.BATCH_SALES_HANDOVER_REQUIRED
                            );

            if (alreadyNotified) {
                continue;
            }

            LeadNotification notification =
                    LeadNotification.builder()
                            .employee(admin)
                            .batch(batch)
                            .entityType("BATCH")
                            .entityId(batch.getBatchId())
                            .title("Batch Completed - Sales Handover Required")
                            .message(
                                    "Batch " + batch.getBatchName()
                                            + " (" + batch.getBatchCode() + ")"
                                            + " has completed. Please assign its eligible candidates"
                                            + " to a Sales Team Lead."
                            )
                            .notificationType(
                                    NotificationType.BATCH_SALES_HANDOVER_REQUIRED
                            )
                            .isRead(false)
                            .build();

            notificationRepository.save(notification);
        }
    }


    // Added by Shweta - 2026-11-23
// Resolve all Admin notifications after successful Sales handover.
    @Transactional
    public void resolveBatchSalesHandoverNotifications(Long batchId) {

        if (batchId == null) {
            return;
        }

        notificationRepository.deleteBatchSalesHandoverNotifications(
                batchId,
                NotificationType.BATCH_SALES_HANDOVER_REQUIRED
        );
    }

    private static final List<NotificationType> LEAD_STAGE_NOTIFICATION_TYPES = List.of(
            NotificationType.LEAD_ASSIGNED,
            NotificationType.LEAD_REASSIGNED,
            NotificationType.FOLLOWUP_PENDING,
            NotificationType.CALLBACK_DUE,
            NotificationType.CALLBACK_REMINDER,
            NotificationType.FOLLOWUP_ESCALATED
    );

    // Counsellor has booked the technical-screen (or any first) meeting.
    @Transactional
    public void resolveApplicationSubmittedNotification(Long studentPersonId) {
        if (studentPersonId == null) {
            return;
        }
        notificationRepository.deleteEmployeeApplicationNotifications(
                studentPersonId,
                List.of(NotificationType.APPLICATION_SUBMITTED)
        );
    }

    // Added by Srishti Nigam | 04-Dec-2026 - resolve Technical Assessment / Remark Approved notifications once remark submitted or meeting scheduled.
    // Counsellor has submitted the remark (task done) or booked the final-review meeting with Admin.
    // Also clears an unread "Remark Approved" notice, because scheduling is now done.
    @Transactional
    public void resolveTechnicalAssessmentCompletedNotification(Long studentPersonId) {
        if (studentPersonId == null) {
            return;
        }
        notificationRepository.deleteEmployeeApplicationNotifications(
                studentPersonId,
                List.of(
                        NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                        NotificationType.TECHNICAL_REMARK_APPROVED
                )
        );
    }

    // Added by Srishti Nigam | 04-Dec-2026 - new method - clears approval-required notification for both Admin and Team Lead.
    // Admin OR Team Lead has accepted / rejected the remark: the approval task is done for both of them.
    @Transactional
    public void resolveTechnicalRemarkApprovalNotifications(Long studentPersonId) {
        if (studentPersonId == null) {
            return;
        }
        notificationRepository.deleteEmployeeApplicationNotifications(
                studentPersonId,
                List.of(NotificationType.TECHNICAL_REMARK_APPROVAL_REQUIRED)
        );
    }

    // Meeting finished / cancelled: remove its notices for the given people only.
    @Transactional
    public void resolveScreeningMeetingNotifications(
            Long studentPersonId,
            Long... employeePersonIds
    ) {
        if (studentPersonId == null || employeePersonIds == null) {
            return;
        }
        for (Long employeePersonId : employeePersonIds) {
            if (employeePersonId != null) {
                notificationRepository.deleteScreeningMeetingNotificationsForEmployee(
                        studentPersonId,
                        employeePersonId
                );
            }
        }
    }

    // A cancelled meeting re-opens the counsellor's pending task so it is not lost.
    @Transactional
    public void reopenSchedulingNotification(
            Employee counsellor,
            StudentApplication student,
            NotificationType type,
            String studentName,
            String reason
    ) {
        if (counsellor == null || student == null || type == null) {
            return;
        }

        // Never stack duplicates of the same open task.
        notificationRepository.deleteEmployeeApplicationNotifications(
                student.getPersonId(),
                List.of(type)
        );

        notifyEmployee(
                counsellor,
                student,
                null,
                "Meeting Cancelled - Reschedule Required",
                "The meeting with " + (studentName == null ? "the candidate" : studentName)
                        + " was cancelled"
                        + (reason == null || reason.isBlank() ? "" : " (" + reason.trim() + ")")
                        + ". Please schedule a new meeting.",
                type
        );
    }

    // Candidate enrolled: the pipeline is finished, nothing may stay pending.
    @Transactional
    public void resolveApplicationLifecycleNotifications(Long studentPersonId) {
        if (studentPersonId == null) {
            return;
        }

        notificationRepository.deleteEmployeeApplicationNotifications(
                studentPersonId,
                List.of(
                        NotificationType.APPLICATION_SUBMITTED,
                        NotificationType.TECHNICAL_ASSESSMENT_COMPLETED
                )
        );

        notificationRepository.deleteScreeningMeetingNotificationsForStudent(
                studentPersonId
        );

        notificationRepository.deleteLeadStageNotifications(
                studentPersonId,
                LEAD_STAGE_NOTIFICATION_TYPES
        );
    }
}