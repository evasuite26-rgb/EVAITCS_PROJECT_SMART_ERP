package com.lms_erp.student.controller;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.service.EmployeeService;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.repository.LeadAssignmentRepository;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.service.HistoryActorResolver;
import com.lms_erp.student.dto.AdminApplicationListResponse;
import com.lms_erp.student.dto.EnrollStudentRequest;
import com.lms_erp.student.dto.RecheckRequest;
import com.lms_erp.student.dto.StudentApplicationResponse;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.invitation.ApplicationInvitationToken;
import com.lms_erp.student.invitation.ApplicationInvitationTokenRepository;
import com.lms_erp.student.invitation.InvitationStatus;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.service.AdminStudentApplicationService;
import com.lms_erp.student.service.MeetingService;
import com.lms_erp.student.service.StudentApplicationService;
import com.lms_erp.student.service.StudentStageHistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/admin/application")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminStudentApplicationController {

    private final StudentApplicationRepository repository;
    private final BatchRepository batchRepository;
    private final StudentBatchRepository studentBatchRepository;
    private final AdminStudentApplicationService adminStudentApplicationService;
    private final ApplicationStageRepository applicationStageRepository;
    private final ApplicationInvitationTokenRepository invitationTokenRepository;
    private final StudentApplicationService studentApplicationService;
    private final EmployeeService employeeService;
    private final MeetingService meetingService;
    private final LeadAssignmentRepository leadAssignmentRepository;
    private final NotificationService notificationService;
    private final StudentStageHistoryService studentStageHistoryService;
    private final HistoryActorResolver historyActorResolver;

    // =========================================================
    // 1. GET ALL APPLICATIONS
    // =========================================================

    @GetMapping("/all")
    public List<AdminApplicationListResponse> getAll() {

        return adminStudentApplicationService.getAllApplications();
    }


    // =========================================================
    // 2. GET SINGLE APPLICATION
    // =========================================================

    // Added by Srishti Nigam - 26 Nov 2026 - COUNSELLOR_TEAM_LEAD may also use the Full Registration Application / enroll flow along with ADMIN
    @PreAuthorize("hasAnyRole('ADMIN','MANAGEMENT','COUNSELLOR_TEAM_LEAD')")
    @GetMapping("/{id}")
    public StudentApplicationResponse getById(
            @PathVariable Long id
    ) {

        StudentApplication app = repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Application Not found"
                        )
                );

        return adminStudentApplicationService
                .getStudentProfile(app.getPersonId());
    }


    // =========================================================
    // 3. ENROLL STUDENT / EMPLOYEE
    // =========================================================

    // Added by Srishti Nigam - 26 Nov 2026 - COUNSELLOR_TEAM_LEAD may also use the Full Registration Application / enroll flow along with ADMIN
    @PreAuthorize("hasAnyRole('ADMIN','MANAGEMENT','COUNSELLOR_TEAM_LEAD')")
    @PutMapping("/enroll/{id}")
    @Transactional
    public String enroll(
            @PathVariable Long id,
            @RequestBody EnrollStudentRequest request
    ) {


        // -----------------------------------------------------
        // Validate enrollment type
        // -----------------------------------------------------

        if (request == null
                || request.getEnrollmentType() == null
                || request.getEnrollmentType().isBlank()) {

            throw new RuntimeException(
                    "Please Select Enrollment Type"
            );
        }

        String enrollmentType =
                request.getEnrollmentType()
                        .trim()
                        .toUpperCase();

        if (!"STUDENT".equals(enrollmentType)
                && !"EMPLOYEE".equals(enrollmentType)) {

            throw new RuntimeException(
                    "Invalid Enrollment Type"
            );
        }


        // -----------------------------------------------------
        // Find application
        // -----------------------------------------------------

        StudentApplication app =
                repository.findByPersonPersonIdForUpdate(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Application Not found"
                                )
                        );


        // -----------------------------------------------------
        // Prevent duplicate enrollment
        // -----------------------------------------------------

        // Added by Srishti Nigam - 26 Nov 2026 - COURSE_COMPLETED / GRADUATED students are also treated as
        // already enrolled, so an approved employee conversion works for them
        // and their stage is not moved back to ENROLLED.
        boolean alreadyEnrolled =
                app.getApplicationStage() != null
                        && java.util.List.of(
                        "ENROLLED",
                        "COURSE_COMPLETED",
                        "GRADUATED"
                ).contains(
                        app.getApplicationStage()
                                .getApplicationStageName()
                                .toUpperCase()
                );

        // "Convert to Employee": an already ENROLLED student whose
        // conversion request was approved by the Admin can still be
        // enrolled as an EMPLOYEE (employee record is created, the
        // application stage stays ENROLLED).
        boolean conversionEnrollment =
                alreadyEnrolled
                        && "EMPLOYEE".equals(enrollmentType)
                        && meetingService.isEmployeeConversionApproved(
                        app.getPersonId()
                );

        if (alreadyEnrolled && !conversionEnrollment) {

            throw new RuntimeException(
                    "Application Already Enrolled"
            );
        }


        // -----------------------------------------------------
        // Get ENROLLED application stage
        // -----------------------------------------------------

        ApplicationStageMaster enrolledStage =
                applicationStageRepository
                        .findByApplicationStageName("ENROLLED")
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "ENROLLED stage not found"
                                )
                        );

        StudentBatch savedStudentBatch = null;
        // =====================================================
        // STUDENT ENROLLMENT
        // =====================================================

        if ("STUDENT".equals(enrollmentType)) {

            boolean finalReviewCompleted =
                    meetingService.isFinalReviewCommunicationCompleted(
                            app.getPersonId()
                    );

            if (!finalReviewCompleted) {
                throw new RuntimeException(
                        "Admin final review and communication assessment must be completed before student enrollment"
                );
            }

            // -------------------------------------------------
            // Batch is required ONLY for student
            // -------------------------------------------------

            if (request.getBatchId() == null) {

                throw new RuntimeException(
                        "Please Select Batch"
                );
            }


            // -------------------------------------------------
            // Find batch
            // -------------------------------------------------

            Batch batch = batchRepository
                    .findByIdForUpdate(request.getBatchId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Batch Not Found"
                            )
                    );


            // -------------------------------------------------
            // Batch status validation
            // -------------------------------------------------


            if (batch.getBatchStatus() != null
                    && batch.getBatchStatus().getBatchStatusName() != null) {

                String batchStatusName =
                        batch.getBatchStatus()
                                .getBatchStatusName();

                if ("COMPLETED".equalsIgnoreCase(batchStatusName)) {
                    throw new RuntimeException(
                            "Cannot assign student to completed batch"
                    );
                }

                if ("CANCELLED".equalsIgnoreCase(batchStatusName)) {
                    throw new RuntimeException(
                            "Cannot assign student to cancelled batch"
                    );
                }
            }

            LocalDate today = UtcDateTime.now().toLocalDate();

            if (batch.getEndDate() != null
                    && today.isAfter(batch.getEndDate())) {

                throw new RuntimeException(
                        "Cannot assign student to completed batch"
                );
            }

            // -------------------------------------------------
            // Batch capacity validation
            // -------------------------------------------------

            int currentStr = Math.toIntExact(
                    studentBatchRepository.countCurrentlyEnrolledStudentsByBatchId(
                            batch.getBatchId()
                    )
            );

            if (currentStr >= batch.getMaxStudents()) {

                throw new RuntimeException(
                        "Batch Capacity Full"
                );
            }


            // -------------------------------------------------
            // Prevent student from being assigned twice
            // -------------------------------------------------

            if (studentBatchRepository
                    .existsByStudentApplicationPersonId(
                            app.getPersonId()
                    )) {

                throw new RuntimeException(
                        "Student already assigned to a batch"
                );
            }


            // -------------------------------------------------
            // Create StudentBatch
            // -------------------------------------------------
            StudentBatch studentBatch = new StudentBatch();

            studentBatch.setStudentApplication(app);
            studentBatch.setBatch(batch);
            studentBatch.setApplicationStage(enrolledStage);
            studentBatch.setRemarks("Assigned During Enrollment");
            studentBatch.setAssignedDate(UtcDateTime.now());

            savedStudentBatch = studentBatchRepository.save(studentBatch);

            // Added by Shweta - 2026-10-30
            studentStageHistoryService.recordStudentBatchChange(
                    savedStudentBatch,
                    null,
                    enrolledStage,
                    historyActorResolver.requireCurrentPerson(),
                    "USER",
                    "Student assigned to batch during enrollment"
            );
            // -------------------------------------------------
            // LEAD → STUDENT
            // -------------------------------------------------

            studentApplicationService.promoteToStudent(
                    app.getPersonId()
            );
        }


        // =====================================================
        // EMPLOYEE ENROLLMENT
        // =====================================================

        if ("EMPLOYEE".equals(enrollmentType)) {

            boolean finalReviewCompleted =
                    conversionEnrollment
                            || meetingService.isFinalReviewCommunicationCompleted(
                            app.getPersonId()
                    );

            if (!finalReviewCompleted) {
                throw new RuntimeException(
                        "Admin final review and communication assessment must be completed before employee enrollment"
                );
            }

            // -------------------------------------------------
            // Required employee fields
            // -------------------------------------------------

            if (request.getJoiningDate() == null) {

                throw new RuntimeException(
                        "Joining Date is required"
                );
            }

            if (request.getDepartmentId() == null) {

                throw new RuntimeException(
                        "Department is required"
                );
            }

            if (request.getDesignationId() == null) {

                throw new RuntimeException(
                        "Designation is required"
                );
            }

            if (request.getEmploymentType() == null
                    || request.getEmploymentType().isBlank()) {

                throw new RuntimeException(
                        "Employment Type is required"
                );
            }


            employeeService.createEmployeeFromApplication(
                    app.getPersonId(),
                    request.getEmployeeCode(),
                    request.getWorkEmail(),
                    request.getJoiningDate(),
                    request.getDepartmentId(),
                    request.getDesignationId(),
                    request.getEmploymentType(),
                    request.getEmployeeStatusId(),
                    request.getWorkModeId(),

                    request.getLocationId(),
                    request.getProbationEndDate()
            );

            // Close the approved conversion request and notify the counsellor.
            if (conversionEnrollment) {
                meetingService.completeEmployeeConversion(
                        app.getPersonId()
                );
            }
        }
        // -----------------------------------------------------
        // Application stage → ENROLLED
        // -----------------------------------------------------

        // Stage is unchanged for a conversion of an already enrolled student.
        if (!conversionEnrollment) {
            // Added by Shweta - 2026-10-30
            ApplicationStageMaster oldStage = app.getApplicationStage();

            studentStageHistoryService.recordApplicationChange(
                    app,
                    oldStage,
                    enrolledStage,
                    historyActorResolver.requireCurrentPerson(),
                    "USER",
                    "Application enrolled as " + enrollmentType
            );

            app.setApplicationStage(enrolledStage);
            app.setAdmissionDate(UtcDateTime.now().toLocalDate());

            repository.save(app);
        }

        // Added by Shweta - Notify assigned counsellor after candidate enrollment - 2026-10-23
        if ("STUDENT".equals(enrollmentType)) {

            leadAssignmentRepository
                    .findByLead_PersonIdAndIsActiveTrue(app.getPersonId())
                    .ifPresent(assignment -> {

                        String candidateName = app.getPerson() != null
                                ? app.getPerson().getFirstName()
                                : "Candidate";

                        notificationService.notifyEmployee(
                                assignment.getEmployee(),
                                app,
                                null,
                                "Candidate Selected",
                                candidateName
                                        + " has been selected and enrolled successfully.",
                                NotificationType.CANDIDATE_ENROLLED_COUNSELLOR
                        );
                    });
        }

        // Enrollment is the last step of the pipeline: whatever is still open for
        // this candidate (application, assessment, meeting, lead-stage notices) is
        // resolved here. Employee-conversion requests are left to their own flow.
        if (!conversionEnrollment) {
            notificationService.resolveApplicationLifecycleNotifications(
                    app.getPersonId()
            );
        }

        // -----------------------------------------------------
        // Accept invitation token
        // -----------------------------------------------------

        ApplicationInvitationToken invitation =
                invitationTokenRepository
                        .findByStudentApplication(app)
                        .orElse(null);

        if (invitation != null) {

            invitation.setStatus(
                    InvitationStatus.ACCEPTED
            );

            invitation.setAcceptedAt(
                    UtcDateTime.now()
            );

            invitationTokenRepository.save(
                    invitation
            );
        }
        if (!conversionEnrollment) {

            meetingService.completeFinalReviewMeeting(
                    app.getPersonId()
            );
        }

        // -----------------------------------------------------
        // Success
        // -----------------------------------------------------

        if ("EMPLOYEE".equals(enrollmentType)) {

            return "Employee Enrolled Successfully";
        }

        return "Student Enrolled Successfully";
    }


    // =========================================================
    // 4. SEND BACK / REJECT / RECHECK
    // =========================================================

    @PutMapping("/reject/{id}")
    @Transactional
    public String reject(
            @PathVariable Long id,
            @RequestBody RecheckRequest request
    ) {

        StudentApplication app =
                repository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Application Not found"
                                )
                        );


        ApplicationStageMaster stage =
                applicationStageRepository
                        .findByApplicationStageName(
                                "RECHECK_REQUIRED"
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Stage not found"
                                )
                        );


        // Added by Shweta - 2026-10-30
        ApplicationStageMaster oldStage = app.getApplicationStage();

        studentStageHistoryService.recordApplicationChange(
                app,
                oldStage,
                stage,
                historyActorResolver.requireCurrentPerson(),
                "USER",
                request.getRecheckReason()
        );

        app.setApplicationStage(stage);
        app.setRecheckReason(request.getRecheckReason());

        repository.save(app);


        return "Sent for Recheck";
    }
}