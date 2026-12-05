package com.lms_erp.candidatecoordinator.service;

import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorAssignment;
import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorCallLog;
import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorFollowupTask;
import com.lms_erp.candidatecoordinator.repository.CandidateCoordinatorAssignmentRepository;
import com.lms_erp.candidatecoordinator.repository.CandidateCoordinatorCallLogRepository;
import com.lms_erp.candidatecoordinator.repository.CandidateCoordinatorFollowupTaskRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonContact;
import com.lms_erp.person.repository.PersonContactRepository;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.sales.entity.SalesStudentAssignment;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import com.lms_erp.sales.repository.SalesStudentAssignmentRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentApplicationStageHistory;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentApplicationStageHistoryRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CandidateCoordinatorSchedulerService {

    private final CandidateCoordinatorAssignmentRepository assignmentRepository;
    private final CandidateCoordinatorFollowupTaskRepository taskRepository;
    private final CandidateCoordinatorCallLogRepository callLogRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final StudentApplicationStageHistoryRepository stageHistoryRepository;
    private final SalesStudentAssignmentRepository salesAssignmentRepository;
    private final PersonRepository personRepository;
    private final CurrentUserService currentUserService;
    private final EmployeeRepository employeeRepository;
    private final NotificationService notificationService;
    private final StudentBatchRepository studentBatchRepository;
    private final UserRepository userRepository;
    private final PersonContactRepository personContactRepository;

    private static final org.slf4j.Logger log =
            org.slf4j.LoggerFactory.getLogger(CandidateCoordinatorSchedulerService.class);

    public record TaskRow(
            Long taskId,
            Long assignmentId,
            Long personId,
            String candidateName,
            String candidateEmail,
            String candidatePhone,
            String phase,
            LocalDate scheduledDate,
            String taskStatus
    ) {}

    public record CallHistoryRow(
            Long callLogId,
            Long taskId,
            Long personId,
            String candidateName,
            String candidateEmail,
            String candidatePhone,
            String phase,
            String callOutcome,
            String remarks,
            LocalDate callbackDate,
            LocalDateTime calledAt
    ) {}

    public record CallRequest(
            @jakarta.validation.constraints.NotNull
            CandidateCoordinatorCallLog.CallOutcome callOutcome,

            @jakarta.validation.constraints.Size(max = 5000)
            String remarks,

            LocalDate callbackDate
    ) {}

    private record PhaseInfo(
            CandidateCoordinatorFollowupTask.FollowupPhase phase,
            LocalDate startDate
    ) {}

    /*
- Called by assignment service immediately after a new assignment
- is saved, so the coordinator does not have to wait until midnight.
     */
    @Transactional
    public void generateForAssignment(
            CandidateCoordinatorAssignment assignment,
            LocalDate today
    ) {

        if (assignment == null || assignment.getAssignmentId() == null) {
            return;
        }

        Long candidatePersonId =
                assignment.getCandidate().getPersonId();

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonId(candidatePersonId)
                        .orElse(null);

        if (application == null || application.getApplicationStage() == null) {
            return;
        }

        PhaseInfo phaseInfo = resolveCurrentPhase(
                assignment,
                candidatePersonId,
                application,
                today
        );

        if (phaseInfo == null || phaseInfo.startDate() == null) {

            List<CandidateCoordinatorFollowupTask> pendingTasks =
                    taskRepository.findByAssignmentAssignmentIdAndTaskStatus(
                            assignment.getAssignmentId(),
                            CandidateCoordinatorFollowupTask.TaskStatus.PENDING
                    );

            pendingTasks.forEach(task ->
                    task.setTaskStatus(
                            CandidateCoordinatorFollowupTask.TaskStatus.CANCELLED
                    )
            );

            if (!pendingTasks.isEmpty()) {
                taskRepository.saveAll(pendingTasks);
            }

            return;
        }

        cancelPendingTasksFromOldPhases(
                assignment.getAssignmentId(),
                phaseInfo.phase()
        );

        switch (phaseInfo.phase()) {
            case IN_CLASS -> generateMonthlyTasks(
                    assignment,
                    phaseInfo,
                    today,
                    new int[]{1, 15}
            );

            case SALES -> generateMonthlyTasks(
                    assignment,
                    phaseInfo,
                    today,
                    new int[]{1, 10, 20}
            );

            case PLACED -> generatePlacedTasks(
                    assignment,
                    phaseInfo,
                    today
            );
        }
    }

    // Added by Shweta - 2026-11-27
    // Batch-linked assignments use batch start/end dates.
    // Manual legacy assignments retain stage-history fallback.
    private PhaseInfo resolveCurrentPhase(
            CandidateCoordinatorAssignment assignment,
            Long candidatePersonId,
            StudentApplication application,
            LocalDate today
    ) {

        String currentStage = application.getApplicationStage()
                .getApplicationStageName()
                .trim()
                .toUpperCase();

        // PLACED always takes precedence.
        if ("PLACED".equals(currentStage)) {

            StudentApplicationStageHistory placedHistory =
                    stageHistoryRepository
                            .findFirstByStudentApplication_PersonIdAndNewStage_ApplicationStageNameIgnoreCaseOrderByChangedAtDescHistoryIdDesc(
                                    candidatePersonId,
                                    "PLACED"
                            )
                            .orElse(null);

            if (placedHistory == null || placedHistory.getChangedAt() == null) {
                return null;
            }

            return new PhaseInfo(
                    CandidateCoordinatorFollowupTask.FollowupPhase.PLACED,
                    placedHistory.getChangedAt().toLocalDate()
            );
        }

        // Active Sales assignment is the Sales phase anchor.
        SalesStudentAssignment salesAssignment =
                salesAssignmentRepository
                        .findFirstByStudentPersonIdAndAssignmentStatusOrderByAssignedAtDesc(
                                candidatePersonId,
                                SalesAssignmentStatus.ACTIVE
                        )
                        .orElse(null);

        if (salesAssignment != null) {

            if (salesAssignment.getAssignedAt() == null) {
                return null;
            }

            return new PhaseInfo(
                    CandidateCoordinatorFollowupTask.FollowupPhase.SALES,
                    salesAssignment.getAssignedAt().toLocalDate()
            );
        }

        // Added by Shweta - 2026-11-27
        // Batch-linked assignments use batch dates and validate both enrollment stages.
        StudentBatch studentBatch = assignment.getStudentBatch();

        if (studentBatch != null && studentBatch.getBatch() != null) {

            if (!isValidScheduledEnrollment(studentBatch, today)) {
                return null;
            }

            if (!isEligibleEnrollmentStage(currentStage)) {
                return null;
            }

            LocalDate batchStart = studentBatch.getBatch().getStartDate();
            LocalDate batchEnd = studentBatch.getBatch().getEndDate();

            if (batchStart == null
                    || today.isBefore(batchStart.plusDays(56))
                    || (batchEnd != null && today.isAfter(batchEnd))) {
                return null;
            }

            return new PhaseInfo(
                    CandidateCoordinatorFollowupTask.FollowupPhase.IN_CLASS,
                    batchStart
            );
        }

        // Backward compatibility for existing manual IN_CLASS assignments.
        if ("IN_CLASS".equals(currentStage)) {

            StudentApplicationStageHistory inClassHistory =
                    stageHistoryRepository
                            .findFirstByStudentApplication_PersonIdAndNewStage_ApplicationStageNameIgnoreCaseOrderByChangedAtDescHistoryIdDesc(
                                    candidatePersonId,
                                    "IN_CLASS"
                            )
                            .orElse(null);

            if (inClassHistory == null || inClassHistory.getChangedAt() == null) {
                return null;
            }

            return new PhaseInfo(
                    CandidateCoordinatorFollowupTask.FollowupPhase.IN_CLASS,
                    inClassHistory.getChangedAt().toLocalDate()
            );
        }

        return null;
    }

    private void cancelPendingTasksFromOldPhases(
            Long assignmentId,
            CandidateCoordinatorFollowupTask.FollowupPhase currentPhase
    ) {

        List<CandidateCoordinatorFollowupTask> pendingTasks =
                taskRepository.findByAssignmentAssignmentIdAndTaskStatus(
                        assignmentId,
                        CandidateCoordinatorFollowupTask.TaskStatus.PENDING
                );

        List<CandidateCoordinatorFollowupTask> tasksToCancel =
                pendingTasks.stream()
                        .filter(task -> task.getPhase() != currentPhase)
                        .toList();

        /*
- Preserve all call-log records.
- Only the task status changes.
         */
        tasksToCancel.forEach(task ->
                task.setTaskStatus(
                        CandidateCoordinatorFollowupTask.TaskStatus.CANCELLED
                )
        );

        if (!tasksToCancel.isEmpty()) {
            taskRepository.saveAll(tasksToCancel);
        }
    }

    private void generateMonthlyTasks(
            CandidateCoordinatorAssignment assignment,
            PhaseInfo phaseInfo,
            LocalDate today,
            int[] days
    ) {

        /*
- Generate current month + next two months.
- Daily execution keeps this rolling window populated.
         */
        YearMonth currentMonth = YearMonth.from(today);

        for (int monthOffset = 0; monthOffset <= 2; monthOffset++) {

            YearMonth month = currentMonth.plusMonths(monthOffset);

            for (int day : days) {

                if (day > month.lengthOfMonth()) {
                    continue;
                }

                LocalDate scheduledDate = month.atDay(day);

                // Added by Shweta - 2026-11-27
                // Never schedule IN_CLASS calls after the linked batch ends.
                if (phaseInfo.phase()
                        == CandidateCoordinatorFollowupTask.FollowupPhase.IN_CLASS
                        && assignment.getStudentBatch() != null
                        && assignment.getStudentBatch().getBatch().getEndDate() != null
                        && scheduledDate.isAfter(
                        assignment.getStudentBatch().getBatch().getEndDate()
                )) {
                    continue;
                }

                if (scheduledDate.isBefore(today)
                        || scheduledDate.isBefore(phaseInfo.startDate())) {
                    continue;
                }

                insertTaskIfAbsent(
                        assignment.getAssignmentId(),
                        phaseInfo.phase(),
                        scheduledDate
                );
            }
        }
    }

    private void generatePlacedTasks(
            CandidateCoordinatorAssignment assignment,
            PhaseInfo phaseInfo,
            LocalDate today
    ) {

        LocalDate placedDate = phaseInfo.startDate();

        LocalDate day90 = placedDate.plusDays(90);
        LocalDate day180 = placedDate.plusDays(180);
        LocalDate day270 = placedDate.plusDays(270);

        LocalDate day370 = placedDate.plusDays(370);

        /*
- Day 370 must be Monday.
- If it is not Monday, move to the first Monday after day 370.
         */
        while (day370.getDayOfWeek() != DayOfWeek.MONDAY) {
            day370 = day370.plusDays(1);
        }

        List<LocalDate> milestones = List.of(
                day90,
                day180,
                day270,
                day370
        );

        for (LocalDate scheduledDate : milestones) {

            if (scheduledDate.isBefore(today)
                    || scheduledDate.isBefore(placedDate)) {
                continue;
            }

            insertTaskIfAbsent(
                    assignment.getAssignmentId(),
                    CandidateCoordinatorFollowupTask.FollowupPhase.PLACED,
                    scheduledDate
            );
        }
    }

    private void insertTaskIfAbsent(
            Long assignmentId,
            CandidateCoordinatorFollowupTask.FollowupPhase phase,
            LocalDate scheduledDate
    ) {

        taskRepository.insertTaskIfAbsent(
                assignmentId,
                phase.name(),
                scheduledDate
        );
    }

    // =========================================================
    // COORDINATOR TASK LIST
    // =========================================================

    @Transactional(readOnly = true)
    public List<TaskRow> getMyTasks(
            LocalDate fromDate,
            LocalDate toDate
    ) {

        Long coordinatorPersonId = currentUserService.getCurrentPersonId();
        List<CandidateCoordinatorFollowupTask> allTasks = new ArrayList<>();

        for (CandidateCoordinatorFollowupTask.TaskStatus status :
                List.of(
                        CandidateCoordinatorFollowupTask.TaskStatus.PENDING,
                        CandidateCoordinatorFollowupTask.TaskStatus.ESCALATED
                )) {

            allTasks.addAll(
                    taskRepository
                            .findByAssignmentCoordinatorPersonIdAndTaskStatusAndScheduledDateBetweenOrderByScheduledDateAsc(
                                    coordinatorPersonId,
                                    status,
                                    fromDate,
                                    toDate
                            )
            );
        }

        allTasks.sort(Comparator.comparing(
                CandidateCoordinatorFollowupTask::getScheduledDate
        ));

        Map<Long, List<PersonContact>> contactsByCandidate =
                loadContactsForTasks(allTasks);

        return allTasks.stream()
                .map(task -> toTaskRow(task, contactsByCandidate))
                .toList();
    }

    private TaskRow toTaskRow(
            CandidateCoordinatorFollowupTask task,
            Map<Long, List<PersonContact>> contactsByCandidate
    ) {

        Person candidate = task.getAssignment().getCandidate();
        List<PersonContact> contacts = contactsByCandidate.getOrDefault(
                candidate.getPersonId(), List.of()
        );

        return new TaskRow(
                task.getTaskId(),
                task.getAssignment().getAssignmentId(),
                candidate.getPersonId(),
                fullName(candidate),
                preferredContact(contacts, "PRIMARY_EMAIL", "ALTERNATE_EMAIL"),
                preferredContact(contacts, "PRIMARY_PHONE", "ALTERNATE_PHONE"),
                task.getPhase().name(),
                task.getScheduledDate(),
                task.getTaskStatus().name()
        );
    }

    // =========================================================
    // CALL LOGGING
    // =========================================================

    @Transactional
    public Long logCall(Long taskId, CallRequest request) {

        if (request == null || request.callOutcome() == null) {
            throw new IllegalArgumentException("Call outcome is required.");
        }

        if (request.remarks() != null && request.remarks().length() > 5000) {
            throw new IllegalArgumentException("Remarks cannot exceed 5000 characters.");
        }

        Long coordinatorPersonId = currentUserService.getCurrentPersonId();

        CandidateCoordinatorFollowupTask task =
                taskRepository.findById(taskId)
                        .orElseThrow(() ->
                                new IllegalArgumentException("Follow-up task not found.")
                        );

        if (!task.getAssignment().getCoordinator().getPersonId()
                .equals(coordinatorPersonId)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You are not allowed to log calls for this candidate."
            );
        }

        if (task.getTaskStatus() == CandidateCoordinatorFollowupTask.TaskStatus.CANCELLED
                || task.getTaskStatus() == CandidateCoordinatorFollowupTask.TaskStatus.COMPLETED) {
            throw new IllegalArgumentException(
                    "This follow-up task is already closed."
            );
        }

        LocalDate today = LocalDate.now(Clock.systemUTC());
        if (task.getScheduledDate().isAfter(today)) {
            throw new IllegalArgumentException(
                    "This call can only be logged on or after its scheduled date."
            );
        }
        if (request.callOutcome()
                == CandidateCoordinatorCallLog.CallOutcome.CALLBACK_REQUESTED) {

            if (request.callbackDate() == null) {
                throw new IllegalArgumentException(
                        "Callback date is required when callback is requested."
                );
            }

            if (!request.callbackDate().isAfter(today)) {
                throw new IllegalArgumentException(
                        "Callback date must be a future date."
                );
            }
        } else if (request.callbackDate() != null) {
            throw new IllegalArgumentException(
                    "Callback date is only allowed for CALLBACK_REQUESTED."
            );
        }

        Person caller = personRepository.findById(coordinatorPersonId)
                .orElseThrow(() ->
                        new IllegalStateException("Coordinator person record not found.")
                );

        CandidateCoordinatorCallLog log =
                CandidateCoordinatorCallLog.builder()
                        .task(task)
                        .calledBy(caller)
                        .callOutcome(request.callOutcome())
                        .remarks(request.remarks() == null
                                ? null
                                : request.remarks().trim())
                        .callbackDate(request.callbackDate())
                        .calledAt(UtcDateTime.now())
                        .build();

        callLogRepository.save(log);

        switch (request.callOutcome()) {

            case ANSWERED -> task.setTaskStatus(
                    CandidateCoordinatorFollowupTask.TaskStatus.COMPLETED
            );

            case CALLBACK_REQUESTED -> {
                /*
- Close this call task and create a new callback obligation.
- If a task already exists on that date, reuse it.
                 */
                task.setTaskStatus(
                        CandidateCoordinatorFollowupTask.TaskStatus.COMPLETED
                );

                CandidateCoordinatorFollowupTask callbackTask =
                        taskRepository
                                .findByAssignmentAssignmentIdAndPhaseAndScheduledDate(
                                        task.getAssignment().getAssignmentId(),
                                        task.getPhase(),
                                        request.callbackDate()
                                )
                                .orElse(null);

                if (callbackTask == null) {

                    insertTaskIfAbsent(
                            task.getAssignment().getAssignmentId(),
                            task.getPhase(),
                            request.callbackDate()
                    );

                } else if (
                        callbackTask.getTaskStatus()
                                == CandidateCoordinatorFollowupTask.TaskStatus.CANCELLED
                                || callbackTask.getTaskStatus()
                                == CandidateCoordinatorFollowupTask.TaskStatus.COMPLETED
                ) {
                    callbackTask.setTaskStatus(
                            CandidateCoordinatorFollowupTask.TaskStatus.PENDING
                    );
                    taskRepository.save(callbackTask);
                }
            }

            case COMPLAINT -> task.setTaskStatus(
                    CandidateCoordinatorFollowupTask.TaskStatus.ESCALATED
            );

            /*
- NO_ANSWER / BUSY / WRONG_NUMBER / OTHER
- are not successful conversations.
- Keep task pending so it remains visible for retry.
             */
            case NO_ANSWER, BUSY, WRONG_NUMBER, OTHER -> {
                // Keep PENDING / ESCALATED status unchanged.
            }
        }

        taskRepository.save(task);

        return log.getCallLogId();
    }

    // =========================================================
    // CALL HISTORY
    // =========================================================

    @Transactional(readOnly = true)
    public List<CallHistoryRow> getMyCallHistory() {

        Long coordinatorPersonId = currentUserService.getCurrentPersonId();
        List<CandidateCoordinatorCallLog> logs = callLogRepository
                .findTop100ByTaskAssignmentCoordinatorPersonIdOrderByCalledAtDesc(
                        coordinatorPersonId
                );

        List<CandidateCoordinatorFollowupTask> tasks = logs.stream()
                .map(CandidateCoordinatorCallLog::getTask)
                .toList();
        Map<Long, List<PersonContact>> contactsByCandidate =
                loadContactsForTasks(tasks);

        return logs.stream()
                .map(logEntry -> {
                    CandidateCoordinatorFollowupTask task = logEntry.getTask();
                    Person candidate = task.getAssignment().getCandidate();
                    List<PersonContact> contacts = contactsByCandidate.getOrDefault(
                            candidate.getPersonId(), List.of()
                    );

                    return new CallHistoryRow(
                            logEntry.getCallLogId(),
                            task.getTaskId(),
                            candidate.getPersonId(),
                            fullName(candidate),
                            preferredContact(contacts, "PRIMARY_EMAIL", "ALTERNATE_EMAIL"),
                            preferredContact(contacts, "PRIMARY_PHONE", "ALTERNATE_PHONE"),
                            task.getPhase().name(),
                            logEntry.getCallOutcome().name(),
                            logEntry.getRemarks(),
                            logEntry.getCallbackDate(),
                            logEntry.getCalledAt()
                    );
                })
                .toList();
    }

    private Map<Long, List<PersonContact>> loadContactsForTasks(
            Collection<CandidateCoordinatorFollowupTask> tasks
    ) {
        Set<Long> candidateIds = tasks.stream()
                .map(task -> task.getAssignment().getCandidate().getPersonId())
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        if (candidateIds.isEmpty()) {
            return Map.of();
        }

        return personContactRepository.findByPersonPersonIdIn(candidateIds)
                .stream()
                .collect(Collectors.groupingBy(
                        contact -> contact.getPerson().getPersonId()
                ));
    }

    private String preferredContact(
            List<PersonContact> contacts,
            String primaryType,
            String alternateType
    ) {
        if (contacts == null || contacts.isEmpty()) {
            return null;
        }

        return contacts.stream()
                .filter(contact -> contact.getContactType() != null)
                .filter(contact -> contact.getContactValue() != null
                        && !contact.getContactValue().isBlank())
                .filter(contact -> {
                    String type = contact.getContactType().getContactTypeName();
                    return primaryType.equalsIgnoreCase(type)
                            || alternateType.equalsIgnoreCase(type);
                })
                .sorted((left, right) -> {
                    String leftType = left.getContactType().getContactTypeName();
                    String rightType = right.getContactType().getContactTypeName();
                    int typePriority = Integer.compare(
                            contactPriority(rightType, primaryType),
                            contactPriority(leftType, primaryType)
                    );
                    if (typePriority != 0) return typePriority;
                    return Boolean.compare(
                            Boolean.TRUE.equals(right.getIsPrimary()),
                            Boolean.TRUE.equals(left.getIsPrimary())
                    );
                })
                .map(contact -> contact.getContactValue().trim())
                .findFirst()
                .orElse(null);
    }

    private int contactPriority(String type, String primaryType) {
        return primaryType.equalsIgnoreCase(type) ? 1 : 0;
    }

    private String fullName(Person person) {

        return java.util.stream.Stream.of(
                        person.getFirstName(),
                        person.getMiddleName(),
                        person.getLastName()
                )
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .collect(java.util.stream.Collectors.joining(" "));
    }

    // Added by Shweta - 2026-12-02
    // Automatic Week-9 round-robin allocation. The coordinator rows and
    // eligible StudentBatch rows are pessimistically locked by repositories,
    // making the allocator safe when more than one application instance runs.
    private void assignWeekNineCandidates(LocalDate today) {

        List<User> coordinators = userRepository
                .findActiveCandidateCoordinatorsForUpdate()
                .stream()
                .filter(user -> user.getPerson() != null)
                .filter(user -> employeeRepository.existsById(user.getPerson().getPersonId()))
                .sorted(Comparator.comparing(user -> user.getPerson().getPersonId()))
                .toList();

        if (coordinators.isEmpty()) {
            log.warn("Week-9 Candidate Coordinator allocation skipped: no active, unlocked coordinators.");
            return;
        }

        LocalDate weekNineDate = today.minusDays(56);
        List<StudentBatch> eligibleEnrollments =
                studentBatchRepository.findEligibleWeekNineEnrollmentsForUpdate(
                        weekNineDate,
                        today
                );

        if (eligibleEnrollments.isEmpty()) {
            return;
        }

        Long lastCoordinatorPersonId = assignmentRepository
                .findTopByStudentBatchIsNotNullOrderByAssignmentIdDesc()
                .map(assignment -> assignment.getCoordinator().getPersonId())
                .orElse(null);

        int nextIndex = findNextCoordinatorIndex(coordinators, lastCoordinatorPersonId);

        for (StudentBatch enrollment : eligibleEnrollments) {

            Long studentBatchId = enrollment.getStudentBatchId();
            if (studentBatchId == null) {
                continue;
            }

            Optional<CandidateCoordinatorAssignment> existingOpt =
                    assignmentRepository
                            .findTopByStudentBatchStudentBatchIdOrderByAssignmentIdDesc(
                                    studentBatchId
                            );

            CandidateCoordinatorAssignment assignment;
            boolean createNewAssignment = existingOpt.isEmpty();

            Long candidatePersonId = enrollment.getStudentApplication()
                    .getPerson().getPersonId();

            if (existingOpt.isPresent()) {
                CandidateCoordinatorAssignment existing = existingOpt.get();

                // Old releases activated batch assignments at batch start.
                // Preserve that history, end the old ownership, and create a
                // fresh round-robin assignment now that Week 9 has arrived.
                if (existing.getAssignmentStatus()
                        == CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE) {
                    endOpenAssignment(existing);
                    createNewAssignment = true;
                } else if (existing.getAssignmentStatus()
                        == CandidateCoordinatorAssignment.AssignmentStatus.ENDED) {
                    // An explicitly ended assignment is not silently revived.
                    continue;
                }
            }

            if (createNewAssignment) {
                assignment = CandidateCoordinatorAssignment.builder()
                        .candidate(enrollment.getStudentApplication().getPerson())
                        .studentBatch(enrollment)
                        .assignmentStatus(CandidateCoordinatorAssignment.AssignmentStatus.SCHEDULED)
                        .assignedAt(UtcDateTime.now())
                        .build();
            } else {
                assignment = existingOpt.orElseThrow();
                // Rebalance legacy enrollment-time selections to the new policy
                // exactly once, when their Week-9 eligibility is reached.
                assignment.setAssignedBy(null);
            }

            // Enforce one open coordinator ownership per candidate, while
            // retaining ended assignments as immutable history rows.
            assignmentRepository.findByCandidatePersonIdAndAssignmentStatusIn(
                            candidatePersonId,
                            List.of(
                                    CandidateCoordinatorAssignment.AssignmentStatus.SCHEDULED,
                                    CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE
                            )
                    ).stream()
                    .filter(previous -> !Objects.equals(
                            previous.getAssignmentId(), assignment.getAssignmentId()
                    ))
                    .forEach(this::endOpenAssignment);

            User selectedCoordinator = coordinators.get(nextIndex);
            assignment.setCoordinator(selectedCoordinator.getPerson());
            assignment.setAssignmentStatus(
                    CandidateCoordinatorAssignment.AssignmentStatus.SCHEDULED
            );
            if (createNewAssignment) {
                assignment.setAssignedAt(UtcDateTime.now());
            }

            CandidateCoordinatorAssignment saved =
                    assignmentRepository.save(assignment);

            // This method changes SCHEDULED -> ACTIVE, sends the notification,
            // and creates the first valid follow-up tasks in this transaction.
            activateBatchAssignment(saved, today);

            nextIndex = (nextIndex + 1) % coordinators.size();
        }
    }

    private void endOpenAssignment(CandidateCoordinatorAssignment previous) {
        previous.setAssignmentStatus(
                CandidateCoordinatorAssignment.AssignmentStatus.ENDED
        );
        previous.setEndedAt(UtcDateTime.now());
        assignmentRepository.save(previous);

        List<CandidateCoordinatorFollowupTask> pendingTasks =
                taskRepository.findByAssignmentAssignmentIdAndTaskStatus(
                        previous.getAssignmentId(),
                        CandidateCoordinatorFollowupTask.TaskStatus.PENDING
                );
        pendingTasks.forEach(task -> task.setTaskStatus(
                CandidateCoordinatorFollowupTask.TaskStatus.CANCELLED
        ));
        if (!pendingTasks.isEmpty()) {
            taskRepository.saveAll(pendingTasks);
        }
    }

    private int findNextCoordinatorIndex(
            List<User> coordinators,
            Long lastCoordinatorPersonId
    ) {
        if (lastCoordinatorPersonId == null) {
            return 0;
        }

        for (int i = 0; i < coordinators.size(); i++) {
            Long personId = coordinators.get(i).getPerson().getPersonId();
            if (personId != null && personId > lastCoordinatorPersonId) {
                return i;
            }
        }
        return 0;
    }

    // Added by Shweta - 2026-12-02
    // Week 9 starts after 56 elapsed calendar days from batch start.
    private boolean hasReachedWeekNine(StudentBatch studentBatch, LocalDate today) {
        return studentBatch != null
                && studentBatch.getBatch() != null
                && studentBatch.getBatch().getStartDate() != null
                && !today.isBefore(studentBatch.getBatch().getStartDate().plusDays(56));
    }

    // Added by Shweta - 2026-11-27
    // Activates scheduled batch assignments and generates daily follow-ups.
    @Scheduled(cron = "0 15 0 * * *", zone = "UTC")
    @Transactional
    public void generateDailyFollowups() {

        LocalDate today = LocalDate.now(Clock.systemUTC());

        // New automatic allocation and one-time legacy scheduled-row rebalance.
        assignWeekNineCandidates(today);

        List<CandidateCoordinatorAssignment> scheduledAssignments =
                assignmentRepository.findScheduledAssignmentsForUpdate(
                        CandidateCoordinatorAssignment.AssignmentStatus.SCHEDULED
                );

        for (CandidateCoordinatorAssignment assignment : scheduledAssignments) {

            StudentBatch studentBatch = assignment.getStudentBatch();

            if (!isValidScheduledEnrollment(studentBatch, today)) {

                assignment.setAssignmentStatus(
                        CandidateCoordinatorAssignment.AssignmentStatus.ENDED
                );
                assignment.setEndedAt(UtcDateTime.now());

                assignmentRepository.save(assignment);
                continue;
            }

            LocalDate batchStartDate =
                    studentBatch.getBatch().getStartDate();

            if (batchStartDate != null && hasReachedWeekNine(studentBatch, today)) {
                activateBatchAssignment(assignment, today);
            }
        }

        // Existing active assignments continue to be processed daily.
        List<CandidateCoordinatorAssignment> activeAssignments =
                assignmentRepository.findByAssignmentStatusOrderByAssignedAtDesc(
                        CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE
                );

        for (CandidateCoordinatorAssignment assignment : activeAssignments) {
            generateForAssignment(assignment, today);
        }
    }

    // Added by Shweta - 2026-11-27
    // Validate enrollment, batch dates and both application stages.
    private boolean isValidScheduledEnrollment(
            StudentBatch studentBatch,
            LocalDate today
    ) {

        if (studentBatch == null
                || studentBatch.getBatch() == null
                || studentBatch.getStudentApplication() == null
                || studentBatch.getDroppedDate() != null
                || studentBatch.getCompletedDate() != null) {
            return false;
        }

        String batchStatus = studentBatch.getBatch().getBatchStatus() == null
                ? ""
                : studentBatch.getBatch().getBatchStatus()
                  .getBatchStatusName();

        if ("CANCELLED".equalsIgnoreCase(batchStatus)
                || "COMPLETED".equalsIgnoreCase(batchStatus)) {
            return false;
        }

        LocalDate batchStart = studentBatch.getBatch().getStartDate();
        LocalDate batchEnd = studentBatch.getBatch().getEndDate();

        if (batchStart == null
                || (batchEnd != null && batchEnd.isBefore(batchStart))
                || (batchEnd != null && today.isAfter(batchEnd))) {
            return false;
        }

        String batchStage = studentBatch.getApplicationStage() == null
                ? ""
                : studentBatch.getApplicationStage()
                  .getApplicationStageName();

        String applicationStage =
                studentBatch.getStudentApplication().getApplicationStage() == null
                        ? ""
                        : studentBatch.getStudentApplication()
                          .getApplicationStage()
                          .getApplicationStageName();

        return isEligibleEnrollmentStage(batchStage)
                && isEligibleEnrollmentStage(applicationStage);
    }

    // Added by Shweta - 2026-11-27
    private boolean isEligibleEnrollmentStage(String stage) {

        return stage != null
                && List.of(
                "ENROLLED",
                "SUCCESSFULLY_ENROLLED",
                "IN_CLASS"
        ).contains(stage.trim().toUpperCase());
    }

    // Added by Shweta - 2026-11-27
    // This method is called both for immediate and future batch activation.
    @Transactional
    public void activateBatchAssignment(
            CandidateCoordinatorAssignment assignment,
            LocalDate today
    ) {

        if (assignment == null
                || assignment.getAssignmentStatus()
                != CandidateCoordinatorAssignment.AssignmentStatus.SCHEDULED) {
            return;
        }

        StudentBatch studentBatch = assignment.getStudentBatch();

        if (!isValidScheduledEnrollment(studentBatch, today)
                || !hasReachedWeekNine(studentBatch, today)
                || !userRepository.existsActiveCandidateCoordinator(
                assignment.getCoordinator().getPersonId()
        )) {
            return;
        }

        assignment.setAssignmentStatus(
                CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE
        );

        assignmentRepository.save(assignment);

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonId(
                                assignment.getCandidate().getPersonId()
                        )
                        .orElse(null);

        var coordinatorEmployee =
                employeeRepository.findById(
                        assignment.getCoordinator().getPersonId()
                ).orElse(null);

        if (application != null && coordinatorEmployee != null) {

            notificationService.notifyEmployee(
                    coordinatorEmployee,
                    application,
                    studentBatch.getBatch(),
                    "New Candidate Assigned",
                    assignment.getCandidate().getFirstName()
                            + " has been automatically assigned to you at the start of Week 9. "
                            + "Please begin the scheduled follow-up process.",
                    NotificationType.CANDIDATE_COORDINATOR_ASSIGNED
            );
        }

        generateForAssignment(assignment, today);
    }

    // Escalate every PENDING task whose scheduled date has already passed.
    @Scheduled(cron = "0 30 0 * * *", zone = "UTC")
    @Transactional
    public void escalateOverdueTasks() {

        LocalDate today = LocalDate.now(Clock.systemUTC());

        int updated = taskRepository.escalateOverduePendingTasks(
                CandidateCoordinatorFollowupTask.TaskStatus.PENDING,
                CandidateCoordinatorFollowupTask.TaskStatus.ESCALATED,
                today,
                CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE
        );

    }
}