package com.lms_erp.trainer.service.impl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.service.StudentStageHistoryService;
import com.lms_erp.trainer.dto.*;
import com.lms_erp.trainer.entity.StudentDropRequest;
import com.lms_erp.trainer.entity.StudentDropStatus;
import com.lms_erp.trainer.repository.StudentDropRequestRepository;
import com.lms_erp.trainer.repository.StudentDropStatusRepository;
import com.lms_erp.trainer.service.TrainerDropRequestService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TrainerDropRequestServiceImpl
        implements TrainerDropRequestService {

    private final StudentDropRequestRepository dropRequestRepository;

    private final StudentStageHistoryService studentStageHistoryService;

    private final StudentDropStatusRepository dropStatusRepository;

    private final StudentBatchRepository studentBatchRepository;

    private final ApplicationStageRepository applicationStageRepository;

    private final StudentApplicationRepository studentApplicationRepository;

    private final EmployeeRepository employeeRepository;


    // =========================================================
    // TRAINER - CREATE DROP REQUEST
    // =========================================================
    @Override
    @Transactional
    public StudentDropRequestResponse createDropRequest(
            Long studentBatchId,
            Long trainerPersonId,
            DropStudentRequest request
    ) {

        if (studentBatchId == null || studentBatchId <= 0) {
            throw new RuntimeException(
                    "Invalid student batch ID: " + studentBatchId
            );
        }

        if (trainerPersonId == null || trainerPersonId <= 0) {
            throw new RuntimeException(
                    "Invalid trainer person ID: " + trainerPersonId
            );
        }

        if (request == null) {
            throw new RuntimeException(
                    "Drop request data is required"
            );
        }

        if (request.getDropReason() == null
                || request.getDropReason().isBlank()) {

            throw new RuntimeException(
                    "Drop reason is required"
            );
        }

        // -----------------------------------------------------
        // STUDENT BATCH
        // -----------------------------------------------------

        StudentBatch studentBatch =
                studentBatchRepository.findById(studentBatchId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Student batch not found: "
                                                + studentBatchId
                                )
                        );

        // -----------------------------------------------------
        // STUDENT APPLICATION
        // -----------------------------------------------------

        StudentApplication application =
                studentBatch.getStudentApplication();

        if (application == null) {
            throw new RuntimeException(
                    "Student application not found"
            );
        }

        // -----------------------------------------------------
        // ALREADY DROPPED / COMPLETED / PLACED (Application & Batch Stages)
        // -----------------------------------------------------

        // Added by Shweta - 2026-11-05
        // Validate both application and batch stages before drop request creation.

        String currentApplicationStage =
                application.getApplicationStage() != null
                        ? application.getApplicationStage()
                          .getApplicationStageName()
                        : null;

        String currentBatchStage =
                studentBatch.getApplicationStage() != null
                        ? studentBatch.getApplicationStage()
                          .getApplicationStageName()
                        : null;

        if ("DROPPED".equalsIgnoreCase(currentApplicationStage)
                || "COURSE_COMPLETED".equalsIgnoreCase(currentApplicationStage)
                || "GRADUATED".equalsIgnoreCase(currentApplicationStage)
                || "PLACED".equalsIgnoreCase(currentApplicationStage)

                || "DROPPED".equalsIgnoreCase(currentBatchStage)
                || "COURSE_COMPLETED".equalsIgnoreCase(currentBatchStage)
                || "GRADUATED".equalsIgnoreCase(currentBatchStage)
                || "PLACED".equalsIgnoreCase(currentBatchStage)

                || studentBatch.getCompletedDate() != null
                || studentBatch.getDroppedDate() != null) {

            throw new RuntimeException(
                    "Drop request cannot be created for a completed, placed or dropped student."
            );
        }

        // -----------------------------------------------------
        // TRAINER
        // -----------------------------------------------------

        Employee trainer =
                employeeRepository.findById(trainerPersonId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Trainer not found: "
                                                + trainerPersonId
                                )
                        );

        // -----------------------------------------------------
        // DUPLICATE ACTIVE REQUEST
        // -----------------------------------------------------

        if (dropRequestRepository
                .findActiveRequest(studentBatch)
                .isPresent()) {

            throw new RuntimeException(
                    "An active drop request already exists "
                            + "for this student."
            );
        }

        // -----------------------------------------------------
        // PENDING STATUS
        // -----------------------------------------------------

        StudentDropStatus pendingStatus =
                dropStatusRepository
                        .findByStatusName("PENDING")
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "PENDING status not found"
                                )
                        );

        // -----------------------------------------------------
        // CREATE REQUEST
        // -----------------------------------------------------

        StudentDropRequest dropRequest =
                StudentDropRequest.builder()
                        .studentBatch(studentBatch)
                        .requestedBy(trainer)
                        .dropStatus(pendingStatus)
                        .dropReason(request.getDropReason())
                        .recommendation(request.getRecommendation())
                        .build();

        StudentDropRequest saved =
                dropRequestRepository.save(dropRequest);

        return mapToResponse(saved);
    }

    // =========================================================
    // ADMIN - ASSIGN COUNSELLOR
    // =========================================================

    @Override
    @Transactional
    public StudentDropRequestResponse assignCounselor(
            Long dropRequestId,
            AssignCounselorRequest request,
            Long adminPersonId
    ) {

        if (dropRequestId == null || dropRequestId <= 0) {
            throw new RuntimeException(
                    "Invalid drop request ID: " + dropRequestId
            );
        }

        if (request == null
                || request.getCounselorPersonId() == null
                || request.getCounselorPersonId() <= 0) {

            throw new RuntimeException(
                    "Counselor Person ID is required"
            );
        }

        if (adminPersonId == null || adminPersonId <= 0) {
            throw new RuntimeException(
                    "Invalid admin person ID: " + adminPersonId
            );
        }

        // -----------------------------------------------------
        // DROP REQUEST
        // -----------------------------------------------------

        StudentDropRequest dropRequest =
                dropRequestRepository
                        .findByIdWithDetails(dropRequestId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Drop request not found: "
                                                + dropRequestId
                                )
                        );

        // -----------------------------------------------------
        // ONLY PENDING REQUEST CAN BE ASSIGNED
        // -----------------------------------------------------

        if (dropRequest.getDropStatus() == null
                || !"PENDING".equalsIgnoreCase(
                dropRequest.getDropStatus().getStatusName()
        )) {

            throw new RuntimeException(
                    "Only PENDING drop requests can be assigned."
            );
        }

        // -----------------------------------------------------
        // COUNSELLOR
        // -----------------------------------------------------

        Employee counselor =
                employeeRepository
                        .findById(
                                request.getCounselorPersonId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Counselor not found: "
                                                + request.getCounselorPersonId()
                                )
                        );

        // -----------------------------------------------------
        // COUNSELLOR ASSIGNED STATUS
        // -----------------------------------------------------

        StudentDropStatus assignedStatus =
                dropStatusRepository
                        .findByStatusName(
                                "COUNSELLOR_ASSIGNED"
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "COUNSELLOR_ASSIGNED "
                                                + "status not found"
                                )
                        );

        // -----------------------------------------------------
        // UPDATE REQUEST
        // -----------------------------------------------------

        dropRequest.setAssignedTo(counselor);

        dropRequest.setAssignedAt(
                UtcDateTime.now()
        );

        dropRequest.setDropStatus(
                assignedStatus
        );

        /*
         * IMPORTANT:
         *
         * reviewedBy is NOT updated here.
         *
         * Admin is only assigning the counsellor at this stage.
         * reviewedBy will contain the Admin who makes the final
         * approve/reject decision.
         */

        StudentDropRequest saved =
                dropRequestRepository.save(dropRequest);

        return mapToResponse(saved);
    }


    // =========================================================
    // COUNSELLOR - SUBMIT RECOMMENDATION
    // =========================================================

    @Override
    @Transactional
    public StudentDropRequestResponse submitRecommendation(
            Long dropRequestId,
            Long counselorPersonId,
            CounselorRecommendationRequest request
    ) {

        if (dropRequestId == null || dropRequestId <= 0) {
            throw new RuntimeException(
                    "Invalid drop request ID: " + dropRequestId
            );
        }

        if (counselorPersonId == null || counselorPersonId <= 0) {
            throw new RuntimeException(
                    "Invalid counselor person ID: "
                            + counselorPersonId
            );
        }

        if (request == null) {
            throw new RuntimeException(
                    "Counselor recommendation is required"
            );
        }

        // -----------------------------------------------------
        // DROP REQUEST
        // -----------------------------------------------------

        StudentDropRequest dropRequest =
                dropRequestRepository
                        .findByIdWithDetails(dropRequestId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Drop request not found: "
                                                + dropRequestId
                                )
                        );

        // -----------------------------------------------------
        // COUNSELLOR
        // -----------------------------------------------------

        Employee counselor =
                employeeRepository
                        .findById(counselorPersonId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Counselor not found: "
                                                + counselorPersonId
                                )
                        );

        // -----------------------------------------------------
        // VERIFY ASSIGNED COUNSELLOR
        // -----------------------------------------------------

        if (dropRequest.getAssignedTo() == null
                || dropRequest
                .getAssignedTo()
                .getPersonId() == null
                || !dropRequest
                .getAssignedTo()
                .getPersonId()
                .equals(counselorPersonId)) {

            throw new RuntimeException(
                    "This drop request is not assigned to you"
            );
        }

        // -----------------------------------------------------
        // ONLY COUNSELLOR ASSIGNED REQUEST
        // -----------------------------------------------------

        if (dropRequest.getDropStatus() == null
                || !"COUNSELLOR_ASSIGNED".equalsIgnoreCase(
                dropRequest.getDropStatus().getStatusName()
        )) {

            throw new RuntimeException(
                    "Only COUNSELLOR_ASSIGNED requests "
                            + "can receive a recommendation."
            );
        }

        // -----------------------------------------------------
        // VALIDATE COUNSELLOR REMARKS
        // -----------------------------------------------------

        if (request.getCounselorRemarks() == null
                || request.getCounselorRemarks().isBlank()) {

            throw new RuntimeException(
                    "Counselor remarks are required"
            );
        }

        if (request.getRecommendation() == null) {

            throw new RuntimeException(
                    "Recommendation is required"
            );
        }

        // -----------------------------------------------------
        // COUNSELLOR COMPLETED STATUS
        // -----------------------------------------------------

        StudentDropStatus completedStatus =
                dropStatusRepository
                        .findByStatusName(
                                "COUNSELLOR_COMPLETED"
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "COUNSELLOR_COMPLETED "
                                                + "status not found"
                                )
                        );

        // -----------------------------------------------------
        // UPDATE REQUEST
        // -----------------------------------------------------

        dropRequest.setRecommendation(
                request.getRecommendation()
        );

        /*
         * Current DB does not have a separate counselor_reason
         * column.
         *
         * Therefore reviewRemarks stores the counsellor's
         * actual reason / remarks at this stage.
         */
        dropRequest.setReviewRemarks(
                request.getCounselorRemarks()
        );

        dropRequest.setReviewedAt(
                UtcDateTime.now()
        );

        dropRequest.setDropStatus(
                completedStatus
        );

        StudentDropRequest saved =
                dropRequestRepository.save(dropRequest);

        return mapToResponse(saved);
    }


    // =========================================================
    // ADMIN - APPROVE / REJECT
    // =========================================================

    @Override
    @Transactional
    public StudentDropRequestResponse adminDecision(
            Long dropRequestId,
            Long adminPersonId,
            AdminDecisionRequest request
    ) {

        if (dropRequestId == null || dropRequestId <= 0) {
            throw new RuntimeException(
                    "Invalid drop request ID: " + dropRequestId
            );
        }

        if (adminPersonId == null || adminPersonId <= 0) {
            throw new RuntimeException(
                    "Invalid admin person ID: " + adminPersonId
            );
        }

        if (request == null) {
            throw new RuntimeException(
                    "Admin decision is required"
            );
        }

        if (request.getApproved() == null) {
            throw new RuntimeException(
                    "Approval decision is required"
            );
        }

        if (request.getDropStatusId() == null) {
            throw new RuntimeException(
                    "Drop status is required"
            );
        }

        if (request.getReviewRemarks() == null
                || request.getReviewRemarks().isBlank()) {

            throw new RuntimeException(
                    "Review remarks are required"
            );
        }

        // -----------------------------------------------------
        // DROP REQUEST
        // -----------------------------------------------------

        StudentDropRequest dropRequest =
                dropRequestRepository
                        .findByIdWithDetails(dropRequestId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Drop request not found: "
                                                + dropRequestId
                                )
                        );

        // -----------------------------------------------------
        // ADMIN
        // -----------------------------------------------------

        Employee admin =
                employeeRepository
                        .findById(adminPersonId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Admin not found: "
                                                + adminPersonId
                                )
                        );

        // -----------------------------------------------------
        // ONLY COUNSELLOR COMPLETED REQUEST CAN BE FINALIZED
        // -----------------------------------------------------

        if (dropRequest.getDropStatus() == null
                || !"COUNSELLOR_COMPLETED".equalsIgnoreCase(
                dropRequest.getDropStatus().getStatusName()
        )) {

            throw new RuntimeException(
                    "Only COUNSELLOR_COMPLETED requests "
                            + "can be finalized by Admin."
            );
        }

        // -----------------------------------------------------
        // GET FINAL STATUS
        // -----------------------------------------------------

        StudentDropStatus finalStatus =
                dropStatusRepository
                        .findById(request.getDropStatusId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Drop status not found: "
                                                + request.getDropStatusId()
                                )
                        );

        String finalStatusName =
                finalStatus.getStatusName();

        if (finalStatusName == null
                || finalStatusName.isBlank()) {

            throw new RuntimeException(
                    "Invalid drop status"
            );
        }

        // -----------------------------------------------------
        // VALIDATE STATUS AGAINST APPROVAL DECISION
        // -----------------------------------------------------

        if (Boolean.TRUE.equals(request.getApproved())
                && !"APPROVED".equalsIgnoreCase(finalStatusName)) {

            throw new RuntimeException(
                    "Approved decision must use APPROVED status."
            );
        }

        if (Boolean.FALSE.equals(request.getApproved())
                && !"REJECTED".equalsIgnoreCase(finalStatusName)) {

            throw new RuntimeException(
                    "Rejected decision must use REJECTED status."
            );
        }

        // -----------------------------------------------------
        // FINAL ADMIN REVIEWER
        // -----------------------------------------------------

        dropRequest.setReviewedBy(admin);

        /*
         * DO NOT overwrite reviewRemarks here.
         *
         * reviewRemarks currently contains the counsellor's
         * actual reason, because the existing DB does not have
         * a separate counselor_reason column.
         *
         * Admin's reviewRemarks is validated above but cannot
         * be separately persisted with the current schema.
         */

        dropRequest.setReviewedAt(
                UtcDateTime.now()
        );

        dropRequest.setDropStatus(
                finalStatus
        );

        // =====================================================
        // APPROVED
        // =====================================================

        if (Boolean.TRUE.equals(
                request.getApproved()
        )) {

            // -------------------------------------------------
            // DROPPED APPLICATION STAGE
            // -------------------------------------------------

            ApplicationStageMaster droppedStage =
                    applicationStageRepository
                            .findByApplicationStageName(
                                    "DROPPED"
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "DROPPED application "
                                                    + "stage not found"
                                    )
                            );

            // -------------------------------------------------
            // STUDENT BATCH
            // -------------------------------------------------

            StudentBatch studentBatch =
                    dropRequest.getStudentBatch();

            if (studentBatch == null) {
                throw new RuntimeException(
                        "Student batch not found"
                );
            }

            // -------------------------------------------------
            // STUDENT APPLICATION
            // -------------------------------------------------

            StudentApplication application =
                    studentBatch.getStudentApplication();

            if (application == null) {
                throw new RuntimeException(
                        "Student application not found"
                );
            }

            // Added by Shweta - 2026-11-05
