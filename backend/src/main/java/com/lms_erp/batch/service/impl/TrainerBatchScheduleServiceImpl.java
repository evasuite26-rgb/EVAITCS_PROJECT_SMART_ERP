package com.lms_erp.batch.service.impl;

import com.lms_erp.batch.dto.TrainerBatchScheduleCreateRequest;
import com.lms_erp.batch.dto.TrainerBatchScheduleItemResponse;
import com.lms_erp.batch.dto.TrainerBatchScheduleResponse;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchScheduleItem;
import com.lms_erp.batch.enums.BatchScheduleItemStatus;
import com.lms_erp.batch.entity.BatchStatusMaster;
import com.lms_erp.batch.entity.TrainerBatchSchedule;
import com.lms_erp.batch.enums.TrainerBatchScheduleStatus;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.repository.BatchScheduleItemRepository;
import com.lms_erp.batch.repository.BatchStatusRepository;
import com.lms_erp.batch.repository.TrainerBatchScheduleRepository;
import com.lms_erp.batch.service.TrainerBatchScheduleService;
// Added by Srishti Nigam - 24 Nov 2026 - generated batches get the same curriculum as the first batch
import com.lms_erp.batch.dto.BatchCurriculumAssignmentRequest;
import com.lms_erp.batch.repository.BatchCurriculumAssignmentRepository;
import com.lms_erp.batch.service.BatchCurriculumService;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.program.entity.Program;
import com.lms_erp.program.repository.ProgramRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TrainerBatchScheduleServiceImpl
        implements TrainerBatchScheduleService {

    private final TrainerBatchScheduleRepository trainerBatchScheduleRepository;
    private final BatchScheduleItemRepository batchScheduleItemRepository;
    private final BatchRepository batchRepository;
    private final ProgramRepository programRepository;
    private final EmployeeRepository employeeRepository;
    private final BatchStatusRepository batchStatusRepository;

    // Added by Srishti Nigam - 24 Nov 2026 - used to copy the first batch's curriculum to generated batches
    private final BatchCurriculumService batchCurriculumService;
    private final BatchCurriculumAssignmentRepository batchCurriculumAssignmentRepository;

    @Override
    public TrainerBatchScheduleResponse createSchedule(
            TrainerBatchScheduleCreateRequest request) {

        validateCreateRequest(request);

        Integer scheduleDurationMonths =
                request.getScheduleDurationMonths();

        if (scheduleDurationMonths == null
                || scheduleDurationMonths <= 0) {
            scheduleDurationMonths = 12;
        }

        Program program =
                programRepository.findById(request.getProgramId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Program not found: "
                                                + request.getProgramId()
                                )
                        );

        Employee trainer =
                employeeRepository.findById(request.getTrainerId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Trainer not found: "
                                                + request.getTrainerId()
                                )
                        );

        BatchStatusMaster status =
                batchStatusRepository.findById(request.getBatchStatusId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Batch status not found: "
                                                + request.getBatchStatusId()
                                )
                        );

        TrainerBatchSchedule schedule =
                new TrainerBatchSchedule();

        schedule.setTrainer(trainer);
        schedule.setProgram(program);
        schedule.setScheduleStartDate(
                request.getScheduleStartDate()
        );
        schedule.setScheduleDurationMonths(
                scheduleDurationMonths
        );
        schedule.setBatchDurationWeeks(
                request.getBatchDurationWeeks()
        );
        schedule.setStatus(TrainerBatchScheduleStatus.ACTIVE);
        schedule.setCreatedAt(UtcDateTime.now());
        schedule.setUpdatedAt(UtcDateTime.now());

        TrainerBatchSchedule savedSchedule =
                trainerBatchScheduleRepository.save(schedule);

        List<BatchScheduleItem> scheduleItems =
                new ArrayList<>();

        LocalDate currentStartDate =
                request.getScheduleStartDate();

        LocalDate scheduleEndBoundary =
                request.getScheduleStartDate()
                        .plusMonths(scheduleDurationMonths);

        int sequenceNumber = 1;

        while (currentStartDate.isBefore(scheduleEndBoundary)) {

            LocalDate currentEndDate =
                    currentStartDate
                            .plusWeeks(
                                    request.getBatchDurationWeeks()
                            )
                            .minusDays(1);

            Batch batch = new Batch();

            batch.setBatchCode(
                    generateBatchCode(
                            request.getBatchCode(),
                            sequenceNumber
                    )
            );

            batch.setBatchName(
                    program.getProgramName()
                            + " "
                            + currentStartDate.getMonth()
                            + " "
                            + currentStartDate.getYear()
                            + " Batch"
            );

            batch.setProgram(program);
            batch.setTrainer(trainer);
            batch.setBatchStatus(status);
            batch.setStartDate(currentStartDate);
            batch.setEndDate(currentEndDate);
            batch.setMinStudents(request.getMinStudents());
            batch.setMaxStudents(request.getMaxStudents());
            batch.setCreatedAt(UtcDateTime.now());

            Batch savedBatch =
                    batchRepository.save(batch);

            BatchScheduleItem item =
                    new BatchScheduleItem();

            item.setSchedule(savedSchedule);
            item.setBatch(savedBatch);
            item.setSequenceNumber(sequenceNumber);
            item.setPlannedStartDate(currentStartDate);
            item.setPlannedEndDate(currentEndDate);
            item.setStatus(BatchScheduleItemStatus.PLANNED);
            item.setCreatedAt(UtcDateTime.now());
            item.setUpdatedAt(UtcDateTime.now());

            scheduleItems.add(item);

            currentStartDate =
                    currentEndDate.plusDays(1);

            sequenceNumber++;
        }

        batchScheduleItemRepository.saveAll(scheduleItems);

        savedSchedule.setScheduleItems(scheduleItems);

        return mapToResponse(savedSchedule);
    }

    @Override
    public TrainerBatchScheduleResponse createScheduleForBatch(
            Batch firstBatch,
            Integer batchDurationWeeks) {

        if (firstBatch == null
                || firstBatch.getBatchId() == null) {
            throw new IllegalArgumentException(
                    "First batch is required"
            );
        }

        if (firstBatch.getTrainer() == null
                || firstBatch.getTrainer().getPersonId() == null) {
            throw new IllegalArgumentException(
                    "Trainer is required for schedule generation"
            );
        }

        if (firstBatch.getProgram() == null
                || firstBatch.getProgram().getProgramId() == null) {
            throw new IllegalArgumentException(
                    "Program is required for schedule generation"
            );
        }

        if (firstBatch.getStartDate() == null
                || firstBatch.getEndDate() == null) {
            throw new IllegalArgumentException(
                    "First batch dates are required"
            );
        }

        if (batchDurationWeeks == null
                || batchDurationWeeks <= 0) {
            throw new IllegalArgumentException(
                    "Batch duration must be greater than 0 weeks"
            );
        }

        LocalDate scheduleStartDate =
                firstBatch.getStartDate();

        LocalDate scheduleEndBoundary =
                scheduleStartDate.plusMonths(12);

        final int recurringBatchWeeks = 9;

        TrainerBatchSchedule schedule =
                new TrainerBatchSchedule();

        schedule.setTrainer(firstBatch.getTrainer());
        schedule.setProgram(firstBatch.getProgram());
        schedule.setScheduleStartDate(scheduleStartDate);
        schedule.setScheduleDurationMonths(12);
        schedule.setBatchDurationWeeks(recurringBatchWeeks);
        schedule.setStatus(TrainerBatchScheduleStatus.ACTIVE);
        schedule.setCreatedAt(UtcDateTime.now());
        schedule.setUpdatedAt(UtcDateTime.now());

        TrainerBatchSchedule savedSchedule =
                trainerBatchScheduleRepository.save(schedule);

        List<BatchScheduleItem> scheduleItems =
                new ArrayList<>();

        BatchScheduleItem firstItem =
                new BatchScheduleItem();

        firstItem.setSchedule(savedSchedule);
        firstItem.setBatch(firstBatch);
        firstItem.setSequenceNumber(1);
        firstItem.setPlannedStartDate(
                firstBatch.getStartDate()
        );
        firstItem.setPlannedEndDate(
                firstBatch.getEndDate()
        );
        firstItem.setStatus(BatchScheduleItemStatus.PLANNED);
        firstItem.setCreatedAt(UtcDateTime.now());
        firstItem.setUpdatedAt(UtcDateTime.now());

        scheduleItems.add(firstItem);

        // Added by Srishti Nigam - 24 Nov 2026 - Curriculum currently running on the first batch.
        // Every auto-generated batch keeps this same curriculum until the admin
        // creates/assigns a new curriculum version manually.
        Long firstBatchCurriculumVersionId =
                batchCurriculumAssignmentRepository
                        .findByBatchBatchIdAndActiveTrue(
                                firstBatch.getBatchId()
                        )
                        .map(assignment ->
                                assignment.getCurriculumVersion()
                                        .getCurriculumVersionId()
                        )
                        .orElse(null);

        LocalDate currentStartDate =
                firstBatch.getEndDate().plusDays(1);

        int sequenceNumber = 2;

        while (currentStartDate.isBefore(scheduleEndBoundary)) {

            LocalDate currentEndDate =
                    currentStartDate
                            .plusWeeks(recurringBatchWeeks)
                            .minusDays(1);

            Batch generatedBatch =
                    new Batch();

            generatedBatch.setBatchCode(
                    generateBatchCode(
                            firstBatch.getBatchCode(),
                            sequenceNumber
                    )
            );

            String programName =
                    firstBatch.getProgram().getProgramName();

            if (programName == null) {
                programName = "";
            }

            programName = programName.trim();

            generatedBatch.setBatchName(
                    programName
                            + " "
                            + currentStartDate.getMonth()
                            + " "
                            + currentStartDate.getYear()
                            + " Batch"
            );

            generatedBatch.setProgram(
                    firstBatch.getProgram()
            );

            generatedBatch.setTrainer(
                    firstBatch.getTrainer()
            );

            generatedBatch.setCounsellor(
                    firstBatch.getCounsellor()
            );

            generatedBatch.setBatchStatus(
                    firstBatch.getBatchStatus()
            );

            generatedBatch.setStartDate(
                    currentStartDate
            );

            generatedBatch.setEndDate(
                    currentEndDate
            );

            generatedBatch.setMinStudents(
                    firstBatch.getMinStudents()
            );

            generatedBatch.setMaxStudents(
                    firstBatch.getMaxStudents()
            );

            generatedBatch.setCreatedAt(UtcDateTime.now());

            Batch savedBatch =
                    batchRepository.save(generatedBatch);

            // Added by Srishti Nigam - 24 Nov 2026 - Assign the first batch's curriculum
            // to the auto-generated batch.
            if (firstBatchCurriculumVersionId != null) {
                batchCurriculumService.assignCurriculum(
                        BatchCurriculumAssignmentRequest.builder()
                                .batchId(savedBatch.getBatchId())
                                .curriculumVersionId(
                                        firstBatchCurriculumVersionId
                                )
                                .effectiveFrom(savedBatch.getStartDate())
                                .build()
                );
            }

            BatchScheduleItem item =
                    new BatchScheduleItem();

            item.setSchedule(savedSchedule);
            item.setBatch(savedBatch);
            item.setSequenceNumber(sequenceNumber);
            item.setPlannedStartDate(currentStartDate);
            item.setPlannedEndDate(currentEndDate);
            item.setStatus(BatchScheduleItemStatus.PLANNED);
            item.setCreatedAt(UtcDateTime.now());
            item.setUpdatedAt(UtcDateTime.now());

            scheduleItems.add(item);

            currentStartDate =
                    currentEndDate.plusDays(1);

            sequenceNumber++;
        }

        batchScheduleItemRepository.saveAll(scheduleItems);

        savedSchedule.setScheduleItems(scheduleItems);

        return mapToResponse(savedSchedule);
    }

    @Override
    public void rescheduleFollowingBatches(
            Batch editedBatch) {

        if (editedBatch == null
                || editedBatch.getBatchId() == null
                || editedBatch.getEndDate() == null) {
            return;
        }

        BatchScheduleItem editedItem =
                batchScheduleItemRepository
                        .findByBatchBatchId(
                                editedBatch.getBatchId()
                        )
                        .orElse(null);

        if (editedItem == null
                || editedItem.getSchedule() == null) {
            return;
        }

        TrainerBatchSchedule schedule =
                editedItem.getSchedule();

        int recurringWeeks =
                schedule.getBatchDurationWeeks() != null
                        && schedule.getBatchDurationWeeks() > 0
                        ? schedule.getBatchDurationWeeks()
                        : 9;

        List<BatchScheduleItem> followingItems =
                batchScheduleItemRepository
                        .findByScheduleScheduleIdAndSequenceNumberGreaterThanOrderBySequenceNumberAsc(
                                schedule.getScheduleId(),
                                editedItem.getSequenceNumber()
                        );

        editedItem.setPlannedStartDate(
                editedBatch.getStartDate()
        );

        editedItem.setPlannedEndDate(
                editedBatch.getEndDate()
        );

        editedItem.setUpdatedAt(UtcDateTime.now());

        if (editedItem.getSequenceNumber() != null
                && editedItem.getSequenceNumber() == 1) {

            schedule.setScheduleStartDate(
                    editedBatch.getStartDate()
            );

            schedule.setUpdatedAt(
                    UtcDateTime.now()
            );
        }

        LocalDate nextStartDate =
                editedBatch.getEndDate().plusDays(1);

        for (BatchScheduleItem item : followingItems) {

            Batch followingBatch =
                    item.getBatch();

            if (followingBatch == null) {
                continue;
            }

            LocalDate nextEndDate =
                    nextStartDate
                            .plusWeeks(recurringWeeks)
                            .minusDays(1);

            followingBatch.setStartDate(nextStartDate);
            followingBatch.setEndDate(nextEndDate);

            if (followingBatch.getProgram() == null) {
                followingBatch.setProgram(
                        schedule.getProgram()
                );
            }

            if (followingBatch.getTrainer() == null) {
                followingBatch.setTrainer(
                        schedule.getTrainer()
                );
            }

            item.setPlannedStartDate(nextStartDate);
            item.setPlannedEndDate(nextEndDate);
            item.setUpdatedAt(UtcDateTime.now());

            nextStartDate =
                    nextEndDate.plusDays(1);
        }

        if (!followingItems.isEmpty()) {

            batchScheduleItemRepository.saveAll(
                    followingItems
            );

            List<Batch> followingBatches =
                    new ArrayList<>();

            for (BatchScheduleItem item : followingItems) {

                Batch batch = item.getBatch();

                if (batch != null) {
                    followingBatches.add(batch);
                }
            }

            if (!followingBatches.isEmpty()) {
                batchRepository.saveAll(
                        followingBatches
                );
            }
        }

        batchScheduleItemRepository.save(
                editedItem
        );

        trainerBatchScheduleRepository.save(
                schedule
        );
    }

    @Override
    public void extendScheduleForApprovedLeave(
            Long trainerPersonId,
            LocalDate leaveStartDate,
            LocalDate leaveEndDate) {

        if (trainerPersonId == null
                || leaveStartDate == null
                || leaveEndDate == null
                || leaveEndDate.isBefore(leaveStartDate)) {
            return;
        }

        long leaveDays =
                ChronoUnit.DAYS.between(
                        leaveStartDate,
                        leaveEndDate
                ) + 1;

        if (leaveDays <= 0) {
            return;
        }

        List<TrainerBatchSchedule> schedules =
                trainerBatchScheduleRepository
                        .findByTrainerPersonIdAndStatus(
                                trainerPersonId,
                                TrainerBatchScheduleStatus.ACTIVE
                        );

        for (TrainerBatchSchedule schedule : schedules) {

            List<BatchScheduleItem> items =
                    batchScheduleItemRepository
                            .findByScheduleScheduleIdOrderBySequenceNumberAsc(
                                    schedule.getScheduleId()
                            );

            if (items.isEmpty()) {
                continue;
            }

            BatchScheduleItem affectedItem = null;

            for (BatchScheduleItem item : items) {

                if (item.getPlannedEndDate() != null
                        && !item.getPlannedEndDate()
                        .isBefore(leaveStartDate)) {

                    affectedItem = item;
                    break;
                }
            }

            if (affectedItem == null) {
                continue;
            }

            final BatchScheduleItem firstAffectedItem =
                    affectedItem;

            LocalDate nextStartDate;

            boolean leaveStartsBeforeOrOnBatchStart =
                    firstAffectedItem.getPlannedStartDate() != null
                            && !leaveStartDate.isAfter(
                            firstAffectedItem
                                    .getPlannedStartDate()
                    );

            if (leaveStartsBeforeOrOnBatchStart) {

                LocalDate newStart =
                        firstAffectedItem
                                .getPlannedStartDate()
                                .plusDays(leaveDays);

                LocalDate newEnd =
                        firstAffectedItem
                                .getPlannedEndDate()
                                .plusDays(leaveDays);

                firstAffectedItem.setPlannedStartDate(
                        newStart
                );

                firstAffectedItem.setPlannedEndDate(
                        newEnd
                );

                Batch batch =
                        firstAffectedItem.getBatch();

                if (batch != null) {
                    batch.setStartDate(newStart);
                    batch.setEndDate(newEnd);
                }

                nextStartDate =
                        newEnd.plusDays(1);

            } else {

                LocalDate newEnd =
                        firstAffectedItem
                                .getPlannedEndDate()
                                .plusDays(leaveDays);

                firstAffectedItem.setPlannedEndDate(
                        newEnd
                );

                Batch batch =
                        firstAffectedItem.getBatch();

                if (batch != null) {
                    batch.setEndDate(newEnd);
                }

                nextStartDate =
                        newEnd.plusDays(1);
            }

            firstAffectedItem.setUpdatedAt(
                    UtcDateTime.now()
            );

            int recurringWeeks =
                    schedule.getBatchDurationWeeks() != null
                            && schedule.getBatchDurationWeeks() > 0
                            ? schedule.getBatchDurationWeeks()
                            : 9;

            List<Batch> affectedBatches =
                    new ArrayList<>();

            for (BatchScheduleItem item : items) {

                if (item == firstAffectedItem) {
                    continue;
                }

                Integer itemSequence =
                        item.getSequenceNumber();

                Integer affectedSequence =
                        firstAffectedItem
                                .getSequenceNumber();

                if (itemSequence == null
                        || affectedSequence == null
                        || itemSequence <= affectedSequence) {
                    continue;
                }

                Batch batch =
                        item.getBatch();

                if (batch == null) {
                    continue;
                }

                LocalDate newStart =
                        nextStartDate;

                LocalDate newEnd =
                        newStart
                                .plusWeeks(recurringWeeks)
                                .minusDays(1);

                batch.setStartDate(newStart);
                batch.setEndDate(newEnd);

                item.setPlannedStartDate(newStart);
                item.setPlannedEndDate(newEnd);
                item.setUpdatedAt(UtcDateTime.now());

                affectedBatches.add(batch);

                nextStartDate =
                        newEnd.plusDays(1);
            }

            if (firstAffectedItem.getBatch() != null) {
                affectedBatches.add(
                        firstAffectedItem.getBatch()
                );
            }

            if (firstAffectedItem.getSequenceNumber() != null
                    && firstAffectedItem.getSequenceNumber() == 1) {

                schedule.setScheduleStartDate(
                        firstAffectedItem
                                .getPlannedStartDate()
                );
            }

            schedule.setUpdatedAt(
                    UtcDateTime.now()
            );

            batchScheduleItemRepository.saveAll(items);

            if (!affectedBatches.isEmpty()) {
                batchRepository.saveAll(
                        affectedBatches
                );
            }

            trainerBatchScheduleRepository.save(
                    schedule
            );
        }
    }

    private void validateCreateRequest(
            TrainerBatchScheduleCreateRequest request) {

        if (request == null) {
            throw new RuntimeException(
                    "Schedule request cannot be null"
            );
        }

        if (request.getProgramId() == null) {
            throw new RuntimeException(
                    "Program is required"
            );
        }

        if (request.getTrainerId() == null) {
            throw new RuntimeException(
                    "Trainer is required"
            );
        }

        if (request.getScheduleStartDate() == null) {
            throw new RuntimeException(
                    "Schedule start date is required"
            );
        }

        if (request.getBatchDurationWeeks() == null
                || request.getBatchDurationWeeks() <= 0) {
            throw new RuntimeException(
                    "Batch duration must be greater than 0 weeks"
            );
        }

        if (request.getBatchStatusId() == null) {
            throw new RuntimeException(
                    "Batch status is required"
            );
        }

        if (request.getMinStudents() == null
                || request.getMaxStudents() == null) {
            throw new RuntimeException(
                    "Minimum and maximum students are required"
            );
        }

        if (request.getMaxStudents()
                < request.getMinStudents()) {
            throw new RuntimeException(
                    "Max students cannot be less than min students"
            );
        }
    }

    private String generateBatchCode(
            String baseBatchCode,
            int sequenceNumber) {

        if (baseBatchCode == null
                || baseBatchCode.isBlank()) {
            return "BATCH-" + sequenceNumber;
        }

        return baseBatchCode.trim()
                + "-"
                + sequenceNumber;
    }

    @Override
    @Transactional(readOnly = true)
    public TrainerBatchScheduleResponse getSchedule(
            Long scheduleId) {

        TrainerBatchSchedule schedule =
                trainerBatchScheduleRepository
                        .findById(scheduleId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Trainer batch schedule not found: "
                                                + scheduleId
                                )
                        );

        return mapToResponse(schedule);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TrainerBatchScheduleResponse>
    getSchedulesByTrainer(Long trainerId) {

        return trainerBatchScheduleRepository
                .findByTrainerPersonId(trainerId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TrainerBatchScheduleResponse
    getActiveScheduleByTrainer(Long trainerId) {

        return trainerBatchScheduleRepository
                .findByTrainerPersonIdAndStatus(
                        trainerId,
                        TrainerBatchScheduleStatus.ACTIVE
                )
                .stream()
                .findFirst()
                .map(this::mapToResponse)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Active trainer schedule not found"
                        )
                );
    }

    private TrainerBatchScheduleResponse
    mapToResponse(
            TrainerBatchSchedule schedule) {

        List<TrainerBatchScheduleItemResponse> items =
                schedule.getScheduleItems()
                        .stream()
                        .map(this::mapItemToResponse)
                        .toList();

        return TrainerBatchScheduleResponse
                .builder()
                .scheduleId(
                        schedule.getScheduleId()
                )
                .trainerId(
                        schedule.getTrainer() != null
                                ? schedule.getTrainer().getPersonId()
                                : null
                )
                .trainerName(
                        getTrainerName(
                                schedule.getTrainer()
                        )
                )
                .programId(
                        schedule.getProgram() != null
                                ? schedule.getProgram().getProgramId()
                                : null
                )
                .programName(
                        schedule.getProgram() != null
                                ? schedule.getProgram().getProgramName()
                                : null
                )
                .scheduleStartDate(
                        schedule.getScheduleStartDate()
                )
                .scheduleDurationMonths(
                        schedule.getScheduleDurationMonths()
                )
                .batchDurationWeeks(
                        schedule.getBatchDurationWeeks()
                )
                .status(
                        schedule.getStatus() != null
                                ? schedule.getStatus().name()
                                : null
                )
                .batches(items)
                .build();
    }

    private TrainerBatchScheduleItemResponse
    mapItemToResponse(
            BatchScheduleItem item) {

        Batch batch =
                item.getBatch();

        return TrainerBatchScheduleItemResponse
                .builder()
                .scheduleItemId(
                        item.getScheduleItemId()
                )
                .batchId(
                        batch != null
                                ? batch.getBatchId()
                                : null
                )
                .batchCode(
                        batch != null
                                ? batch.getBatchCode()
                                : null
                )
                .batchName(
                        batch != null
                                ? batch.getBatchName()
                                : null
                )
                .sequenceNumber(
                        item.getSequenceNumber()
                )
                .plannedStartDate(
                        item.getPlannedStartDate()
                )
                .plannedEndDate(
                        item.getPlannedEndDate()
                )
                .status(
                        item.getStatus() != null
                                ? item.getStatus().name()
                                : null
                )
                .build();
    }

    private String getTrainerName(
            Employee trainer) {

        if (trainer == null
                || trainer.getPerson() == null) {
            return null;
        }

        String firstName =
                trainer.getPerson().getFirstName();

        String lastName =
                trainer.getPerson().getLastName();

        return (
                (firstName != null ? firstName : "")
                        + " "
                        + (lastName != null ? lastName : "")
        ).trim();
    }
}