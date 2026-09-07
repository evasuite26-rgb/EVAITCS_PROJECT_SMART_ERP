package com.lms_erp.student.controller;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.employee.service.EmployeeService;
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
import com.lms_erp.student.service.StudentApplicationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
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

        StudentApplication app = repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Application Not found"
                        )
                );


        // -----------------------------------------------------
        // Prevent duplicate enrollment
        // -----------------------------------------------------

        if (app.getApplicationStage() != null
                && "ENROLLED".equalsIgnoreCase(
                app.getApplicationStage()
                        .getApplicationStageName()
        )) {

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


        // =====================================================
        // STUDENT ENROLLMENT
        // =====================================================

        if ("STUDENT".equals(enrollmentType)) {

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
                    .findById(request.getBatchId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Batch Not Found"
                            )
                    );


            // -------------------------------------------------
            // Batch status validation
            // -------------------------------------------------

            if (batch.getBatchStatus() != null
                    && batch.getBatchStatus()
                    .getBatchStatusName() != null) {

                String batchStatusName =
                        batch.getBatchStatus()
                                .getBatchStatusName();

                if ("COMPLETED".equalsIgnoreCase(
                        batchStatusName
                )) {

                    throw new RuntimeException(
                            "Cannot assign student to completed batch"
                    );
                }

                if ("CANCELLED".equalsIgnoreCase(
                        batchStatusName
                )) {

                    throw new RuntimeException(
                            "Cannot assign student to cancelled batch"
                    );
                }
            }


            // -------------------------------------------------
            // Batch capacity validation
            // -------------------------------------------------

            int currentStr =
                    batch.getCurrentStrength() != null
                            ? batch.getCurrentStrength()
                            : 0;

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

            StudentBatch studentBatch =
                    new StudentBatch();

            studentBatch.setStudentApplication(app);
            studentBatch.setBatch(batch);
            studentBatch.setApplicationStage(enrolledStage);
            studentBatch.setRemarks(
                    "Assigned During Enrollment"
            );
            studentBatch.setAssignedDate(
                    LocalDateTime.now()
            );

            studentBatchRepository.save(studentBatch);


            // -------------------------------------------------
            // Update batch strength
            // -------------------------------------------------

            batch.setCurrentStrength(
                    currentStr + 1
            );

            batchRepository.save(batch);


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

            if (request.getEmployeeStatusId() == null) {

                throw new RuntimeException(
                        "Employee Status is required"
                );
            }


            // -------------------------------------------------
            // Create employee using EXISTING application person
            //
            // IMPORTANT:
            // Do NOT use normal createEmployee() here because
            // that method creates a new Person.
            // -------------------------------------------------

            employeeService.createEmployeeFromApplication(
                    app.getPersonId(),
                    request.getEmployeeCode(),
                    request.getJoiningDate(),
                    request.getDepartmentId(),
                    request.getDesignationId(),
                    request.getEmploymentType(),
                    request.getEmployeeStatusId(),
                    request.getWorkModeId(),
                    request.getShiftId(),
                    request.getLocationId(),
                    request.getProbationEndDate()
            );
        }


        // =====================================================
        // COMMON APPLICATION UPDATE
        // =====================================================

        // -----------------------------------------------------
        // Application stage → ENROLLED
        // -----------------------------------------------------

        app.setApplicationStage(enrolledStage);

        app.setAdmissionDate(
                LocalDate.now()
        );

        repository.save(app);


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
                    LocalDateTime.now()
            );

            invitationTokenRepository.save(
                    invitation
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


        app.setApplicationStage(stage);

        app.setRecheckReason(
                request.getRecheckReason()
        );

        repository.save(app);


        return "Sent for Recheck";
    }
}