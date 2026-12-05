package com.lms_erp.student.controller;

import com.lms_erp.batch.dto.BatchResponse;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.CounselorStudentResponse;
import com.lms_erp.student.dto.StudentApplicationResponse;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.service.AdminStudentApplicationService;
import com.lms_erp.student.service.MeetingService;
import com.lms_erp.student.service.StudentApplicationService;
import com.lms_erp.trainer.dto.DropStudentRequest;
import jakarta.validation.Valid;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.PageRequest;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/counselor")
@RequiredArgsConstructor
public class CounselorStudentController {

    private final StudentApplicationRepository applicationRepository;
    private final AdminStudentApplicationService adminStudentApplicationService;
    private final StudentBatchRepository studentBatchRepository;
    private final CurrentUserService currentUserService;
    private final MeetingService meetingService;
    private final EmployeeRepository employeeRepository;
    private final StudentApplicationService studentApplicationService;

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD','ADMIN')")
    @Transactional(readOnly = true)
    @GetMapping("/my-students")
    public List<CounselorStudentResponse> getStudents(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status
    ) {

        Long counselorPersonId =
                currentUserService.getCurrentEmployee().getPersonId();

        String searchValue =
                search != null && !search.trim().isEmpty()
                        ? search.trim()
                        : null;

        String statusValue =
                status != null && !status.trim().isEmpty()
                        ? status.trim()
                        : null;

        // Added by Shweta - 2026-11-04
        // Return only the latest 10 matching student applications.
        List<StudentApplication> applications =
                applicationRepository.findCounselorStudents(
                        counselorPersonId,
                        searchValue,
                        statusValue,
                        PageRequest.of(0, 10)
                );

        List<CounselorStudentResponse> response =
                new ArrayList<>();

        for (StudentApplication application : applications) {

            Long applicationStageId =
                    application.getApplicationStage() != null
                            ? application.getApplicationStage().getApplicationStageId()
                            : null;

            String applicationStage =
                    application.getApplicationStage() != null
                            ? application.getApplicationStage().getApplicationStageName()
                            : "NOT_STARTED";

            StudentBatch studentBatch =
                    studentBatchRepository
                            .findTopByStudentApplicationOrderByAssignedDateDesc(
                                    application
                            )
                            .orElse(null);

            String programName = "N/A";

            if (studentBatch != null &&
                    studentBatch.getBatch() != null &&
                    studentBatch.getBatch().getProgram() != null) {

                programName = studentBatch.getBatch()
                        .getProgram()
                        .getProgramName();
            }

            Long batchId = null;
            String batchName = null;
            LocalDate batchStartDate = null;
            LocalDate batchEndDate = null;

            boolean canEditBatch = false;

            if (studentBatch != null && studentBatch.getBatch() != null) {

                batchId = studentBatch.getBatch().getBatchId();
                batchName = studentBatch.getBatch().getBatchName();

                batchStartDate = studentBatch.getBatch().getStartDate();
                batchEndDate = studentBatch.getBatch().getEndDate();

                LocalDate today = UtcDateTime.now().toLocalDate();

                canEditBatch =
                        "ENROLLED".equalsIgnoreCase(applicationStage)
                                && studentBatch.getApplicationStage() != null
                                && "ENROLLED".equalsIgnoreCase(
                                studentBatch.getApplicationStage()
                                        .getApplicationStageName()
                        )
                                && studentBatch.getDroppedDate() == null
                                && studentBatch.getCompletedDate() == null
                                && batchStartDate != null
                                && today.isBefore(batchStartDate);
            }

            StudentApplicationResponse profile =
                    adminStudentApplicationService
                            .getStudentProfile(application.getPersonId());

            String fullName = "N/A";

            if (application.getPerson() != null) {
                fullName =
                        application.getPerson().getFirstName()
                                + " "
                                + (application.getPerson().getLastName() != null
                                ? application.getPerson().getLastName()
                                : "");
            }

            response.add(
                    new CounselorStudentResponse(
                            application.getPersonId(),
                            fullName.trim(),
                            profile.getEmail(),
                            programName,
                            applicationStageId,
                            applicationStage,
                            // Latest "Convert to Employee" request status (null if none).
                            // Read from the database: an existing employee record
                            // means the student is already converted (COMPLETED).
                            employeeRepository.existsById(
                                    application.getPersonId()
                            )
                                    ? "COMPLETED"
                                    : statusName(
                                    meetingService.getEmployeeConversionStatus(
                                            application.getPersonId()
                                    )
                            ),
                            batchId,
                            batchName,
                            batchStartDate,
                            batchEndDate,
                            canEditBatch
                    )
            );
        }

        return response;
    }

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD','ADMIN')")
    @GetMapping("/application/{id}")
    public ResponseEntity<StudentApplicationResponse> getApplication(
            @PathVariable Long id
    ) {

        StudentApplication app = applicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Application Not Found"));

        return ResponseEntity.ok(
                adminStudentApplicationService.getStudentProfile(app.getPersonId())
        );
    }

    private static String statusName(Enum<?> status) {
        return status != null ? status.name() : null;
    }
    // Added by Shweta - 2026-11-06

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    @GetMapping("/my-students/{personId}/available-batches")
    public List<BatchResponse> getAvailableBatches(
            @PathVariable Long personId
    ) {
        return studentApplicationService
                .getAvailableFutureBatches(personId);
    }


// Added by Shweta - 2026-11-06

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    @PutMapping("/my-students/{personId}/batch/{batchId}")
    public ResponseEntity<String> changeBatch(
            @PathVariable Long personId,
            @PathVariable Long batchId
    ) {

        studentApplicationService.changeCandidateBatch(
                personId,
                batchId
        );

        return ResponseEntity.ok(
                "Candidate batch updated successfully."
        );
    }


// Added by Shweta - 2026-11-06

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    @PutMapping("/my-students/{personId}/drop")
    public ResponseEntity<String> dropCandidate(
            @PathVariable Long personId,
            @Valid @RequestBody DropStudentRequest request
    ) {

        studentApplicationService.dropCandidate(
                personId,
                request.getDropReason()
        );

        return ResponseEntity.ok(
                "Candidate dropped successfully."
        );
    }
}