package com.lms_erp.student.service.impl;

import com.lms_erp.batch.dto.AssessmentStudentResponse;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.repository.NotificationRepository;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.MeetingParticipantResponse;
import com.lms_erp.student.dto.MeetingRequest;
import com.lms_erp.student.dto.MeetingResponse;
import com.lms_erp.student.dto.StudentAssessmentResponse;
import com.lms_erp.student.entity.*;
import com.lms_erp.student.enums.*;
import com.lms_erp.student.repository.*;
import com.lms_erp.student.service.MeetingService;
import com.lms_erp.student.service.StudentAssessmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.lms_erp.student.dto.CancelMeetingRequest;

import java.time.LocalDateTime;
import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class MeetingServiceImpl implements MeetingService {
    private static final long MEETING_START_WINDOW_MINUTES = 15;
    private final StudentBatchRepository studentBatchRepository;
    private final MeetingRepository meetingRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final CurrentUserService currentUserService;
    private final PersonRepository personRepository;
    private final EmployeeRepository employeeRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    private final ScreeningSessionRepository screeningSessionRepository;
    private final ScreeningParameterRatingRepository screeningParameterRatingRepository;
    // Added by Srishti Nigam | 03-Dec-2026 - Prevent scheduling the next meeting before remark approval.
    private final ScreeningRemarkRepository screeningRemarkRepository;
    private final StudentAssessmentService studentAssessmentService;
    private final com.lms_erp.batch.service.AssessmentCounselorReassignmentService assessmentReassignmentService;
    @Override
    @Transactional(readOnly = true)
    public List<MeetingParticipantResponse> getParticipants(
            MeetingParticipantType type
    ) {

        if (type == null) {
            throw new IllegalArgumentException(
                    "Participant type is required"
            );
        }

        validateCounsellorAccess();

        return switch (type) {
            case ITA -> getItaParticipants();
            case EXTERNAL_TRAINER -> getExternalTrainerParticipants();
            case ADMIN -> getAdminParticipants();
        };
    }

    @Override
    @Transactional
    public MeetingResponse createMeeting(
            MeetingRequest request
    ) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Meeting request is required"
            );
        }

        Employee counselor = getCurrentCounsellor();

        Long counselorPersonId = counselor.getPersonId();

        StudentApplication application =
                validateStudent(
                        request.studentPersonId(),
                        counselorPersonId
                );

        Employee participant =
                validateParticipant(
                        request.participantType(),
                        request.participantPersonId()
                );

        if (
                meetingRepository
                        .existsByStudentPersonIdAndStatus(
                                request.studentPersonId(),
                                MeetingStatus.SCHEDULED
                        )
        ) {
            throw new IllegalArgumentException(
                    "A meeting is already scheduled for this student"
            );
        }

        validateSchedule(
                request,
                counselorPersonId
        );

        MeetingType meetingType =
                request.participantType() == MeetingParticipantType.ITA
                        ? MeetingType.TECHNICAL_SCREEN
                        : MeetingType.FINAL_REVIEW;

        validateMeetingWorkflow(
                request.studentPersonId(),
                meetingType
        );

        // Added by Srishti Nigam | 04-Dec-2026 - Admin scheduling fixed (no 'Technical Assessment must be completed first' error); gated only by approved remark.
        // Final Review (Admin) scheduling: normal scheduling, EXCEPT when a technical screening
        // has been completed for this student. Then the Counsellor's remark must be accepted
        // by Admin / Team Lead first (the UI hides the scheduling section until then).
        // If no technical screening was completed, scheduling works normally.
        if (meetingType == MeetingType.FINAL_REVIEW) {
            boolean technicalCompleted =
                    meetingRepository
                            .findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
                                    request.studentPersonId(),
                                    MeetingType.TECHNICAL_SCREEN
                            )
                            .map(m -> m.getStatus() == MeetingStatus.COMPLETED)
                            .orElse(false);

            if (technicalCompleted) {
                Long technicalMeetingId =
                        meetingRepository
                                .findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
                                        request.studentPersonId(),
                                        MeetingType.TECHNICAL_SCREEN
                                )
                                .get()
                                .getMeetingId();

                String remarkStatus =
                        screeningRemarkRepository
                                .findByMeetingId(technicalMeetingId)
                                .map(r -> r.getApprovalStatus())
                                .orElse(null);

                if (remarkStatus == null) {
                    throw new IllegalStateException(
                            "Please complete the remark form first. Meeting can be scheduled after Admin / Team Lead accepts it."
                    );
                }
                if ("PENDING".equals(remarkStatus)) {
                    throw new IllegalStateException(
                            "Your remark is waiting for Admin / Team Lead approval. Meeting can be scheduled after it is accepted."
                    );
                }
                if ("REJECTED".equals(remarkStatus)) {
                    throw new IllegalStateException(
                            "Your remark was rejected. Meeting cannot be scheduled."
                    );
                }
            }
        }

        Meeting meeting = new Meeting();

        meeting.setStudentPersonId(
                request.studentPersonId()
        );

        meeting.setCounselorPersonId(
                counselorPersonId
        );

        meeting.setParticipantPersonId(
                participant.getPersonId()
        );

        meeting.setMeetingType(
                meetingType
        );

        meeting.setScheduledAt(
                request.scheduledAt()
        );

        meeting.setStatus(
                MeetingStatus.SCHEDULED
        );

        meeting.setCreatedAt(
                UtcDateTime.now()
        );

        Meeting savedMeeting =
                meetingRepository.save(meeting);

        notificationService.notifyEmployee(
                participant,
                application,
                null,
                "Meeting Scheduled",
                "A "
                        + (
                        meetingType == MeetingType.TECHNICAL_SCREEN
                                ? "technical screening"
                                : "final review"
                )
                        + " meeting with student "
                        + buildName(
                        personRepository.findById(
                                request.studentPersonId()
                        ).orElse(null)
                )
                        + " has been scheduled for "
                        + request.scheduledAt(),
                NotificationType.MEETING_SCHEDULED
        );

        // Added by Srishti Nigam - 26 Nov 2026 - when ADMIN is selected (Final Review), Counsellor Team Leads
        // also get the same "Meeting Scheduled" notification as the Admin.
        if (request.participantType() == MeetingParticipantType.ADMIN) {
            String studentName =
                    buildName(
                            personRepository.findById(
                                    request.studentPersonId()
                            ).orElse(null)
                    );

            for (Employee teamLead :
                    employeeRepository.findAllCounsellorTeamLeads()) {

                if (teamLead.getPersonId() == null
                        || teamLead.getPersonId().equals(counselorPersonId)
                        || teamLead.getPersonId().equals(
                        participant.getPersonId())) {
                    continue;
                }

                notificationService.notifyEmployee(
                        teamLead,
                        application,
                        null,
                        "Meeting Scheduled",
                        "A final review meeting with student "
                                + studentName
                                + " has been scheduled for "
                                + request.scheduledAt(),
                        NotificationType.MEETING_SCHEDULED
                );
            }
        }
        notificationService.resolveApplicationSubmittedNotification(
                request.studentPersonId()
        );

        if (meetingType == MeetingType.FINAL_REVIEW) {
            notificationService.resolveTechnicalAssessmentCompletedNotification(
                    request.studentPersonId()
            );
        }

        return toResponse(savedMeeting);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MeetingResponse> getMyMeetings() {

        Long personId =
                currentUserService.getCurrentPersonId();

        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        return loadMyMeetings(personId, null)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Added by Srishti Nigam - 26 Nov 2026 - my meetings + (for Team Lead) all Final Review meetings with Admin
    private List<Meeting> loadMyMeetings(
            Long personId,
            MeetingStatus status
    ) {
        List<Meeting> own =
                status == null
                        ? meetingRepository.findMyMeetings(personId)
                        : meetingRepository.findMyMeetingsByStatus(
                        personId,
                        status
                );

        if (!(currentUserService.isCounsellorTeamLead() || currentUserService.hasAdminAccess())) {
            return own;
        }

        java.util.Map<Long, Meeting> merged =
                new java.util.LinkedHashMap<>();

        own.forEach(m -> merged.put(m.getMeetingId(), m));

        // Added by Srishti Nigam | 03-Dec-2026 - Admin / Team Lead approval worklist includes completed technical screenings.
        meetingRepository.findByMeetingTypeOrderByScheduledAtAsc(MeetingType.FINAL_REVIEW)
                .stream().filter(m -> status == null || m.getStatus() == status)
                .forEach(m -> merged.putIfAbsent(m.getMeetingId(), m));
        meetingRepository.findByMeetingTypeOrderByScheduledAtAsc(MeetingType.TECHNICAL_SCREEN)
                .stream().filter(m -> m.getStatus() == MeetingStatus.COMPLETED)
                .filter(m -> status == null || m.getStatus() == status)
                .forEach(m -> merged.putIfAbsent(m.getMeetingId(), m));

        return merged.values()
                .stream()
                .sorted(java.util.Comparator.comparing(
                        Meeting::getScheduledAt,
                        java.util.Comparator.nullsLast(
                                java.util.Comparator.naturalOrder()
                        )
                ))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MeetingResponse> getMyMeetings(
            MeetingStatus status
    ) {

        Long personId =
                currentUserService.getCurrentPersonId();

        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        return loadMyMeetings(personId, status)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MeetingResponse getMeeting(
            Long meetingId
    ) {

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        Meeting meeting =
                meetingRepository.findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        Long personId =
                currentUserService.getCurrentPersonId();

        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        boolean authorized =
                personId.equals(
                        meeting.getParticipantPersonId()
                )
                        ||
                        personId.equals(
                                meeting.getCounselorPersonId()
                        )
                        ||
                        personId.equals(
                                meeting.getStudentPersonId()
                        )
                        // Added by Srishti Nigam - 26 Nov 2026 - Team Lead may view Final Review (Admin) meetings
                        || (currentUserService.isCounsellorTeamLead()
                        && (meeting.getMeetingType() == MeetingType.FINAL_REVIEW
                        || meeting.getMeetingType() == MeetingType.TECHNICAL_SCREEN))
                        || currentUserService.hasAdminAccess();

        if (!authorized) {
            throw new IllegalArgumentException(
                    "You are not authorized to view this meeting"
            );
        }

        return toResponse(meeting);
    }

    @Override
    @Transactional
    public MeetingResponse updateStatus(
            Long meetingId,
            MeetingStatus status
    ) {

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        if (status == null) {
            throw new IllegalArgumentException(
                    "Meeting status is required"
            );
        }

        Meeting meeting =
                meetingRepository.findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        Long personId =
                currentUserService.getCurrentPersonId();

        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        boolean authorized =
                personId.equals(
                        meeting.getParticipantPersonId()
                )
                        ||
                        personId.equals(
                                meeting.getCounselorPersonId()
                        );

        if (!authorized) {
            throw new IllegalArgumentException(
                    "You are not authorized to update this meeting"
            );
        }
        if (
                meeting.getMeetingType() == MeetingType.TECHNICAL_SCREEN
                        || meeting.getMeetingType() == MeetingType.FINAL_REVIEW
        ) {
            throw new IllegalArgumentException(
                    "This meeting status is managed by its dedicated workflow. "
                            + "Use the meeting start, submit or cancel action."
            );
        }

        meeting.setStatus(status);

        return toResponse(
                meetingRepository.save(meeting)
        );
    }

    // Added by Shweta - 2026-11-30
    @Override
    @Transactional
    public MeetingResponse cancelMeeting(
            Long meetingId,
            CancelMeetingRequest request
    ) {

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        if (request == null
                || request.reason() == null
                || request.reason().isBlank()) {
            throw new IllegalArgumentException(
                    "Cancellation reason is required"
            );
        }

        String cancellationReason = request.reason().trim();

        if (cancellationReason.length() > 500) {
            throw new IllegalArgumentException(
                    "Cancellation reason cannot exceed 500 characters"
            );
        }

        Meeting meeting =
                meetingRepository.findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        // Only these two meeting types support this cancellation workflow.
        boolean supportedMeetingType =
                meeting.getMeetingType() == MeetingType.TECHNICAL_SCREEN
                        || meeting.getMeetingType() == MeetingType.FINAL_REVIEW;

        if (!supportedMeetingType) {
            throw new IllegalArgumentException(
                    "Cancellation is not supported for this meeting type"
            );
        }

        Long currentPersonId =
                currentUserService.getCurrentPersonId();

        if (currentPersonId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        // The assigned participant can cancel their own meeting.
        boolean isAssignedParticipant =
                currentPersonId.equals(
                        meeting.getParticipantPersonId()
                );

        // The counsellor who scheduled the meeting can also cancel it.
        // COUNSELLOR_TEAM_LEAD is covered by CurrentUserService.hasRole().
        boolean isSchedulingCounsellor =
                currentPersonId.equals(
                        meeting.getCounselorPersonId()
                )
                        && currentUserService.hasRole("COUNSELLOR");

        if (!isAssignedParticipant && !isSchedulingCounsellor) {
            throw new IllegalArgumentException(
                    "You are not authorized to cancel this meeting"
            );
        }

        // Only meetings that have not yet been completed can be cancelled.
        if (
                meeting.getStatus() != MeetingStatus.SCHEDULED
                        && meeting.getStatus() != MeetingStatus.IN_PROGRESS
        ) {
            throw new IllegalArgumentException(
                    "Only scheduled or in-progress meetings can be cancelled"
            );
        }

        // Reuse the existing database column.
        meeting.setRejectionReason(cancellationReason);

        meeting.setStatus(
                MeetingStatus.CANCELLED
        );


        Meeting savedMeeting =
                meetingRepository.save(meeting);

        // The meeting no longer exists: remove its notices (participant,
        // scheduling counsellor and, for Admin reviews, the Team Leads).
        Long studentId = meeting.getStudentPersonId();

        if (meeting.getMeetingType() == MeetingType.FINAL_REVIEW) {
            for (Employee teamLead :
                    employeeRepository.findAllCounsellorTeamLeads()) {
                notificationService.resolveScreeningMeetingNotifications(
                        studentId,
                        teamLead.getPersonId()
                );
            }
        }

        notificationService.resolveScreeningMeetingNotifications(
                studentId,
                meeting.getParticipantPersonId(),
                meeting.getCounselorPersonId()
        );

        // Re-open the counsellor's task so the candidate is not forgotten.
        StudentApplication cancelledFor =
                studentApplicationRepository
                        .findByPersonPersonId(studentId)
                        .orElse(null);

        Employee schedulingCounsellor =
                employeeRepository
                        .findByPersonId(meeting.getCounselorPersonId())
                        .orElse(null);

        if (cancelledFor != null && schedulingCounsellor != null) {
            notificationService.reopenSchedulingNotification(
                    schedulingCounsellor,
                    cancelledFor,
                    meeting.getMeetingType() == MeetingType.TECHNICAL_SCREEN
                            ? NotificationType.APPLICATION_SUBMITTED
                            : NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                    buildName(personRepository.findById(studentId).orElse(null)),
                    cancellationReason
            );
        }

        return toResponse(savedMeeting);

    }

    // =========================================================
    // EMPLOYEE CONVERSION ("Convert to Employee")
    // Reuses the meetings table, the same student / participant /
    // schedule validations and the existing notification service.
    // Status flow: SCHEDULED (pending Admin approval)
    //           -> ACCEPTED (approved) / REJECTED
    //           -> COMPLETED (employee created by Admin)
    // =========================================================
    @Override
    @Transactional
    public MeetingResponse scheduleEmployeeConversion(
            MeetingRequest request
    ) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Meeting request is required"
            );
        }

        if (request.participantType()
                != MeetingParticipantType.ADMIN) {
            throw new IllegalArgumentException(
                    "Employee conversion meetings can only be scheduled with an Admin"
            );
        }

        Employee counselor = getCurrentCounsellor();

        Long counselorPersonId = counselor.getPersonId();

        StudentApplication application =
                validateStudent(
                        request.studentPersonId(),
                        counselorPersonId
                );

        String stageName =
                application.getApplicationStage() != null
                        ? application.getApplicationStage()
                        .getApplicationStageName()
                        : null;

        // Added by Srishti Nigam - 26 Nov 2026 - Course Completed (and Graduated) students can also be converted,
        // not only students who are still in ENROLLED stage.
        if (stageName == null
                || !java.util.List.of(
                "ENROLLED",
                "COURSE_COMPLETED",
                "GRADUATED"
        ).contains(stageName.toUpperCase())) {
            throw new IllegalArgumentException(
                    "Only enrolled or course completed students can be converted to employees"
            );
        }

        if (employeeRepository.existsById(
                request.studentPersonId()
        )) {
            throw new IllegalArgumentException(
                    "This student is already an employee"
            );
        }

        Employee participant =
                validateParticipant(
                        request.participantType(),
                        request.participantPersonId()
                );

        // Same rule as the existing meeting flow.
        if (meetingRepository.existsByStudentPersonIdAndStatus(
                request.studentPersonId(),
                MeetingStatus.SCHEDULED
        )) {
            throw new IllegalArgumentException(
                    "A meeting is already scheduled for this student"
            );
        }

        if (meetingRepository
                .existsByStudentPersonIdAndMeetingTypeAndStatus(
                        request.studentPersonId(),
                        MeetingType.EMPLOYEE_CONVERSION,
                        MeetingStatus.ACCEPTED
                )) {
            throw new IllegalArgumentException(
                    "Employee conversion has already been approved for this student"
            );
        }

        // Same date/time + clash rules as the existing meeting flow.
        validateSchedule(
                request,
                counselorPersonId
        );

        Meeting meeting = new Meeting();

        meeting.setStudentPersonId(request.studentPersonId());
        meeting.setCounselorPersonId(counselorPersonId);
        meeting.setParticipantPersonId(participant.getPersonId());
        meeting.setMeetingType(MeetingType.EMPLOYEE_CONVERSION);
        meeting.setScheduledAt(request.scheduledAt());
        meeting.setMeetingMode(
                request.meetingMode() != null
                        ? request.meetingMode()
                        : MeetingMode.IN_PERSON
        );
        meeting.setStatus(MeetingStatus.SCHEDULED);
        meeting.setCreatedAt(UtcDateTime.now());

        Meeting savedMeeting = meetingRepository.save(meeting);



        notificationService.notifyEmployee(
                participant,
                application,
                null,
                "Employee Conversion Request",
                "Counsellor "
                        + getEmployeeName(counselor)
                        + " has requested to convert enrolled student "
                        + buildName(
                        personRepository.findById(
                                request.studentPersonId()
                        ).orElse(null)
                )
                        + " to an employee. Meeting scheduled for "
                        + request.scheduledAt()
                        + ". Please open the application to complete the employee enrollment.",
                NotificationType.MEETING_SCHEDULED
        );
        return toResponse(savedMeeting);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isEmployeeConversionApproved(
            Long studentPersonId
    ) {

        if (studentPersonId == null) {
            return false;
        }

        // Already an employee -> conversion is finished, never reopen it.
        if (employeeRepository.existsById(studentPersonId)) {
            return false;
        }

        // No approval step: an open conversion meeting
        // (SCHEDULED, or legacy ACCEPTED) allows the application
        // to be reopened in employee-only mode.
        return meetingRepository
                .existsByStudentPersonIdAndMeetingTypeAndStatus(
                        studentPersonId,
                        MeetingType.EMPLOYEE_CONVERSION,
                        MeetingStatus.SCHEDULED
                )
                || meetingRepository
                .existsByStudentPersonIdAndMeetingTypeAndStatus(
                        studentPersonId,
                        MeetingType.EMPLOYEE_CONVERSION,
                        MeetingStatus.ACCEPTED
                );
    }

    @Override
    @Transactional
    public void completeEmployeeConversion(
            Long studentPersonId
    ) {

        if (studentPersonId == null) {
            return;
        }

        // Added by Srishti Nigam - 24 Nov 2026 - Employee conversion is done, so remove the
        // Admin's "Employee Conversion Request" meeting-scheduling notification.
        notificationRepository.deleteEmployeeConversionRequestNotifications(
                studentPersonId,
                "Employee Conversion Request",
                NotificationType.MEETING_SCHEDULED
        );

        meetingRepository
                .findFirstByStudentPersonIdAndMeetingTypeAndStatusOrderByScheduledAtDesc(
                        studentPersonId,
                        MeetingType.EMPLOYEE_CONVERSION,
                        MeetingStatus.SCHEDULED
                )
                .or(() -> meetingRepository
                        .findFirstByStudentPersonIdAndMeetingTypeAndStatusOrderByScheduledAtDesc(
                                studentPersonId,
                                MeetingType.EMPLOYEE_CONVERSION,
                                MeetingStatus.ACCEPTED
                        ))
                .ifPresent(meeting -> {

                    meeting.setStatus(MeetingStatus.COMPLETED);
                    meeting.setCompletedAt(UtcDateTime.now());

                    meetingRepository.save(meeting);

                    // Added by Srishti Nigam - 26 Nov 2026 - The "Student Converted To Employee" notification to the
                    // counsellor is no longer created, so nothing is left in the bell
                    // after the conversion is completed.
                });

        // Added by Srishti Nigam - 26 Nov 2026 - Also clean any older "Student Converted To Employee" notification
        // of this student that was created before this change.
        notificationRepository.deleteEmployeeConversionRequestNotifications(
                studentPersonId,
                "Student Converted To Employee",
                NotificationType.MEETING_SCHEDULED
        );
    }

    @Override
    @Transactional(readOnly = true)
    public MeetingStatus getEmployeeConversionStatus(
            Long studentPersonId
    ) {

        if (studentPersonId == null) {
            return null;
        }

        // Priority order so a new pending request always wins over old ones.
        for (MeetingStatus status : List.of(
                MeetingStatus.SCHEDULED,
                MeetingStatus.ACCEPTED,
                MeetingStatus.COMPLETED,
                MeetingStatus.REJECTED
        )) {
            if (meetingRepository
                    .existsByStudentPersonIdAndMeetingTypeAndStatus(
                            studentPersonId,
                            MeetingType.EMPLOYEE_CONVERSION,
                            status
                    )) {
                return status;
            }
        }

        return null;
    }

    private Employee getCurrentCounsellor() {

        Employee counselor =
                currentUserService.getCurrentEmployee();

        if (counselor == null) {
            throw new IllegalArgumentException(
                    "Authenticated counsellor not found"
            );
        }

        if (!currentUserService.hasRole("COUNSELLOR")) {
            throw new IllegalArgumentException(
                    "Only counsellor can create meetings"
            );
        }

        return counselor;
    }

    private void validateCounsellorAccess() {

        if (!currentUserService.hasRole("COUNSELLOR")) {
            throw new IllegalArgumentException(
                    "Only counsellor can access meeting participants"
            );
        }
    }

    // Added by Shweta - 2026-11-28
    // ITA meetings are assigned to Project Coordinators.
    private List<MeetingParticipantResponse> getItaParticipants() {

        return employeeRepository
                .findAllProjectCoordinators()
                .stream()
                .map(Employee::getPerson)
                .filter(person -> person != null)
                .map(this::toParticipantResponse)
                .toList();
    }

    //    added by srishti
    private List<MeetingParticipantResponse> getExternalTrainerParticipants() {

        return employeeRepository
                .getExternalTrainerDropdown()
                .stream()
                .map(item -> new MeetingParticipantResponse(
                        item.getTrainerPersonId(),
                        item.getTrainerName()
                ))
                .toList();
    }

    private List<MeetingParticipantResponse> getAdminParticipants() {

        return employeeRepository
                .findAllAdmins()
                .stream()
                .map(Employee::getPerson)
                .filter(person -> person != null)
                .map(this::toParticipantResponse)
                .toList();
    }

    private MeetingParticipantResponse toParticipantResponse(Person person) {

        return new MeetingParticipantResponse(
                person.getPersonId(),
                buildName(person)
        );
    }

    private StudentApplication validateStudent(
            Long studentPersonId,
            Long counselorPersonId
    ) {

        if (studentPersonId == null) {
            throw new IllegalArgumentException(
                    "Student person id is required"
            );
        }

        if (counselorPersonId == null) {
            throw new IllegalArgumentException(
                    "Counsellor person id is required"
            );
        }

        StudentApplication application =
                studentApplicationRepository
                        .findById(studentPersonId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Student application not found"
                                )
                        );

        if (application.getCounselor() == null
                || application.getCounselor().getPersonId() == null
                || !counselorPersonId.equals(
                application.getCounselor().getPersonId()
        )) {

            throw new IllegalArgumentException(
                    "You are not authorized to schedule a meeting for this student"
            );
        }


        return application;
    }

    private Employee validateParticipant(
            MeetingParticipantType type,
            Long personId
    ) {

        if (personId == null) {
            throw new IllegalArgumentException(
                    "Participant person id is required"
            );
        }

        if (type == null) {
            throw new IllegalArgumentException(
                    "Participant type is required"
            );
        }

        Employee employee =
                employeeRepository
                        .findByPersonIdWithDetails(personId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Selected participant not found"
                                )
                        );

        if (employee.getDesignation() == null
                || employee.getDesignation().getRole() == null) {

            throw new IllegalArgumentException(
                    "Selected participant role is not configured"
            );
        }

        String roleName =
                employee.getDesignation()
                        .getRole()
                        .getRoleName();

        String expectedRole =
                switch (type) {
                    case ITA -> "PROJECT_COORDINATOR";
                    case EXTERNAL_TRAINER -> "EXTERNAL_TRAINER";
                    case ADMIN -> "ADMIN";
                };

        if (!expectedRole.equals(roleName)) {
            throw new IllegalArgumentException(
                    "Selected participant does not belong to "
                            // Added by Srishti Nigam - 2-12-26 - Show Project Coordinator instead of ITA in the message.
                            + (type == MeetingParticipantType.ITA
                            ? "Project Coordinator"
                            : type.name())
            );
        }

        // Added by Srishti Nigam - 2-12-26 - Role check is enough, designation-name check removed.

        return employee;
    }

    private void validateSchedule(
            MeetingRequest request,
            Long counselorPersonId
    ) {

        LocalDateTime scheduledAt =
                request.scheduledAt();

        if (scheduledAt == null) {
            throw new IllegalArgumentException(
                    "Meeting date and time is required"
            );
        }

        if (scheduledAt.isBefore(UtcDateTime.now())) {
            throw new IllegalArgumentException(
                    "Meeting date and time cannot be in the past"
            );
        }

        if (meetingRepository
                .existsByParticipantPersonIdAndScheduledAtAndStatus(
                        request.participantPersonId(),
                        scheduledAt,
                        MeetingStatus.SCHEDULED
                )) {

            throw new IllegalArgumentException(
                    "Selected participant already has a meeting at this time"
            );
        }

        if (meetingRepository
                .existsByCounselorPersonIdAndScheduledAtAndStatus(
                        counselorPersonId,
                        scheduledAt,
                        MeetingStatus.SCHEDULED
                )) {

            throw new IllegalArgumentException(
                    "You already have a meeting at this time"
            );
        }

        if (meetingRepository
                .existsByStudentPersonIdAndScheduledAtAndStatus(
                        request.studentPersonId(),
                        scheduledAt,
                        MeetingStatus.SCHEDULED
                )) {

            throw new IllegalArgumentException(
                    "Student already has a meeting at this time"
            );
        }
    }

    private void createMeetingNotifications(
            Meeting meeting,
            StudentApplication student,
            Employee counselor,
            Employee participant
    ) {

        Person studentPerson =
                personRepository
                        .findById(
                                meeting.getStudentPersonId()
                        )
                        .orElse(null);

        String studentName =
                buildName(studentPerson);

        String scheduledAt =
                meeting.getScheduledAt()
                        .toString()
                        .replace("T", " ");

        createNotification(
                participant,
                student,
                "Meeting Scheduled",
                "A meeting has been scheduled with student "
                        + studentName
                        + " on "
                        + scheduledAt
                        + ".",
                NotificationType.MEETING_SCHEDULED
        );

        if (!counselor.getPersonId()
                .equals(participant.getPersonId())) {

            createNotification(
                    counselor,
                    student,
                    "Meeting Scheduled",
                    "Meeting with "
                            + getEmployeeName(participant)
                            + " has been scheduled for student "
                            + studentName
                            + " on "
                            + scheduledAt
                            + ".",
                    NotificationType.MEETING_SCHEDULED
            );
        }

        if (student != null) {
            createStudentNotification(
                    student,
                    "Meeting Scheduled",
                    "Your meeting has been scheduled for "
                            + scheduledAt
                            + ".",
                    NotificationType.MEETING_SCHEDULED
            );
        }
    }

    private void createNotification(
            Employee employee,
            StudentApplication student,
            String title,
            String message,
            NotificationType type
    ) {

        if (employee == null) {
            return;
        }

        LeadNotification notification =
                LeadNotification.builder()
                        .employee(employee)
                        .student(student)
                        .lead(null)
                        .followup(null)
                        .title(title)
                        .message(message)
                        .notificationType(type)
                        .isRead(false)
                        .build();

        notificationRepository.save(notification);
    }

    private void createStudentNotification(
            StudentApplication student,
            String title,
            String message,
            NotificationType type
    ) {

        if (student == null) {
            return;
        }

        LeadNotification notification =
                LeadNotification.builder()
                        .employee(null)
                        .student(student)
                        .lead(null)
                        .followup(null)
                        .title(title)
                        .message(message)
                        .notificationType(type)
                        .isRead(false)
                        .build();

        notificationRepository.save(notification);
    }

    private String getEmployeeName(
            Employee employee
    ) {

        if (employee == null) {
            return "Participant";
        }

        return buildName(
                employee.getPerson()
        );
    }

    private MeetingResponse toResponse(
            Meeting meeting
    ) {

        Person student =
                personRepository
                        .findById(
                                meeting.getStudentPersonId()
                        )
                        .orElse(null);

        Person counselor =
                personRepository
                        .findById(
                                meeting.getCounselorPersonId()
                        )
                        .orElse(null);

        Person participant =
                personRepository
                        .findById(
                                meeting.getParticipantPersonId()
                        )
                        .orElse(null);

        Employee participantEmployee =
                employeeRepository
                        .findByPersonIdWithDetails(
                                meeting.getParticipantPersonId()
                        )
                        .orElse(null);

        String studentName = buildName(student);
        String counselorName = buildName(counselor);
        String participantName = buildName(participant);
        String participantRole = resolveParticipantRole(participantEmployee);

        return new MeetingResponse(

                // Assessment information
                meeting.getBatchId(),
                meeting.getAssessmentWeek(),

                // Meeting information
                meeting.getMeetingId(),

                // Student
                meeting.getStudentPersonId(),
                studentName,

                // Counsellor
                meeting.getCounselorPersonId(),
                counselorName,

                // Participant / External Examiner
                meeting.getParticipantPersonId(),
                participantName,
                participantRole,

                // Meeting
                meeting.getMeetingType(),
                meeting.getMeetingMode(),
                meeting.getScheduledAt(),
                meeting.getStartedAt(),
                meeting.getCompletedAt(),
                meeting.getStatus(),
                meeting.getCreatedAt(),
                meeting.getRejectionReason()
        );
    }

    private String resolveParticipantRole(
            Employee employee
    ) {

        if (employee == null
                || employee.getDesignation() == null
                || employee.getDesignation().getRole() == null) {

            return null;
        }

        return employee.getDesignation()
                .getRole()
                .getRoleName();
    }

    private String buildName(
            Person person
    ) {

        if (person == null) {
            return "N/A";
        }

        return Stream.of(
                        person.getFirstName(),
                        person.getMiddleName(),
                        person.getLastName()
                )
                .filter(value ->
                        value != null
                                && !value.isBlank()
                )
                .map(String::trim)
                .reduce(
                        (first, second) ->
                                first + " " + second
                )
                .orElse("N/A");
    }
    @Override
    @Transactional
    public MeetingResponse startMeeting(
            Long meetingId
    ) {
        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        Meeting meeting =
                meetingRepository.findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        Long personId =
                currentUserService.getCurrentPersonId();

        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        // Added by Srishti Nigam | 04-Dec-2026 - Final Review (Admin) meeting: the assigned Admin,
        // any Admin and the Counsellor Team Lead can all start it and open the application.
        boolean finalReviewReviewer =
                meeting.getMeetingType() == MeetingType.FINAL_REVIEW
                        && (currentUserService.hasAdminAccess()
                        || currentUserService.isCounsellorTeamLead());

        if (!personId.equals(
                meeting.getParticipantPersonId()
        ) && !finalReviewReviewer) {
            throw new IllegalArgumentException(
                    "Only the meeting participant can start this meeting"
            );
        }

        if (meeting.getMeetingType() == null) {
            throw new IllegalArgumentException(
                    "Meeting type is not configured"
            );
        }

        if (meeting.getScheduledAt() == null) {
            throw new IllegalArgumentException(
                    "Meeting scheduled time is not configured"
            );
        }

        if (meeting.getStatus() == MeetingStatus.COMPLETED) {
            throw new IllegalArgumentException(
                    "Completed meetings cannot be started"
            );
        }

        if (meeting.getStatus() == MeetingStatus.CANCELLED) {
            throw new IllegalArgumentException(
                    "Cancelled meetings cannot be started"
            );
        }

        if (meeting.getStatus() == MeetingStatus.SCHEDULED) {
            LocalDateTime now =
                    UtcDateTime.now();

            LocalDateTime startWindow =
                    meeting.getScheduledAt()
                            .minusMinutes(
                                    MEETING_START_WINDOW_MINUTES
                            );

            if (now.isBefore(startWindow)) {
                throw new IllegalArgumentException(
                        "Meeting can only be started 15 minutes before the scheduled time"
                );
            }

            meeting.setStatus(
                    MeetingStatus.IN_PROGRESS
            );

            meeting.setStartedAt(
                    now
            );
        }

        if (meeting.getMeetingType() == MeetingType.FINAL_REVIEW) {
            screeningSessionRepository
                    .findByMeetingId(
                            meeting.getMeetingId()
                    )
                    .orElseGet(() -> {
                        ScreeningSession session =
                                new ScreeningSession();

                        session.setMeetingId(
                                meeting.getMeetingId()
                        );

                        session.setPersonId(
                                meeting.getStudentPersonId()
                        );

                        session.setStatus(
                                ScreeningSessionStatus.IN_PROGRESS
                        );

                        return screeningSessionRepository.save(
                                session
                        );
                    });
        }

        return toResponse(
                meetingRepository.save(meeting)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isTechnicalAssessmentCompleted(
            Long studentPersonId
    ) {

        if (studentPersonId == null) {
            return false;
        }

        return meetingRepository
                .findFirstByStudentPersonIdAndMeetingTypeAndStatusOrderByScheduledAtDesc(
                        studentPersonId,
                        MeetingType.TECHNICAL_SCREEN,
                        MeetingStatus.COMPLETED
                )
                .flatMap(meeting ->
                        screeningSessionRepository
                                .findByMeetingId(meeting.getMeetingId())
                )
                .map(session ->
                        session.getStatus()
                                == ScreeningSessionStatus.COMPLETED
                )
                .orElse(false);
    }
    @Override
    @Transactional(readOnly = true)
    public boolean isCounsellorCommunicationCompleted(
            Long studentPersonId
    ) {
        if (studentPersonId == null) {
            return false;
        }

        ScreeningSession session =
                screeningSessionRepository
                        .findFirstByPersonIdAndMeetingIdIsNullOrderByScreeningSessionIdDesc(
                                studentPersonId
                        )
                        .orElse(null);

        if (session == null) {
            return false;
        }

        List<ScreeningParameterRating> ratings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                ScreeningStage.COMMUNICATION_REVIEW
                        );

        return session.getStatus()
                == ScreeningSessionStatus.COMPLETED
                && ratings.size()
                == CommunicationParameter.values().length;
    }

    private void validateMeetingWorkflow(
            Long studentPersonId,
            MeetingType meetingType
    ) {
        boolean technicalAssessmentCompleted =
                isTechnicalAssessmentCompleted(studentPersonId);

        boolean counsellorCommunicationCompleted =
                isCounsellorCommunicationCompleted(studentPersonId);

        boolean technicalMeetingInProgress =
                meetingRepository.existsByStudentPersonIdAndMeetingTypeAndStatus(
                        studentPersonId,
                        MeetingType.TECHNICAL_SCREEN,
                        MeetingStatus.IN_PROGRESS
                );

        boolean finalReviewCompleted =
                meetingRepository.existsByStudentPersonIdAndMeetingTypeAndStatus(
                        studentPersonId,
                        MeetingType.FINAL_REVIEW,
                        MeetingStatus.COMPLETED
                );

        boolean finalReviewInProgress =
                meetingRepository.existsByStudentPersonIdAndMeetingTypeAndStatus(
                        studentPersonId,
                        MeetingType.FINAL_REVIEW,
                        MeetingStatus.IN_PROGRESS
                );

        if (meetingType == MeetingType.TECHNICAL_SCREEN) {

            if (technicalAssessmentCompleted) {
                throw new IllegalArgumentException(
                        "Technical assessment has already been completed for this student"
                );
            }

            if (technicalMeetingInProgress) {
                throw new IllegalArgumentException(
                        "A technical screening is already in progress for this student"
                );
            }
            if (finalReviewCompleted || finalReviewInProgress) {
                throw new IllegalArgumentException(
                        "Admin review has already been completed or is in progress for this student"
                );
            }

            return;
        }

        if (meetingType == MeetingType.FINAL_REVIEW) {

            if (technicalMeetingInProgress) {
                throw new IllegalArgumentException(
                        "Technical screening is currently in progress"
                );
            }

            if (finalReviewCompleted || finalReviewInProgress) {
                throw new IllegalArgumentException(
                        "Admin review has already been completed or is in progress for this student"
                );
            }
        }
    }
    @Override
    @Transactional(readOnly = true)
    public boolean isFinalReviewCommunicationCompleted(
            Long studentPersonId
    ) {

        if (studentPersonId == null) {
            return false;
        }

        // Added by Shweta - 2026-11-30
        // Communication assessment completion is independent of meeting completion.
        // Meeting may remain IN_PROGRESS until successful enrollment.

        Optional<Meeting> finalReview =
                meetingRepository
                        .findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
                                studentPersonId,
                                MeetingType.FINAL_REVIEW
                        );

        if (finalReview.isEmpty()) {
            return false;
        }

        Meeting meeting = finalReview.get();

        // Only an active or already completed Final Review is eligible.
        if (meeting.getStatus() != MeetingStatus.IN_PROGRESS
                && meeting.getStatus() != MeetingStatus.COMPLETED) {
            return false;
        }

        Optional<ScreeningSession> session =
                screeningSessionRepository.findByMeetingId(
                        meeting.getMeetingId()
                );

        if (session.isEmpty()) {
            return false;
        }

        if (session.get().getStatus()
                != ScreeningSessionStatus.COMPLETED) {
            return false;
        }

        List<ScreeningParameterRating> ratings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.get().getScreeningSessionId(),
                                ScreeningStage.FINAL_REVIEW
                        );

        return ratings.size()
                == CommunicationParameter.values().length;
    }
    // Added by Shweta - 2026-11-30
