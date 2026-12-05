package com.lms_erp.batch.service.impl;

import com.lms_erp.batch.dto.*;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchStatusMaster;
import com.lms_erp.batch.entity.BatchScheduleItem;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.repository.BatchStatusRepository;
import com.lms_erp.batch.repository.BatchScheduleItemRepository;
import com.lms_erp.batch.service.BatchService;
import com.lms_erp.batch.service.BatchCurriculumService;
import com.lms_erp.batch.dto.BatchCurriculumAssignmentRequest;
import com.lms_erp.batch.service.TrainerBatchScheduleService;
// Added by Shweta - 2026-10-30
import com.lms_erp.batch.service.BatchStatusHistoryService;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.service.HistoryActorResolver;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.dto.CounsellorDropdownResponse;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;

import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonContact;

import com.lms_erp.program.entity.Program;
import com.lms_erp.program.entity.ProgramCurriculumVersion;
import com.lms_erp.program.enums.CurriculumVersionStatus;
import com.lms_erp.program.repository.ProgramRepository;
import com.lms_erp.program.repository.ProgramCurriculumVersionRepository;

import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.service.StudentStageHistoryService;

import com.lms_erp.trainer.dto.TrainerDropdownResponse;

import lombok.RequiredArgsConstructor;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BatchServiceImpl implements BatchService {

    private final StudentBatchRepository studentBatchRepository;
    private final BatchRepository batchRepository;
    private final ProgramRepository programRepository;
    private final EmployeeRepository employeeRepository;
    private final BatchStatusRepository batchStatusRepository;
    private final BatchScheduleItemRepository batchScheduleItemRepository;
    private final TrainerBatchScheduleService trainerBatchScheduleService;
    private final BatchCurriculumService batchCurriculumService;
    private final ProgramCurriculumVersionRepository curriculumVersionRepository;
    private final ApplicationStageRepository applicationStageRepository;
    // Added by Shweta - 2026-10-30
    private final BatchStatusHistoryService batchStatusHistoryService;
    private final HistoryActorResolver historyActorResolver;
    private final StudentStageHistoryService studentStageHistoryService;
    private final NotificationService notificationService;
    private static final Logger log =
            LoggerFactory.getLogger(BatchServiceImpl.class);

    // =====================================================
    // CREATE BATCH
    // =====================================================
    // Creates a new batch after validating:
    // 1. Required fields
    // 2. Date range
    // 3. Student capacity
    // 4. Program
    // 5. Trainer
    // 6. Counsellor
    // 7. Batch status
    // 8. IMPORTANT: Trainer date overlap
    //
    // This overlap check is necessary because otherwise the
    // same trainer can be assigned to two batches whose dates
    // overlap.
    // =====================================================

    @Override
    @Transactional
    public BatchResponse createBatch(BatchCreateRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Batch request cannot be null");
        }

        if (request.getProgramId() == null) {
            throw new IllegalArgumentException("Program ID is required");
        }

        if (request.getPersonId() == null) {
            throw new IllegalArgumentException("Trainer person ID is required");
        }

        if (request.getBatchStatusId() == null) {
            throw new IllegalArgumentException("Batch status ID is required");
        }

        if (request.getStartDate() == null) {
            throw new IllegalArgumentException("Start date is required");
        }

        if (request.getEndDate() == null) {
            throw new IllegalArgumentException("End date is required");
        }

        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date"
            );
        }

        if (request.getMinStudents() == null) {
            throw new IllegalArgumentException("Minimum students is required");
        }

        if (request.getMaxStudents() == null) {
            throw new IllegalArgumentException("Maximum students is required");
        }

        if (request.getMaxStudents() < request.getMinStudents()) {
            throw new IllegalArgumentException(
                    "Max students cannot be less than min students"
            );
        }

        // =================================================
        // PROGRAM
        // =================================================

        Program program = programRepository.findById(
                request.getProgramId()
        ).orElseThrow(() ->
                new RuntimeException(
                        "Program not found: " + request.getProgramId()
                )
        );

        // =================================================
        // TRAINER
        // =================================================

        Employee trainer = employeeRepository.findById(
                request.getPersonId()
        ).orElseThrow(() ->
                new RuntimeException(
                        "Trainer not found for person ID: "
                                + request.getPersonId()
                )
        );
        validateRegularTrainer(trainer);
        // =================================================
        // IMPORTANT: TRAINER DATE OVERLAP CHECK
        // =================================================
        // Example:
        //
        // Existing batch:
        // 19 Sep - 24 Oct
        //
        // New batch:
        // 21 Sep - 14 Dec
        //
        // These dates overlap, so the same trainer cannot be
        // assigned to the new batch.
        //
        // Existing cancelled batches are ignored by the query.
        // =================================================

        boolean trainerAlreadyAssigned =
                batchRepository.existsOverlappingBatchForTrainer(
                        request.getPersonId(),
                        request.getStartDate(),
                        request.getEndDate()
                );

        if (trainerAlreadyAssigned) {
            throw new IllegalArgumentException(
                    "Selected trainer is already assigned to another batch during these dates"
            );
        }

        // =================================================
        // COUNSELLOR
        // =================================================
        // Counsellor is assigned automatically.
        // The first employee having the COUNSELLOR role
        // becomes the default counsellor for newly created
        // batches. The selected employee is stored on the
        // batch, so changing/adding counsellors later does
        // not change existing batches.
        // =================================================

        Employee counsellor = getDefaultCounsellor();

        // =================================================
        // BATCH STATUS
        // =================================================

        BatchStatusMaster status = batchStatusRepository.findById(
                request.getBatchStatusId()
        ).orElseThrow(() ->
                new RuntimeException(
                        "Batch status not found: "
                                + request.getBatchStatusId()
                )
        );

        // =================================================
        // CREATE BATCH ENTITY
        // =================================================

        Batch batch = new Batch();

        batch.setBatchCode(request.getBatchCode());

        String programName = program.getProgramName() == null
                ? ""
                : program.getProgramName().trim();

        String batchName =
                programName
                        + " "
                        + request.getStartDate().getMonth()
                        + " "
                        + request.getStartDate().getYear()
                        + " Batch";

        batch.setBatchName(batchName);
        batch.setProgram(program);
        batch.setTrainer(trainer);
        batch.setCounsellor(counsellor);
        batch.setBatchStatus(status);
        batch.setStartDate(request.getStartDate());
        batch.setEndDate(request.getEndDate());
        batch.setMinStudents(request.getMinStudents());
        batch.setMaxStudents(request.getMaxStudents());
        batch.setCreatedAt(UtcDateTime.now());

        Batch saved = batchRepository.save(batch);

        // Added by Shweta - 2026-10-30
        batchStatusHistoryService.recordChange(
                saved,
                null,
                status,
                historyActorResolver.requireCurrentPerson(),
                "USER",
                "Batch created"
        );

        ProgramCurriculumVersion curriculumVersion =
                curriculumVersionRepository
                        .findByProgramProgramIdOrderByVersionNumberDesc(
                                program.getProgramId()
                        )
                        .stream()
                        .filter(version ->
                                version.getStatus()
                                        == CurriculumVersionStatus.PUBLISHED
                        )
                        .findFirst()
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "No PUBLISHED curriculum is configured for program: "
                                                + program.getProgramId()
                                )
                        );

        batchCurriculumService.assignCurriculum(
                BatchCurriculumAssignmentRequest.builder()
                        .batchId(saved.getBatchId())
                        .curriculumVersionId(
                                curriculumVersion.getCurriculumVersionId()
                        )
                        .effectiveFrom(saved.getStartDate())
                        .build()
        );

        // =================================================
        // CREATE TRAINER'S 12-MONTH SCHEDULE
        // =================================================
        // The batch just created by the user is the FIRST
        // batch of the trainer schedule. We do not create a
        // duplicate B1. The schedule service uses this exact
        // saved batch as sequence 1 and generates the
        // following batches automatically.
        //
        // The duration is derived from the dates selected in
        // Create Batch. For example, a 9-week batch remains
        // 9 weeks for the generated batches.
        // =================================================

        int selectedBatchDays =
                (int) ChronoUnit.DAYS.between(
                        saved.getStartDate(),
                        saved.getEndDate()
                ) + 1;

        int selectedBatchWeeks =
                Math.max(
                        1,
                        (selectedBatchDays + 6) / 7
                );

        trainerBatchScheduleService.createScheduleForBatch(
                saved,
                selectedBatchWeeks
        );

        return BatchResponse.builder()
                .batchId(saved.getBatchId())
                .batchCode(saved.getBatchCode())
                .build();
    }

    // =====================================================
    // GENERATE BATCH CODE
    // =====================================================

    @Override
    public String generateBatchCode(Long programId) {

        if (programId == null) {
            throw new IllegalArgumentException("Program ID is required");
        }

        Program program = programRepository.findById(
                programId
        ).orElseThrow(() ->
                new RuntimeException(
                        "Program not found: " + programId
                )
        );

        String programName = program.getProgramName() == null
                ? ""
                : program.getProgramName().trim();

        String prefix = programName.length() >= 3
                ? programName.substring(0, 3)
                : programName;

        return prefix.toUpperCase()
                + "-2026-B"
                + (batchRepository.count() + 1);
    }

    // =====================================================
    // GET ALL PROGRAMS
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<Program> getAllPrograms() {
        return programRepository.findAll();
    }

    // =====================================================
    // GET ALL BATCHES
    // =====================================================
    // Returns batches that are not completed.
    // Status is calculated dynamically from today's date.
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<BatchResponse> getAllBatches() {

        List<BatchResponse> batches =
                batchRepository.getBatchList();

        LocalDate today = UtcDateTime.now().toLocalDate();

        batches.forEach(batch -> {

            if (batch.getStartDate() == null ||
                    batch.getEndDate() == null) {

                batch.setStatus("AVAILABLE");
                return;
            }

            if (today.isBefore(batch.getStartDate())) {

                batch.setStatus("UPCOMING");

            } else if (today.isAfter(batch.getEndDate())) {

                batch.setStatus("COMPLETED");

            } else {

                batch.setStatus("ONGOING");
            }
        });

        return batches;
    }


    // =====================================================
    // ASSIGN TRAINER
    // =====================================================
    // Used when trainer is assigned/changed after the batch
    // already exists.
    //
    // IMPORTANT:
    // We check overlap here as well.
    // =====================================================

    @Override
    @Transactional
    public void assignTrainer(AssignTrainerRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Assign trainer request cannot be null"
            );
        }

        if (request.getBatchId() == null) {
            throw new IllegalArgumentException(
                    "Batch ID is required"
            );
        }

        if (request.getPersonId() == null) {
            throw new IllegalArgumentException(
                    "Trainer person ID is required"
            );
        }

        Batch batch = batchRepository.findById(
                request.getBatchId()
        ).orElseThrow(() ->
                new RuntimeException(
                        "Batch not found: "
                                + request.getBatchId()
                )
        );

        Employee trainer = employeeRepository.findById(
                request.getPersonId()
        ).orElseThrow(() ->
                new RuntimeException(
                        "Trainer not found for person ID: "
                                + request.getPersonId()
                )
        );
        validateRegularTrainer(trainer);
        // =================================================
        // DATE VALIDATION
        // =================================================

        if (batch.getStartDate() == null ||
                batch.getEndDate() == null) {

            throw new IllegalArgumentException(
                    "Batch start date and end date are required"
            );
        }

        // =================================================
        // TRAINER OVERLAP CHECK
        // =================================================

        boolean hasOverlap =
                batchRepository.existsOverlappingBatchForTrainer(
                        request.getPersonId(),
                        batch.getStartDate(),
                        batch.getEndDate()
                );

        if (hasOverlap) {
            throw new IllegalArgumentException(
                    "Selected trainer is already assigned to another batch during these dates"
            );
        }

        // =================================================
        // ASSIGN TRAINER
        // =================================================

        batch.setTrainer(trainer);
        batchRepository.save(batch);
    }

    // =====================================================
    // GET BATCH DETAILS
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public BatchDetailsResponse getBatchDetails(Long batchId) {

        if (batchId == null) {
            throw new IllegalArgumentException(
                    "Batch ID cannot be null"
            );
        }

        Batch batch = batchRepository.findBatchDetails(
                batchId
        ).orElseThrow(() ->
                new RuntimeException(
                        "Batch not found: " + batchId
                )
        );

        BatchDetailsResponse response =
                new BatchDetailsResponse();

        // =================================================
        // BASIC INFORMATION
        // =================================================

        response.setBatchId(batch.getBatchId());
        response.setBatchCode(batch.getBatchCode());
        response.setBatchName(batch.getBatchName());

        // =================================================
        // PROGRAM
        // =================================================

        if (batch.getProgram() != null) {
            response.setProgramId(
                    batch.getProgram().getProgramId()
            );

            response.setProgramName(
                    batch.getProgram().getProgramName()
            );
        }

        // =================================================
        // TRAINER
        // =================================================

        if (batch.getTrainer() != null) {

            Employee trainer = batch.getTrainer();

            response.setPersonId(
                    trainer.getPersonId()
            );

            if (trainer.getPerson() != null) {

                Person trainerPerson = trainer.getPerson();

                String firstName =
                        trainerPerson.getFirstName() == null
                                ? ""
                                : trainerPerson.getFirstName();

                String lastName =
                        trainerPerson.getLastName() == null
                                ? ""
                                : trainerPerson.getLastName();

                response.setTrainerName(
                        (firstName + " " + lastName).trim()
                );

                response.setTrainerEmail(
                        getEmail(trainerPerson)
                );
            }
        }

        // =================================================
        // COUNSELLOR
        // =================================================

        if (batch.getCounsellor() != null) {

            Employee counsellor = batch.getCounsellor();

            response.setCounsellorPersonId(
                    counsellor.getPersonId()
            );

            if (counsellor.getPerson() != null) {

                String firstName =
                        counsellor.getPerson().getFirstName() == null
                                ? ""
                                : counsellor.getPerson().getFirstName();

                String lastName =
                        counsellor.getPerson().getLastName() == null
                                ? ""
                                : counsellor.getPerson().getLastName();

                response.setCounsellorName(
                        (firstName + " " + lastName).trim()
                );
            }
        }

        // =================================================
        // BATCH STATUS
        // =================================================

        if (batch.getBatchStatus() != null) {

            response.setBatchStatusId(
                    batch.getBatchStatus().getBatchStatusId()
            );

            if (batch.getStartDate() != null &&
                    batch.getEndDate() != null) {

                LocalDate today = UtcDateTime.now().toLocalDate();

                if (today.isBefore(batch.getStartDate())) {

                    response.setBatchStatusName("UPCOMING");

                } else if (today.isAfter(batch.getEndDate())) {

                    response.setBatchStatusName("COMPLETED");

                } else {

                    response.setBatchStatusName("ONGOING");
                }
            }
        }

        // =================================================
        // DATES
        // =================================================

        response.setStartDate(batch.getStartDate());
        response.setEndDate(batch.getEndDate());
        response.setCreatedAt(batch.getCreatedAt());

        // =================================================
        // CAPACITY
        // =================================================

        long actualStrength =
                studentBatchRepository.countCurrentlyEnrolledStudentsByBatchId(
                        batch.getBatchId()
                );

        response.setCurrentStrength(
                (int) actualStrength
        );

        Integer maxStudents = batch.getMaxStudents();

        response.setMaxStudents(maxStudents);

        int remainingSeats =
                maxStudents == null
                        ? 0
                        : Math.max(
                        0,
                        maxStudents - (int) actualStrength
                );

        response.setRemainingSeats(
                remainingSeats
        );

        // =================================================
        // DURATION
        // =================================================

        if (batch.getStartDate() != null &&
                batch.getEndDate() != null) {

            int days = (int) ChronoUnit.DAYS.between(
                    batch.getStartDate(),
                    batch.getEndDate()
            );

            response.setDurationInDays(days);
        }

        // =================================================
        // STUDENTS
        // =================================================

        List<BatchStudentResponse> students =
                studentBatchRepository
                        .findByBatch(batch)
                        .stream()
                        .filter(studentBatch ->
                                studentBatch.getStudentApplication() != null
                        )
                        .map(studentBatch -> {

                            StudentApplication student =
                                    studentBatch.getStudentApplication();

                            BatchStudentResponse dto =
                                    new BatchStudentResponse();

                            dto.setPersonId(
                                    student.getPersonId()
                            );

                            // =================================
                            // STUDENT PERSON
                            // =================================

                            if (student.getPerson() != null) {

                                Person studentPerson =
                                        student.getPerson();

                                String firstName =
                                        studentPerson.getFirstName() == null
                                                ? ""
                                                : studentPerson.getFirstName();

                                String lastName =
                                        studentPerson.getLastName() == null
                                                ? ""
                                                : studentPerson.getLastName();

                                dto.setStudentName(
                                        (firstName + " " + lastName).trim()
                                );

                                dto.setEmail(
                                        getEmail(studentPerson)
                                );
                            }

                            // =================================
                            // APPLICATION STAGE
                            // =================================

                            if (student.getApplicationStage() != null) {

                                dto.setApplicationStageId(
                                        student.getApplicationStage()
                                                .getApplicationStageId()
                                );

                                dto.setApplicationStage(
                                        student.getApplicationStage()
                                                .getApplicationStageName()
                                );
                            }

                            return dto;
                        })
                        .toList();

        response.setStudents(students);

        return response;
    }

    // =====================================================
    // UPDATE BATCH
    // =====================================================
    // When editing a batch, the current batch itself must NOT
    // be considered as an overlap.
    //
    // Therefore we use:
    // existsOverlappingBatchForTrainerExceptBatch(...)
    //
    // Example:
    // Editing Batch 8 with the same trainer:
    //
    // Batch 8 itself -> ignored
    // Other overlapping batch -> detected
    // =====================================================

    @Override
    @Transactional
    public BatchResponse updateBatch(
            Long batchId,
            UpdateBatchRequest request
    ) {

        if (batchId == null) {
            throw new IllegalArgumentException(
                    "Batch ID cannot be null"
            );
        }

        if (request == null) {
            throw new IllegalArgumentException(
                    "Update batch request cannot be null"
            );
        }

        Batch batch = batchRepository.findById(
                batchId
        ).orElseThrow(() ->
                new RuntimeException(
                        "Batch not found: " + batchId
                )
        );

        // =================================================
        // DATE VALIDATION
        // =================================================

        if (request.getStartDate() == null) {
            throw new IllegalArgumentException(
                    "Start date is required"
            );
        }

        if (request.getEndDate() == null) {
            throw new IllegalArgumentException(
                    "End date is required"
            );
        }

        if (request.getEndDate().isBefore(
                request.getStartDate()
        )) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date"
            );
        }

        // =================================================
        // CAPACITY VALIDATION
        // =================================================

        if (request.getMaxStudents() == null) {
            throw new IllegalArgumentException(
                    "Maximum students is required"
            );
        }

        long actualStrength =
                studentBatchRepository.countCurrentlyEnrolledStudentsByBatchId(
                        batch.getBatchId()
                );

        if (request.getMaxStudents() < actualStrength) {
            throw new IllegalArgumentException(
                    "Max students cannot be less than current strength"
            );
        }

        // =================================================
        // BASIC BATCH FIELDS
        // =================================================

        batch.setBatchName(
                request.getBatchName()
        );

        batch.setStartDate(
                request.getStartDate()
        );

        batch.setEndDate(
                request.getEndDate()
        );

        batch.setMaxStudents(
                request.getMaxStudents()
        );

        // =================================================
        // TRAINER + DATE OVERLAP CHECK
        // =================================================
        // Date editing must also work when the frontend sends no
        // trainer change. Therefore we always resolve the EFFECTIVE
        // trainer first and validate the edited dates against batches
        // outside this trainer's current schedule.

        Employee trainer;

        if (request.getPersonId() != null) {
            trainer =
                    employeeRepository.findById(
                            request.getPersonId()
                    ).orElseThrow(() ->
                            new RuntimeException(
                                    "Trainer not found for person ID: "
                                            + request.getPersonId()
                            )
                    );
        } else {
            trainer = batch.getTrainer();
        }
        validateRegularTrainer(trainer);
        if (trainer != null && trainer.getPersonId() != null) {

            BatchScheduleItem currentScheduleItem =
                    batchScheduleItemRepository
                            .findByBatchBatchId(batchId)
                            .orElse(null);

            boolean hasOverlap;

            if (currentScheduleItem != null
                    && currentScheduleItem.getSchedule() != null
                    && currentScheduleItem.getSchedule().getScheduleId() != null) {

                hasOverlap =
                        batchRepository
                                .existsOverlappingBatchForTrainerOutsideSchedule(
                                        trainer.getPersonId(),
                                        batchId,
                                        currentScheduleItem.getSchedule().getScheduleId(),
                                        request.getStartDate(),
                                        request.getEndDate()
                                );
            } else {

                hasOverlap =
                        batchRepository
                                .existsOverlappingBatchForTrainerExceptBatch(
                                        trainer.getPersonId(),
                                        batchId,
                                        request.getStartDate(),
                                        request.getEndDate()
                                );
            }

            if (hasOverlap) {
                throw new IllegalArgumentException(
                        "Selected trainer is already assigned to another batch during these dates"
                );
            }

            batch.setTrainer(trainer);
        }

        // =================================================
        // COUNSELLOR
        // =================================================
        // Counsellor is system-assigned. Editing a batch does
        // not replace its existing counsellor.
        // =================================================

        // =================================================
        // PROGRAM
        // =================================================

        if (request.getProgramId() != null) {

            Program program =
                    programRepository.findById(
                            request.getProgramId()
                    ).orElseThrow(() ->
                            new RuntimeException(
                                    "Program not found: "
                                            + request.getProgramId()
                            )
                    );

            batch.setProgram(program);
        }

        // =================================================
        // STATUS
        // =================================================

        if (request.getBatchStatusId() != null) {

            BatchStatusMaster status =
                    batchStatusRepository.findById(
                            request.getBatchStatusId()
                    ).orElseThrow(() ->
                            new RuntimeException(
                                    "Batch status not found: "
                                            + request.getBatchStatusId()
                            )
                    );

            // Added by Shweta - 2026-10-30
            BatchStatusMaster oldStatus = batch.getBatchStatus();

            batchStatusHistoryService.recordChange(
                    batch,
                    oldStatus,
                    status,
                    historyActorResolver.requireCurrentPerson(),
                    "USER",
                    "Batch status updated"
            );

            batch.setBatchStatus(status);
        }

        // =================================================
        // SAVE UPDATED BATCH
        // =================================================

        Batch updated =
                batchRepository.save(batch);

        // =================================================
        // RESCHEDULE FOLLOWING BATCHES
        // =================================================
        // If this batch belongs to a trainer schedule, its new
        // dates become the anchor for all later batches. They
        // are shifted automatically while preserving the
        // schedule's recurring 9-week cadence.
        // =================================================

        trainerBatchScheduleService
                .rescheduleFollowingBatches(updated);

        return BatchResponse.builder()
                .batchId(updated.getBatchId())
                .batchCode(updated.getBatchCode())
                .build();
    }

    // =====================================================
    // DASHBOARD
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public Map<String, Integer> getBatchDashboard() {

        Map<String, Integer> stats =
                new HashMap<>();

        List<Batch> batches =
                batchRepository.findAll();

        int ongoing = 0;
        int upcoming = 0;
        int completed = 0;

        LocalDate today = UtcDateTime.now().toLocalDate();

        for (Batch batch : batches) {

            if (batch.getStartDate() == null ||
                    batch.getEndDate() == null) {
                continue;
            }

            if (today.isBefore(batch.getStartDate())) {

                upcoming++;

            } else if (today.isAfter(batch.getEndDate())) {

                completed++;

            } else {

                ongoing++;
            }
        }

        // Total = ONLY ongoing + completed
        int totalBatches = ongoing + completed;

        stats.put("totalBatches", totalBatches);
        stats.put("ongoingBatches", ongoing);
        stats.put("upcomingBatches", upcoming);
        stats.put("completedBatches", completed);

        return stats;
    }

    // =====================================================
    // DASHBOARD RESPONSE
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public BatchDashboardResponse getDashboard() {

        List<Batch> batches =
                batchRepository.findAll();

        int ongoing = 0;
        int upcoming = 0;
        int completed = 0;

        LocalDate today = UtcDateTime.now().toLocalDate();

        for (Batch batch : batches) {

            if (batch.getStartDate() == null ||
                    batch.getEndDate() == null) {
                continue;
            }

            if (today.isBefore(batch.getStartDate())) {

                upcoming++;

            } else if (today.isAfter(batch.getEndDate())) {

                completed++;

            } else {

                ongoing++;
            }
        }

        // Total = ONLY ongoing + completed
        int totalBatches = ongoing + completed;

        return BatchDashboardResponse.builder()
                .totalBatches(totalBatches)
                .ongoingBatches(ongoing)
                .upcomingBatches(upcoming)
                .completedBatches(completed)
                .build();
    }

    // =====================================================
    // GET ALL TRAINERS
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<TrainerDropdownResponse> getAllTrainers() {

        return employeeRepository.getTrainerDropdown();
    }

    // =====================================================
    // DELETE BATCH
    // =====================================================

    @Override
    @Transactional
    public void deleteBatch(Long batchId) {

        if (batchId == null) {
            throw new IllegalArgumentException(
                    "Batch ID cannot be null"
            );
        }

        if (!batchRepository.existsById(batchId)) {
            throw new RuntimeException(
                    "Batch not found: " + batchId
            );
        }

        batchRepository.deleteById(batchId);
    }

    // =====================================================
    // GET EMAIL
    // =====================================================

    private String getEmail(Person person) {

        if (person == null ||
                person.getContacts() == null) {
            return "";
        }

        return person.getContacts()
                .stream()
                .filter(contact ->
                        contact != null
                                && contact.getContactType() != null
                                && "PRIMARY_EMAIL".equalsIgnoreCase(
                                contact.getContactType()
                                        .getContactTypeName()
                        )
                )
                .map(PersonContact::getContactValue)
                .filter(value ->
                        value != null && !value.isBlank()
                )
                .findFirst()
                .orElse("");
    }

    // =====================================================
    // GET PHONE
    // =====================================================

    private String getPhone(Person person) {

        if (person == null ||
                person.getContacts() == null) {
            return "";
        }

        return person.getContacts()
                .stream()
                .filter(contact ->
                        contact != null
                                && contact.getContactType() != null
                                && "PHONE".equalsIgnoreCase(
                                contact.getContactType()
                                        .getContactTypeName()
                        )
                )
                .map(PersonContact::getContactValue)
                .filter(value ->
                        value != null && !value.isBlank()
                )
                .findFirst()
                .orElse("");
    }

    // =====================================================
    // DEFAULT COUNSELLOR
    // =====================================================
    // The first employee whose configured role is COUNSELLOR
    // is used for newly created batches.
    // Existing batches keep the counsellor already stored
    // against them.
    // =====================================================

    private Employee getDefaultCounsellor() {

        return employeeRepository.findAll()
                .stream()
                .filter(employee ->
                        employee != null
                                && employee.getDesignation() != null
                                && employee.getDesignation().getRole() != null
                                && employee.getDesignation().getRole().getRoleName() != null
                                // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD handled same as COUNSELLOR
                                && ("COUNSELLOR".equalsIgnoreCase(employee.getDesignation().getRole().getRoleName())
                                || "COUNSELLOR_TEAM_LEAD".equalsIgnoreCase(employee.getDesignation().getRole().getRoleName()))
                )
                // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD handled same as COUNSELLOR
                // prefer a normal COUNSELLOR; fall back to a COUNSELLOR_TEAM_LEAD
                .min(java.util.Comparator.comparingInt(employee ->
                        "COUNSELLOR".equalsIgnoreCase(employee.getDesignation().getRole().getRoleName()) ? 0 : 1))
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "No employee with COUNSELLOR role is configured"
                        )
                );
    }

    // =====================================================
    // GET AVAILABLE TRAINERS
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<TrainerDropdownResponse> getAvailableTrainers() {

        return employeeRepository
                .getAvailableTrainerDropdown();
    }

    // =====================================================
    // GET AVAILABLE TRAINERS FOR EDIT
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<TrainerDropdownResponse> getAvailableTrainersForEdit(
            Long batchId
    ) {

        if (batchId == null) {
            throw new IllegalArgumentException(
                    "Batch ID cannot be null"
            );
        }

        return employeeRepository
                .getAvailableTrainerDropdownForEdit(batchId);
    }
    @Override
    @Transactional(readOnly = true)
    public List<TrainerDropdownResponse> getAvailableTrainersByDate(
            LocalDate startDate,
            LocalDate endDate
    ) {

        if (startDate == null) {
            throw new IllegalArgumentException(
                    "Start date is required"
            );
        }

        if (endDate == null) {
            throw new IllegalArgumentException(
                    "End date is required"
            );
        }

        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date"
            );
        }

        return employeeRepository
                .getAvailableTrainerDropdownByDate(
                        startDate,
                        endDate
                );
    }

    // =====================================================