// Revalidate current stages before final Admin approval.
            String currentApplicationStage =
                    application.getApplicationStage() != null
                            ? application.getApplicationStage()
                              .getApplicationStageName()
                            : null;

            String currentBatchStage =
                    studentBatch.getApplicationStage() != null
                            ? studentBatch.getApplicationStage()
                              .getApplicationStageName()
                            : null;

            if ("DROPPED".equalsIgnoreCase(currentApplicationStage)
                    || "COURSE_COMPLETED".equalsIgnoreCase(currentApplicationStage)
                || "GRADUATED".equalsIgnoreCase(currentApplicationStage)
                    || "PLACED".equalsIgnoreCase(currentApplicationStage)
                    || "DROPPED".equalsIgnoreCase(currentBatchStage)
                    || "COURSE_COMPLETED".equalsIgnoreCase(currentBatchStage)
                || "GRADUATED".equalsIgnoreCase(currentBatchStage)
                    || "PLACED".equalsIgnoreCase(currentBatchStage)
            ) {

                throw new RuntimeException(
                        "Drop request cannot be approved because the student "
                                + "is already in terminal stage. Application: "
                                + currentApplicationStage
                                + ", Batch: " + currentBatchStage
                );
            }

// Admin-approved drop updates both application and batch stages.

// 1. Capture previous stages
            ApplicationStageMaster oldApplicationStage =
                    application.getApplicationStage();

            ApplicationStageMaster oldBatchStage =
                    studentBatch.getApplicationStage();

