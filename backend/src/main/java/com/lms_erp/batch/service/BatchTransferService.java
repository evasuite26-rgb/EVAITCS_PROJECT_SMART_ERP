package com.lms_erp.batch.service;

import com.lms_erp.batch.dto.BatchTransferDtos.*;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchScheduleItem;
import com.lms_erp.batch.entity.BatchTransferHistory;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.repository.BatchScheduleItemRepository;
import com.lms_erp.batch.repository.BatchTransferHistoryRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.exception.HttpException;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.trainer.repository.StudentDropRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Transfers an actively enrolled student from one batch to another.
 *
 * The student keeps their single StudentBatch enrollment row (the system treats
 * it as one row per student), so the application, stage, credentials, attendance,
 * day-zero assessment and stage history all stay attached to the student. Only the
 * row's batch changes, which automatically moves the student between the batch
 * student lists and capacity counts. Every transfer is written to
 * student_batch_transfer_history.
 */
@Service
@RequiredArgsConstructor
public class BatchTransferService {

    private static final Set<String> ACTIVE_STAGES = Set.of("ENROLLED", "IN_CLASS");
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);

    private final StudentBatchRepository studentBatchRepository;
    private final BatchRepository batchRepository;
    private final BatchScheduleItemRepository batchScheduleItemRepository;
    private final BatchTransferHistoryRepository historyRepository;
    private final StudentDropRequestRepository dropRequestRepository;
    private final PersonRepository personRepository;
    private final CurrentUserService currentUserService;

    // =====================================================
    // TRANSFER OPTIONS (student summary + eligible batches)
    // =====================================================

    @Transactional(readOnly = true)
    public TransferOptionsResponse getTransferOptions(Long batchId, Long personId) {
        StudentBatch studentBatch = studentBatchRepository.findForTransferReadOnly(personId, batchId)
                .orElseThrow(() -> HttpException.notFound("Student is not enrolled in this batch."));
        ensureActiveEnrollment(studentBatch);

        Batch current = studentBatch.getBatch();
        LocalDate today = UtcDateTime.now().toLocalDate();

        List<BatchInfo> eligible = batchRepository
                .findTransferCandidateBatches(current.getProgram().getProgramId(), current.getBatchId(), today)
                .stream()
                .map(this::toBatchInfo)
                .toList();

        return new TransferOptionsResponse(
                personId,
                fullName(studentBatch.getStudentApplication().getPerson()),
                current.getProgram().getProgramName(),
                toBatchInfo(current),
                eligible
        );
    }

    // =====================================================
    // TRANSFER
    // =====================================================

    @Transactional
    public TransferResponse transfer(Long sourceBatchId, Long personId, TransferRequest request) {
        if (request == null || request.targetBatchId() == null) {
            throw HttpException.badRequest("Please select the new batch.");
        }
        Long targetBatchId = request.targetBatchId();
        if (targetBatchId.equals(sourceBatchId)) {
            throw HttpException.badRequest("The student is already in this batch.");
        }

        String reason = request.reason() == null ? null : request.reason().trim();
        if (reason != null && reason.isEmpty()) {
            reason = null;
        }
        if (reason != null && reason.length() > 500) {
            throw HttpException.badRequest("Transfer reason must not be more than 500 characters.");
        }

        // Locks the enrollment row. A repeated/duplicate submission waits here and then
        // finds the student no longer in the source batch.
        StudentBatch studentBatch = studentBatchRepository.findForTransfer(personId, sourceBatchId)
                .orElseThrow(() -> HttpException.conflict(
                        "Student is no longer enrolled in this batch. The transfer may already have been completed."));
        ensureActiveEnrollment(studentBatch);

        if (dropRequestRepository.findActiveRequest(studentBatch).isPresent()) {
            throw HttpException.conflict(
                    "This student has an open drop request. Resolve it before changing the batch.");
        }

        // Same row lock the enrollment flow uses, so capacity cannot be oversold.
        Batch target = batchRepository.findByIdForUpdate(targetBatchId)
                .orElseThrow(() -> HttpException.notFound("Selected batch was not found."));
        Batch source = studentBatch.getBatch();

        validateDestination(source, target, personId);

        studentBatch.setBatch(target);
        studentBatchRepository.save(studentBatch);

        LocalDateTime now = UtcDateTime.now();
        historyRepository.save(
                BatchTransferHistory.builder()
                        .studentBatchId(studentBatch.getStudentBatchId())
                        .studentPersonId(personId)
                        .previousBatchId(source.getBatchId())
                        .newBatchId(target.getBatchId())
                        .transferredAt(now)
                        .transferredByPersonId(currentUserService.getCurrentPersonId())
                        .reason(reason)
                        .build()
        );

        return new TransferResponse(
                "Student transferred from " + source.getBatchName() + " to " + target.getBatchName() + ".",
                personId,
                source.getBatchId(),
                target.getBatchId(),
                now
        );
    }

    // =====================================================
    // HISTORY
    // =====================================================

    @Transactional(readOnly = true)
    public List<TransferHistoryResponse> getBatchHistory(Long batchId) {
        return toHistoryResponses(
                historyRepository.findByPreviousBatchIdOrNewBatchIdOrderByTransferredAtDesc(batchId, batchId));
    }

    @Transactional(readOnly = true)
    public List<TransferHistoryResponse> getStudentHistory(Long personId) {
        return toHistoryResponses(historyRepository.findByStudentPersonIdOrderByTransferredAtDesc(personId));
    }

    // =====================================================
    // VALIDATION
    // =====================================================

    private void ensureActiveEnrollment(StudentBatch studentBatch) {
        String batchStage = stageName(studentBatch.getApplicationStage() == null
                ? null : studentBatch.getApplicationStage().getApplicationStageName());
        StudentApplication application = studentBatch.getStudentApplication();
        String applicationStage = stageName(application == null || application.getApplicationStage() == null
                ? null : application.getApplicationStage().getApplicationStageName());

        boolean active = ACTIVE_STAGES.contains(batchStage)
                && ACTIVE_STAGES.contains(applicationStage)
                && studentBatch.getDroppedDate() == null
                && studentBatch.getCompletedDate() == null;

        if (!active) {
            throw HttpException.badRequest(
                    "Only actively enrolled students (Enrolled / In Class) can be transferred.");
        }
    }

    private void validateDestination(Batch source, Batch target, Long personId) {
        String statusName = target.getBatchStatus() == null
                ? null : target.getBatchStatus().getBatchStatusName();
        if ("COMPLETED".equalsIgnoreCase(statusName)) {
            throw HttpException.badRequest("Cannot transfer a student to a completed batch.");
        }
        if ("CANCELLED".equalsIgnoreCase(statusName)) {
            throw HttpException.badRequest("Cannot transfer a student to a cancelled batch.");
        }
        LocalDate today = UtcDateTime.now().toLocalDate();
        if (target.getEndDate() != null && today.isAfter(target.getEndDate())) {
            throw HttpException.badRequest("Cannot transfer a student to a completed batch.");
        }

        Long sourceProgramId = source.getProgram() == null ? null : source.getProgram().getProgramId();
        Long targetProgramId = target.getProgram() == null ? null : target.getProgram().getProgramId();
        if (sourceProgramId == null || !sourceProgramId.equals(targetProgramId)) {
            throw HttpException.badRequest("The new batch must belong to the same program.");
        }

        if (studentBatchRepository.existsByStudentApplicationPersonPersonIdAndBatchBatchId(
                personId, target.getBatchId())) {
            throw HttpException.conflict("Student already has an enrollment record in the selected batch.");
        }

        if (target.getMaxStudents() == null) {
            throw HttpException.badRequest("The selected batch has no capacity configured.");
        }
        long strength = studentBatchRepository.countCurrentlyEnrolledStudentsByBatchId(target.getBatchId());
        if (strength >= target.getMaxStudents()) {
            throw HttpException.conflict("The selected batch is full.");
        }
    }

    // =====================================================
    // MAPPING
    // =====================================================

    private BatchInfo toBatchInfo(Batch batch) {
        int strength = (int) studentBatchRepository.countCurrentlyEnrolledStudentsByBatchId(batch.getBatchId());
        Integer max = batch.getMaxStudents();
        Integer available = max == null ? null : Math.max(0, max - strength);
        boolean full = max == null || strength >= max;

        return new BatchInfo(
                batch.getBatchId(),
                batch.getBatchCode(),
                batch.getBatchName(),
                batch.getProgram() == null ? null : batch.getProgram().getProgramName(),
                scheduleText(batch),
                batch.getStartDate(),
                batch.getEndDate(),
                max,
                strength,
                available,
                full
        );
    }

    /** Schedule slot (planned dates) from the existing batch schedule, else the batch dates. */
    private String scheduleText(Batch batch) {
        BatchScheduleItem item = batchScheduleItemRepository.findByBatchBatchId(batch.getBatchId()).orElse(null);
        if (item != null && item.getPlannedStartDate() != null && item.getPlannedEndDate() != null) {
            return "Slot " + item.getSequenceNumber() + ": "
                    + item.getPlannedStartDate().format(DATE_FORMAT) + " - "
                    + item.getPlannedEndDate().format(DATE_FORMAT);
        }
        if (batch.getStartDate() != null && batch.getEndDate() != null) {
            return batch.getStartDate().format(DATE_FORMAT) + " - " + batch.getEndDate().format(DATE_FORMAT);
        }
        return "Not scheduled";
    }

    private List<TransferHistoryResponse> toHistoryResponses(List<BatchTransferHistory> rows) {
        if (rows.isEmpty()) {
            return List.of();
        }
        Set<Long> batchIds = new java.util.HashSet<>();
        Set<Long> personIds = new java.util.HashSet<>();
        for (BatchTransferHistory row : rows) {
            batchIds.add(row.getPreviousBatchId());
            batchIds.add(row.getNewBatchId());
            personIds.add(row.getStudentPersonId());
            personIds.add(row.getTransferredByPersonId());
        }
        Map<Long, String> batchNames = batchRepository.findAllById(batchIds).stream()
                .collect(Collectors.toMap(Batch::getBatchId, Batch::getBatchName));
        Map<Long, String> personNames = personRepository.findAllById(personIds).stream()
                .collect(Collectors.toMap(Person::getPersonId, this::fullName));

        List<TransferHistoryResponse> result = new ArrayList<>();
        for (BatchTransferHistory row : rows) {
            result.add(new TransferHistoryResponse(
                    row.getTransferId(),
                    row.getStudentPersonId(),
                    personNames.getOrDefault(row.getStudentPersonId(), "-"),
                    row.getPreviousBatchId(),
                    batchNames.getOrDefault(row.getPreviousBatchId(), "-"),
                    row.getNewBatchId(),
                    batchNames.getOrDefault(row.getNewBatchId(), "-"),
                    row.getTransferredAt(),
                    row.getTransferredByPersonId(),
                    personNames.getOrDefault(row.getTransferredByPersonId(), "-"),
                    row.getReason()
            ));
        }
        return result;
    }

    private String stageName(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    private String fullName(Person person) {
        if (person == null) {
            return "-";
        }
        String name = Stream.of(person.getFirstName(), person.getMiddleName(), person.getLastName())
                .filter(v -> v != null && !v.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(" "));
        return name.isEmpty() ? "Person " + person.getPersonId() : name;
    }
}