// Final Review meeting is completed only after successful enrollment.
    @Override
    @Transactional
    public void completeFinalReviewMeeting(Long studentPersonId) {

        if (studentPersonId == null) {
            throw new IllegalArgumentException(
                    "Student person id is required"
            );
        }

        // First verify that the communication assessment is actually complete.
        if (!isFinalReviewCommunicationCompleted(studentPersonId)) {
            throw new IllegalStateException(
                    "Final Review communication assessment is not completed"
            );
        }

        Optional<Meeting> finalReview =
                meetingRepository
                        .findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
                                studentPersonId,
                                MeetingType.FINAL_REVIEW
                        );

        if (finalReview.isEmpty()) {
            throw new IllegalStateException(
                    "Final Review meeting not found"
            );
        }

        Meeting meeting = finalReview.get();

        // Idempotency: do not modify an already completed meeting.
        if (meeting.getStatus() == MeetingStatus.COMPLETED) {
            return;
        }

        if (meeting.getStatus() != MeetingStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "Final Review meeting is not in progress"
            );
        }

        meeting.setStatus(MeetingStatus.COMPLETED);
        meeting.setCompletedAt(UtcDateTime.now());

        meetingRepository.save(meeting);
    }
    @Override
    @Transactional(readOnly = true)
    public List<AssessmentStudentResponse> getBatchAssessmentStudents(
            Long batchId,
            Integer assessmentWeek
    ) {

        if (batchId == null) {
            throw new IllegalArgumentException(
                    "Batch id is required"
            );
        }

        if (assessmentWeek == null) {
            throw new IllegalArgumentException(
                    "Assessment week is required"
            );
        }

        validateCounsellorAccess();

        /*
         * TODO:
         * Use existing StudentBatchRepository to fetch students
         * belonging to this batch.
         *
         * We will map those students to the existing
         * AssessmentStudentResponse DTO.
         */

        return List.of();
    }
    @Override
    @Transactional
    public MeetingResponse scheduleBatchAssessment(
            MeetingRequest request,
            Long batchId,
            Integer assessmentWeek
    ) {

        /*
         * IMPORTANT: This method is specifically for BATCH_ASSESSMENT.
         *
         * The normal createMeeting() flow is used by the existing
         * counsellor meeting workflow and must not be changed.
         *
         * For an assessment:
         *   - the classroom trainer in batches.trainer_person_id is NOT
         *     the assessment participant;
         *   - participantPersonId is the selected EXTERNAL_TRAINER;
         *   - the meeting is always TEAMS;
         *   - the counsellor only schedules the assessment.
         *
         * Therefore we deliberately do NOT call validateStudent(...),
         * because that method checks counsellor ownership of the student's
         * application and that rule belongs to the normal meeting flow.
         */

        if (request == null) {
            throw new IllegalArgumentException(
                    "Meeting request is required"
            );
        }

        if (batchId == null) {
            throw new IllegalArgumentException(
                    "Batch id is required"
            );
        }

        if (assessmentWeek == null) {
            throw new IllegalArgumentException(
                    "Assessment week is required"
            );
        }

        Employee counsellor = getCurrentCounsellor();
        Long counsellorPersonId = counsellor.getPersonId();

        /*
         * Leave exception: if this assessment was reassigned, only the
         * Admin-assigned replacement may schedule it. No effect otherwise.
         */
        assessmentReassignmentService.validateSchedulingAccess(
                batchId,
                assessmentWeek,
                counsellorPersonId
        );

        /* Find the student application only for notification data. */
        StudentApplication application =
                validateAssessmentStudent(
                        request.studentPersonId()
                );

        /* Student must actually belong to the selected batch. */
        StudentBatch studentBatch =
                studentBatchRepository
                        .findByBatchBatchIdAndStudentApplicationPersonPersonId(
                                batchId,
                                request.studentPersonId()
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Student is not assigned to the selected batch"
                                )
                        );

        if (studentBatch.getBatch() == null
                || !batchId.equals(
                studentBatch.getBatch().getBatchId()
        )) {
            throw new IllegalArgumentException(
                    "Student does not belong to the selected batch"
            );
        }

        /* Assessment endpoint accepts assessment meetings only. */
        if (request.meetingType() != MeetingType.BATCH_ASSESSMENT) {
            throw new IllegalArgumentException(
                    "Invalid meeting type for batch assessment"
            );
        }

        /*
         * The selected participant MUST be an EXTERNAL_TRAINER.
         * This is independent of the batch's classroom trainer.
         */
        if (request.participantType()
                != MeetingParticipantType.EXTERNAL_TRAINER) {
            throw new IllegalArgumentException(
                    "Assessment participant must be an external trainer"
            );
        }

        Employee externalTrainer =
                validateParticipant(
                        MeetingParticipantType.EXTERNAL_TRAINER,
                        request.participantPersonId()
                );

        // Week 11/12 external assessments are conducted on Saturday/Sunday.
        // Counsellor schedules the meeting on Wednesday for that weekend slot.
        if ((assessmentWeek == 11 || assessmentWeek == 12)
                && request.scheduledAt() != null) {
            DayOfWeek assessmentDay = request.scheduledAt().getDayOfWeek();
            if (assessmentDay != DayOfWeek.SATURDAY
                    && assessmentDay != DayOfWeek.SUNDAY) {
                throw new IllegalArgumentException(
                        "Week " + assessmentWeek
                                + " External Trainer assessment must be scheduled for Saturday or Sunday."
                );
            }
        }

        /* Validate date/time and participant availability. */
        validateSchedule(
                request,
                counsellorPersonId
        );

        /* Prevent duplicate assessment scheduling. */
        if (meetingRepository
                .existsByStudentPersonIdAndBatchIdAndAssessmentWeekAndStatus(
                        request.studentPersonId(),
                        batchId,
                        assessmentWeek,
                        MeetingStatus.SCHEDULED
                )) {

            throw new IllegalArgumentException(
                    "Assessment is already scheduled for this student "
                            + "for assessment week "
                            + assessmentWeek
            );
        }

        Meeting meeting = new Meeting();

        meeting.setBatchId(batchId);
        meeting.setAssessmentWeek(assessmentWeek);
        meeting.setStudentPersonId(request.studentPersonId());
        meeting.setCounselorPersonId(counsellorPersonId);

        /* IMPORTANT: this is the EXTERNAL TRAINER person id. */
        meeting.setParticipantPersonId(
                externalTrainer.getPersonId()
        );

        meeting.setMeetingType(
                MeetingType.BATCH_ASSESSMENT
        );

        /* Assessment meetings are always Microsoft Teams. */
        meeting.setMeetingMode(MeetingMode.TEAMS);

        meeting.setScheduledAt(request.scheduledAt());
        meeting.setStatus(MeetingStatus.SCHEDULED);
        meeting.setCreatedAt(UtcDateTime.now());

        Meeting savedMeeting =
                meetingRepository.save(meeting);

        /*
         * Notify the selected external trainer.
         * The classroom trainer receives no assessment assignment.
         */
        notificationService.notifyEmployee(
                externalTrainer,
                application,
                null,
                "Assessment Scheduled",
                "An assessment has been scheduled for student "
                        + buildName(
                        personRepository
                                .findById(
                                        request.studentPersonId()
                                )
                                .orElse(null)
                )
                        + " for assessment week "
                        + assessmentWeek
                        + " on "
                        + request.scheduledAt(),
                NotificationType.MEETING_SCHEDULED
        );

        return toResponse(savedMeeting);
    }


    @Override
    @Transactional
    public MeetingResponse scheduleExternalTrainerAssessment(
            MeetingRequest request,
            Long batchId,
            Integer assessmentWeek
    ) {
        /*
         * Keep this endpoint as a compatibility entry point.
         * Both assessment endpoints must use the same external-trainer
         * workflow so they cannot diverge and reintroduce the old
         * counsellor/student authorization problem.
         */
        return scheduleBatchAssessment(
                request,
                batchId,
                assessmentWeek
        );
    }

    @Override
    @Transactional(readOnly = true)
    public void validateAssessmentSchedulingAccess(
            Long batchId,
            Integer assessmentWeek
    ) {
        Employee counsellor = getCurrentCounsellor();

        assessmentReassignmentService.validateSchedulingAccess(
                batchId,
                assessmentWeek,
                counsellor.getPersonId()
        );
    }

    private StudentApplication validateAssessmentStudent(
            Long studentPersonId
    ) {

        if (studentPersonId == null) {
            throw new IllegalArgumentException(
                    "Student person id is required"
            );
        }

        return studentApplicationRepository
                .findById(studentPersonId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Student application not found"
                        )
                );
    }

    @Override
    @Transactional(readOnly = true)
    public List<MeetingResponse> getTrainerAssessmentRequests() {

        Long participantPersonId =
                currentUserService.getCurrentPersonId();

        if (participantPersonId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        return meetingRepository
                .findByParticipantPersonIdAndMeetingTypeOrderByScheduledAtAsc(
                        participantPersonId,
                        MeetingType.BATCH_ASSESSMENT
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MeetingResponse> getAssignedAssessmentRequests() {
        return getTrainerAssessmentRequests();
    }

    @Override
    @Transactional
    public MeetingResponse respondToAssessment(
            Long meetingId,
            MeetingStatus status
    ) {

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        if (status == null) {
            throw new IllegalArgumentException(
                    "Assessment response status is required"
            );
        }

        if (status != MeetingStatus.ACCEPTED
                && status != MeetingStatus.REJECTED) {

            throw new IllegalArgumentException(
                    "Only ACCEPTED or REJECTED status is allowed"
            );
        }

        Meeting meeting =
                meetingRepository.findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        if (meeting.getMeetingType()
                != MeetingType.BATCH_ASSESSMENT) {

            throw new IllegalArgumentException(
                    "Only batch assessment requests can be accepted or rejected"
            );
        }

        Long currentPersonId =
                currentUserService.getCurrentPersonId();

        if (currentPersonId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        /*
         * Only the External Trainer assigned to this
         * assessment can accept/reject it.
         */
        if (!currentPersonId.equals(
                meeting.getParticipantPersonId()
        )) {

            throw new IllegalArgumentException(
                    "Only the assigned External Trainer can respond to this assessment"
            );
        }

        if (meeting.getStatus() != MeetingStatus.SCHEDULED) {

            throw new IllegalArgumentException(
                    "Only pending assessment requests can be accepted or rejected"
            );
        }

        meeting.setStatus(status);

        Meeting savedMeeting =
                meetingRepository.save(meeting);

        /*
         * Notify counsellor after External Trainer
         * accepts/rejects the assessment.
         */
        Employee counsellor =
                employeeRepository
                        .findByPersonIdWithDetails(
                                meeting.getCounselorPersonId()
                        )
                        .orElse(null);

        StudentApplication application =
                studentApplicationRepository
                        .findById(
                                meeting.getStudentPersonId()
                        )
                        .orElse(null);

        String studentName =
                buildName(
                        personRepository
                                .findById(
                                        meeting.getStudentPersonId()
                                )
                                .orElse(null)
                );

        // Added by Srishti Nigam - 26 Nov 2026 - No notification when the External Trainer ACCEPTS the
        // assessment request (the counsellor already knows). Only a REJECTED
        // request still notifies the counsellor, because action is needed.
        if (counsellor != null && status != MeetingStatus.ACCEPTED) {

            String responseText =
                    status == MeetingStatus.ACCEPTED
                            ? "accepted"
                            : "rejected";

            notificationService.notifyEmployee(
                    counsellor,
                    application,
                    null,
                    "Assessment Request "
                            + (status == MeetingStatus.ACCEPTED
                            ? "Accepted"
                            : "Rejected"),

                    "External Trainer has "
                            + responseText
                            + " the assessment request for student "
                            + studentName
                            + " scheduled for "
                            + meeting.getScheduledAt(),

                    NotificationType.MEETING_SCHEDULED
            );
        }
        return toResponse(savedMeeting);
    }
    @Override
    @Transactional
    public MeetingResponse startExternalTrainerAssessment(
            Long meetingId
    ) {

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        Meeting meeting =
                meetingRepository.findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        Long currentPersonId =
                currentUserService.getCurrentPersonId();

        if (currentPersonId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        if (!currentPersonId.equals(
                meeting.getParticipantPersonId()
        )) {
            throw new IllegalArgumentException(
                    "Only the assigned External Trainer can start this assessment"
            );
        }

        if (meeting.getMeetingType()
                != MeetingType.BATCH_ASSESSMENT) {

            throw new IllegalArgumentException(
                    "This meeting is not a batch assessment"
            );
        }

        if (meeting.getScheduledAt() == null) {
            throw new IllegalArgumentException(
                    "Assessment scheduled time is not configured"
            );
        }

        if (meeting.getStatus()
                != MeetingStatus.ACCEPTED) {

            throw new IllegalArgumentException(
                    "Assessment must be accepted before it can be started"
            );
        }

        LocalDateTime now =
                UtcDateTime.now();

        LocalDateTime startWindow =
                meeting.getScheduledAt()
                        .minusMinutes(15);

        if (now.isBefore(startWindow)) {

            throw new IllegalArgumentException(
                    "Assessment can only be started 15 minutes before the scheduled time"
            );
        }

        // ==========================================
        // INITIALIZE EXTERNAL TRAINER ASSESSMENT
        // ==========================================

        StudentAssessmentResponse assessment =
                studentAssessmentService.getOrCreateAssessment(
                        meeting.getBatchId(),
                        meeting.getStudentPersonId(),
                        meeting.getAssessmentWeek(),
                        "EXTERNAL_TRAINER",
                        currentPersonId
                );

        // ==========================================
        // START MEETING
        // ==========================================

        meeting.setStatus(
                MeetingStatus.IN_PROGRESS
        );

        meeting.setStartedAt(now);

        Meeting savedMeeting =
                meetingRepository.save(meeting);

        return toResponse(savedMeeting);
    }
}