// GET COUNSELLORS
// =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<CounsellorDropdownResponse> getCounsellors() {
        return employeeRepository.getCounsellorDropdown();
    }

    private void validateRegularTrainer(Employee trainer) {

        if (trainer == null
                || trainer.getDesignation() == null
                || trainer.getDesignation().getRole() == null) {
            throw new IllegalArgumentException(
                    "A valid Trainer is required for batch assignment."
            );
        }

        String role = trainer.getDesignation()
                .getRole()
                .getRoleName();

        String designation = trainer.getDesignation()
                .getDesignationName();

        if (role == null || !"TRAINER".equalsIgnoreCase(role.trim())) {
            throw new IllegalArgumentException(
                    "Only Trainers can be assigned to batches."
            );
        }

        if (designation == null) {
            throw new IllegalArgumentException(
                    "Trainer designation is required."
            );
        }

        String normalizedDesignation = designation
                .trim()
                .replaceAll("[\\s_-]+", "")
                .toUpperCase(java.util.Locale.ROOT);

        if ("PROJECTCOORDINATOR".equals(normalizedDesignation)) {
            throw new IllegalArgumentException(
                    "Project Coordinators cannot be assigned to batches."
            );
        }
    }


    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(fixedDelay = 600000, initialDelay = 600000)
    @Transactional
    public void synchronizeBatchStudentStages() {

        LocalDate today = UtcDateTime.now().toLocalDate();

        ApplicationStageMaster inClassStage =
                applicationStageRepository
                        .findByApplicationStageName("IN_CLASS")
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "IN_CLASS stage not found"
                                )
                        );

        ApplicationStageMaster completedStage =
                applicationStageRepository
                        .findByApplicationStageName("GRADUATED")
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "GRADUATED stage not found"
                                )
                        );

        // ==========================================
        // 0. BATCH ENDED -> COMPLETED
        // ==========================================

        BatchStatusMaster completedBatchStatus =
                batchStatusRepository.findAll().stream()
                        .filter(status -> status.getBatchStatusName() != null
                                && "COMPLETED".equalsIgnoreCase(
                                status.getBatchStatusName().trim()))
                        .findFirst()
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "COMPLETED batch status not found"
                                )
                        );

        int completedBatchCount = 0;

        for (Batch batch : batchRepository.findAll()) {
            if (batch.getEndDate() == null
                    || !batch.getEndDate().isBefore(today)) {
                continue;
            }

            BatchStatusMaster oldStatus = batch.getBatchStatus();
            String oldStatusName = oldStatus == null
                    ? ""
                    : oldStatus.getBatchStatusName();

            if ("COMPLETED".equalsIgnoreCase(oldStatusName)
                    || "CANCELLED".equalsIgnoreCase(oldStatusName)) {
                continue;
            }

            batchStatusHistoryService.recordChange(
                    batch,
                    oldStatus,
                    completedBatchStatus,
                    null,
                    "SYSTEM",
                    "Training period ended after Week 9. Batch completed; pending Week 11/12 assessments remain available."
            );

            batch.setBatchStatus(completedBatchStatus);
            batchRepository.save(batch);
            completedBatchCount++;
        }

        // ==========================================
        // 1. BATCH STARTED -> IN_CLASS
        // ==========================================

        List<StudentBatch> startedStudents =
                studentBatchRepository
                        .findStudentsEligibleForAutomaticInClass(today);

        int inClassCount = 0;

        for (StudentBatch studentBatch : startedStudents) {

            StudentApplication application =
                    studentBatch.getStudentApplication();

            if (application == null) {
                continue;
            }

            ApplicationStageMaster oldBatchStage =
                    studentBatch.getApplicationStage();

            ApplicationStageMaster oldApplicationStage =
                    application.getApplicationStage();

            // History service automatically skips unchanged stages.
            studentStageHistoryService.recordStudentBatchChange(
                    studentBatch,
                    oldBatchStage,
                    inClassStage,
                    null,
                    "SYSTEM",
                    "Batch started. Stage automatically changed to IN_CLASS."
            );

            studentStageHistoryService.recordApplicationChange(
                    application,
                    oldApplicationStage,
                    inClassStage,
                    null,
                    "SYSTEM",
                    "Batch started. Stage automatically changed to IN_CLASS."
            );

            // Update batch enrollment stage.
            studentBatch.setApplicationStage(inClassStage);

            // Update overall application stage.
            application.setApplicationStage(inClassStage);

            studentBatchRepository.save(studentBatch);

            inClassCount++;
        }

        // ==========================================
        // 2. BATCH ENDED -> GRADUATED
        // ==========================================

        List<StudentBatch> completedStudents =
                studentBatchRepository
                        .findStudentsEligibleForAutomaticCompletion(today);

        int completedCount = 0;

        for (StudentBatch studentBatch : completedStudents) {

            StudentApplication application =
                    studentBatch.getStudentApplication();

            if (application == null) {
                continue;
            }

            ApplicationStageMaster oldBatchStage =
                    studentBatch.getApplicationStage();

            ApplicationStageMaster oldApplicationStage =
                    application.getApplicationStage();

            // Record batch history.
            studentStageHistoryService.recordStudentBatchChange(
                    studentBatch,
                    oldBatchStage,
                    completedStage,
                    null,
                    "SYSTEM",
                    "Week 9 training completed. Student graduated; Week 11/12 assessment eligibility remains active."
            );

            // Record application history.
            studentStageHistoryService.recordApplicationChange(
                    application,
                    oldApplicationStage,
                    completedStage,
                    null,
                    "SYSTEM",
                    "Week 9 training completed. Student graduated; Week 11/12 assessment eligibility remains active."
            );

            // Update both lifecycle records.
            studentBatch.setApplicationStage(completedStage);

            application.setApplicationStage(completedStage);

            // Preserve actual batch completion date.
            if (studentBatch.getCompletedDate() == null) {

                studentBatch.setCompletedDate(
                        studentBatch.getBatch().getEndDate()
                );
            }

            studentBatchRepository.save(studentBatch);

            completedCount++;
        }

// 3. COMPLETED BATCH -> ADMIN SALES HANDOVER NOTIFICATION


        List<Batch> pendingSalesHandoverBatches =
                batchRepository.findPendingSalesHandoverBatches(today);

        int salesHandoverNotificationsProcessed = 0;

        for (Batch completedBatch : pendingSalesHandoverBatches) {

            long eligibleCandidates =
                    studentBatchRepository.countEligibleSalesHandoverStudents(
                            completedBatch.getBatchId()
                    );

            // No eligible candidate means no Sales handover is required.
            if (eligibleCandidates <= 0) {
                continue;
            }

            notificationService.notifyAdminsBatchReadyForSalesHandover(
                    completedBatch
            );

            salesHandoverNotificationsProcessed++;
        }

        log.info(
                "Sales batch handover notification check completed. Pending batches: {}",
                salesHandoverNotificationsProcessed
        );

        log.info(
                "Student lifecycle synchronization completed. Date: {}, Batches Completed: {}, Graduated Students: {}, In Class: {}",
                today,
                completedBatchCount,
                completedCount,
                inClassCount
        );
    }
}