// 2. Record application history
            studentStageHistoryService.recordApplicationChange(
                    application,
                    oldApplicationStage,
                    droppedStage,
                    admin.getPerson(),
                    "USER",
                    "Drop request approved by Admin."
            );

// 3. Record batch history
            studentStageHistoryService.recordStudentBatchChange(
                    studentBatch,
                    oldBatchStage,
                    droppedStage,
                    admin.getPerson(),
                    "USER",
                    "Drop request approved by Admin."
            );

// 4. Update both application stages
            application.setApplicationStage(droppedStage);

            studentBatch.setApplicationStage(droppedStage);

// 5. Update drop date
            studentBatch.setDroppedDate(
                    UtcDateTime.now().toLocalDate()
            );

// 6. Preserve counsellor's actual drop reason
            studentBatch.setDropReason(
                    dropRequest.getDropReason()
            );

// 7. Save both records
            studentApplicationRepository.save(application);

            studentBatchRepository.save(studentBatch);}
        // =====================================================
        // REJECTED
        // =====================================================

        /*
         * For REJECTED:
         *
         * Student remains enrolled.
         * No application stage change.
         * No dropped date.
         * No student batch drop reason update.
         */

        // -----------------------------------------------------
        // SAVE REQUEST
        // -----------------------------------------------------

        StudentDropRequest saved =
                dropRequestRepository.save(
                        dropRequest
                );

        return mapToResponse(saved);
    }


    // =========================================================
    // TRAINER - GET REQUESTS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<StudentDropRequestResponse> getTrainerRequests(
            Long trainerPersonId
    ) {

        if (trainerPersonId == null || trainerPersonId <= 0) {
            throw new RuntimeException(
                    "Invalid trainer person ID: "
                            + trainerPersonId
            );
        }

        List<StudentDropRequest> requests =
                dropRequestRepository
                        .findByRequestedByWithDetails(
                                trainerPersonId
                        );

        List<StudentDropRequestResponse> response =
                new ArrayList<>();

        for (StudentDropRequest request : requests) {
            response.add(
                    mapToResponse(request)
            );
        }

        return response;
    }


    // =========================================================
    // ADMIN - PENDING REQUESTS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<StudentDropRequestResponse> getPendingRequests() {

        StudentDropStatus pendingStatus =
                dropStatusRepository
                        .findByStatusName("PENDING")
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "PENDING status not found"
                                )
                        );

        List<StudentDropRequest> requests =
                dropRequestRepository
                        .findByDropStatusWithDetails(
                                pendingStatus
                        );

        return requests.stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =========================================================
    // GET SINGLE REQUEST
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public StudentDropRequestResponse getRequest(
            Long dropRequestId
    ) {

        if (dropRequestId == null || dropRequestId <= 0) {
            throw new RuntimeException(
                    "Invalid drop request ID: "
                            + dropRequestId
            );
        }

        StudentDropRequest request =
                dropRequestRepository
                        .findByIdWithDetails(dropRequestId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Drop request not found: "
                                                + dropRequestId
                                )
                        );

        return mapToResponse(request);
    }


    // =========================================================
    // RESPONSE MAPPER
    // =========================================================

    private StudentDropRequestResponse mapToResponse(
            StudentDropRequest request
    ) {

        if (request == null) {
            throw new RuntimeException(
                    "Drop request is null"
            );
        }

        StudentBatch studentBatch =
                request.getStudentBatch();

        if (studentBatch == null) {
            throw new RuntimeException(
                    "Student batch not found"
            );
        }

        StudentApplication application =
                studentBatch.getStudentApplication();

        if (application == null) {
            throw new RuntimeException(
                    "Student application not found"
            );
        }

        // =====================================================
        // STUDENT
        // =====================================================

        Long studentPersonId = null;

        String studentName = "-";

        if (application.getPerson() != null) {

            studentPersonId =
                    application
                            .getPerson()
                            .getPersonId();

            String firstName =
                    application
                            .getPerson()
                            .getFirstName() != null
                            ? application
                            .getPerson()
                            .getFirstName()
                            : "";

            String lastName =
                    application
                            .getPerson()
                            .getLastName() != null
                            ? application
                            .getPerson()
                            .getLastName()
                            : "";

            studentName =
                    (firstName + " " + lastName).trim();

            if (studentName.isBlank()) {
                studentName = "-";
            }
        }

        // =====================================================
        // TRAINER
        // =====================================================

        Long requestedByPersonId = null;

        String requestedByName = "-";

        if (request.getRequestedBy() != null) {

            requestedByPersonId =
                    request.getRequestedBy()
                            .getPersonId();

            if (request.getRequestedBy().getPerson() != null) {

                String firstName =
                        request.getRequestedBy()
                                .getPerson()
                                .getFirstName() != null
                                ? request.getRequestedBy()
                                .getPerson()
                                .getFirstName()
                                : "";

                String lastName =
                        request.getRequestedBy()
                                .getPerson()
                                .getLastName() != null
                                ? request.getRequestedBy()
                                .getPerson()
                                .getLastName()
                                : "";

                requestedByName =
                        (firstName + " " + lastName).trim();

                if (requestedByName.isBlank()) {
                    requestedByName = "-";
                }
            }
        }

        // =====================================================
        // COUNSELLOR
        // =====================================================

        Long assignedToPersonId = null;

        String assignedToName = "-";

        if (request.getAssignedTo() != null) {

            assignedToPersonId =
                    request.getAssignedTo()
                            .getPersonId();

            if (request.getAssignedTo().getPerson() != null) {

                String firstName =
                        request.getAssignedTo()
                                .getPerson()
                                .getFirstName() != null
                                ? request.getAssignedTo()
                                .getPerson()
                                .getFirstName()
                                : "";

                String lastName =
                        request.getAssignedTo()
                                .getPerson()
                                .getLastName() != null
                                ? request.getAssignedTo()
                                .getPerson()
                                .getLastName()
                                : "";

                assignedToName =
                        (firstName + " " + lastName).trim();

                if (assignedToName.isBlank()) {
                    assignedToName = "-";
                }
            }
        }

        // =====================================================
        // REVIEWED BY
        // =====================================================

        Long reviewedByPersonId = null;

        String reviewedByName = "-";

        if (request.getReviewedBy() != null) {

            reviewedByPersonId =
                    request.getReviewedBy()
                            .getPersonId();

            if (request.getReviewedBy().getPerson() != null) {

                String firstName =
                        request.getReviewedBy()
                                .getPerson()
                                .getFirstName() != null
                                ? request.getReviewedBy()
                                .getPerson()
                                .getFirstName()
                                : "";

                String lastName =
                        request.getReviewedBy()
                                .getPerson()
                                .getLastName() != null
                                ? request.getReviewedBy()
                                .getPerson()
                                .getLastName()
                                : "";

                reviewedByName =
                        (firstName + " " + lastName).trim();

                if (reviewedByName.isBlank()) {
                    reviewedByName = "-";
                }
            }
        }

        // =====================================================
        // BATCH
        // =====================================================

        Long batchId = null;

        String batchCode = "-";

        if (studentBatch.getBatch() != null) {

            batchId =
                    studentBatch
                            .getBatch()
                            .getBatchId();

            batchCode =
                    studentBatch
                            .getBatch()
                            .getBatchCode();

            if (batchCode == null
                    || batchCode.isBlank()) {

                batchCode = "-";
            }
        }

        // =====================================================
        // STATUS
        // =====================================================

        Long dropStatusId = null;

        String dropStatus = "-";

        if (request.getDropStatus() != null) {

            dropStatusId =
                    request.getDropStatus()
                            .getDropStatusId();

            dropStatus =
                    request.getDropStatus()
                            .getStatusName();

            if (dropStatus == null
                    || dropStatus.isBlank()) {

                dropStatus = "-";
            }
        }

        // =====================================================
        // RESPONSE
        // =====================================================

        return StudentDropRequestResponse.builder()

                // -------------------------------------------------
                // REQUEST
                // -------------------------------------------------

                .dropRequestId(
                        request.getDropRequestId()
                )

                // -------------------------------------------------
                // STUDENT
                // -------------------------------------------------

                .studentBatchId(
                        studentBatch.getStudentBatchId()
                )

                .studentPersonId(
                        studentPersonId
                )

                .studentName(
                        studentName
                )

                // -------------------------------------------------
                // BATCH
                // -------------------------------------------------

                .batchId(
                        batchId
                )

                .batchCode(
                        batchCode
                )

                // -------------------------------------------------
                // TRAINER
                // -------------------------------------------------

                .requestedByPersonId(
                        requestedByPersonId
                )

                .requestedByName(
                        requestedByName
                )

                // -------------------------------------------------
                // COUNSELLOR
                // -------------------------------------------------

                .assignedToPersonId(
                        assignedToPersonId
                )

                .assignedToName(
                        assignedToName
                )

                // -------------------------------------------------
                // REVIEWED BY
                // -------------------------------------------------

                .reviewedByPersonId(
                        reviewedByPersonId
                )

                .reviewedByName(
                        reviewedByName
                )

                // -------------------------------------------------
                // STATUS
                // -------------------------------------------------

                .dropStatusId(
                        dropStatusId
                )

                .dropStatus(
                        dropStatus
                )

                // -------------------------------------------------
                // DROP DETAILS
                // -------------------------------------------------

                .dropReason(
                        request.getDropReason()
                )

                .recommendation(
                        request.getRecommendation()
                )

                .reviewRemarks(
                        request.getReviewRemarks()
                )

                // -------------------------------------------------
                // TIMELINE
                // -------------------------------------------------

                .requestedAt(
                        request.getRequestedAt()
                )

                .assignedAt(
                        request.getAssignedAt()
                )

                .reviewedAt(
                        request.getReviewedAt()
                )

                // -------------------------------------------------
                // AUDIT
                // -------------------------------------------------

                .createdAt(
                        request.getCreatedAt()
                )

                .updatedAt(
                        request.getUpdatedAt()
                )

                .build();
    }


    // =========================================================
    // COUNSELLOR - GET ASSIGNED REQUESTS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<StudentDropRequestResponse> getCounselorRequests(
            Long counselorPersonId
    ) {

        if (counselorPersonId == null
                || counselorPersonId <= 0) {

            throw new RuntimeException(
                    "Invalid counselor person ID: "
                            + counselorPersonId
            );
        }

        List<StudentDropRequest> requests =
                dropRequestRepository
                        .findByAssignedToWithDetails(
                                counselorPersonId
                        );

        List<StudentDropRequestResponse> response =
                new ArrayList<>();

        for (StudentDropRequest request : requests) {

            response.add(
                    mapToResponse(request)
            );
        }

        return response;
    }

    // =========================================================
// ADMIN - COUNSELLOR COMPLETED REQUESTS
// =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<StudentDropRequestResponse> getCounselorCompletedRequests() {

        List<StudentDropRequest> requests =
                dropRequestRepository
                        .findCounselorCompletedWithDetails();

        return requests.stream()
                .map(this::mapToResponse)
                .toList();
    }
}