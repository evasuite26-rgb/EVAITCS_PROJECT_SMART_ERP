package com.lms_erp.candidatecoordinator.service;

import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorAssignment;
import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorFollowupTask;
import com.lms_erp.candidatecoordinator.repository.CandidateCoordinatorAssignmentRepository;
import com.lms_erp.candidatecoordinator.repository.CandidateCoordinatorFollowupTaskRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonContact;
import com.lms_erp.person.repository.PersonContactRepository;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import com.lms_erp.sales.repository.SalesStudentAssignmentRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CandidateCoordinatorService {

    private final CandidateCoordinatorAssignmentRepository assignmentRepository;
    private final CandidateCoordinatorFollowupTaskRepository taskRepository;
    private final PersonRepository personRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final SalesStudentAssignmentRepository salesAssignmentRepository;
    private final CurrentUserService currentUserService;
    private final CandidateCoordinatorSchedulerService schedulerService;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PersonContactRepository personContactRepository;

    public record CandidateRow(
            Long assignmentId,
            Long personId,
            String candidateName,
            String candidateEmail,
            String candidatePhone,
            String currentStage,
            String coordinatorName,
            LocalDateTime assignedAt
    ) {}

    public record DashboardResponse(
            long totalAssigned,
            long inClassCandidates,
            long salesCandidates,
            long placedCandidates,
            List<CandidateRow> candidates
    ) {}

    public record CoordinatorOption(
            Long personId,
            String coordinatorName
    ) {}

    // Added by Shweta - 2026-11-27
    // Admin / Management dropdown data.
    public List<CoordinatorOption> getEligibleCoordinators() {

        return userRepository.findActiveCandidateCoordinators()
                .stream()
                .filter(user -> user.getPerson() != null)
                .map(user -> new CoordinatorOption(
                        user.getPerson().getPersonId(),
                        fullName(user.getPerson())
                ))
                .toList();
    }

    // Added by Shweta - 2026-11-27
    // One validation method shared by manual and enrollment assignment.
    private Person requireActiveCoordinator(Long coordinatorPersonId) {

        if (coordinatorPersonId == null
                || !userRepository.existsActiveCandidateCoordinator(
                coordinatorPersonId
        )
                || !employeeRepository.existsById(coordinatorPersonId)) {

            throw new IllegalArgumentException(
                    "Selected Candidate Coordinator is inactive or invalid."
            );
        }

        return personRepository.findById(coordinatorPersonId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Coordinator person record not found."
                ));
    }

    // Added by Shweta - 2026-11-26
    // Admin / Management manually assigns a candidate to a coordinator.
    @Transactional
    public Long assignCandidate(Long candidatePersonId, Long coordinatorPersonId) {

        if (candidatePersonId == null || coordinatorPersonId == null) {
            throw new IllegalArgumentException(
                    "Candidate and Coordinator are required."
            );
        }

        if (candidatePersonId.equals(coordinatorPersonId)) {
            throw new IllegalArgumentException(
                    "A candidate cannot be assigned as their own coordinator."
            );
        }

        Person candidate = personRepository.findById(candidatePersonId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Candidate person not found."
                ));

        Person coordinator = requireActiveCoordinator(coordinatorPersonId);

        StudentApplication application =
                studentApplicationRepository.findByPersonPersonId(candidatePersonId)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Candidate application not found."
                        ));

        String stage = application.getApplicationStage() == null
                ? ""
                : application.getApplicationStage()
                  .getApplicationStageName()
                  .trim()
                  .toUpperCase();

        boolean isInClass = "IN_CLASS".equals(stage);
        boolean isPlaced = "PLACED".equals(stage);

        boolean isInSales = salesAssignmentRepository
                .existsByStudentPersonIdAndAssignmentStatus(
                        candidatePersonId,
                        SalesAssignmentStatus.ACTIVE
                );

        if (!isInClass && !isInSales && !isPlaced) {
            throw new IllegalArgumentException(
                    "Only IN_CLASS, Sales-assigned or PLACED candidates can be assigned."
            );
        }

        Long assignedByPersonId = currentUserService.getCurrentPersonId();

        Person assignedBy = personRepository.findById(assignedByPersonId)
                .orElseThrow(() -> new IllegalStateException(
                        "Logged-in person record not found."
                ));

        var existing = assignmentRepository
                .findFirstByCandidatePersonIdAndAssignmentStatusInOrderByAssignedAtDesc(
                        candidatePersonId,
                        List.of(
                                CandidateCoordinatorAssignment.AssignmentStatus.SCHEDULED,
                                CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE
                        )
                );

        if (existing.isPresent()) {

            CandidateCoordinatorAssignment previous = existing.get();

            if (previous.getCoordinator().getPersonId()
                    .equals(coordinatorPersonId)) {
                throw new IllegalArgumentException(
                        "Candidate is already assigned to this coordinator."
                );
            }

            // End the previous ownership without deleting its history,
            // and cancel only pending future tasks of the old assignment.
            endAssignment(previous);
        }

        CandidateCoordinatorAssignment assignment =
                CandidateCoordinatorAssignment.builder()
                        .candidate(candidate)
                        .coordinator(coordinator)
                        .assignedBy(assignedBy)
                        .assignmentStatus(
                                CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE
                        )
                        .assignedAt(UtcDateTime.now())
                        .build();

        CandidateCoordinatorAssignment savedAssignment =
                assignmentRepository.save(assignment);

        // Generate the first follow-up tasks immediately.
        schedulerService.generateForAssignment(
                savedAssignment,
                LocalDate.now(Clock.systemUTC())
        );

        return savedAssignment.getAssignmentId();
    }

    // Added by Shweta - 2026-11-27
    // Preserve call logs; cancel only pending tasks.
    private void endAssignment(CandidateCoordinatorAssignment assignment) {

        assignment.setAssignmentStatus(
                CandidateCoordinatorAssignment.AssignmentStatus.ENDED
        );
        assignment.setEndedAt(UtcDateTime.now());

        assignmentRepository.save(assignment);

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
    }

    // Dashboard reads only assignments already activated by the UTC scheduler.

    @Transactional(readOnly = true)
    public DashboardResponse getMyDashboard() {

        Long coordinatorPersonId =
                currentUserService.getCurrentPersonId();

        LocalDate today = LocalDate.now(Clock.systemUTC());

        List<CandidateCoordinatorAssignment> assignments =
                assignmentRepository
                        .findByCoordinatorPersonIdAndAssignmentStatusOrderByAssignedAtDesc(
                                coordinatorPersonId,
                                CandidateCoordinatorAssignment.AssignmentStatus.ACTIVE
                        );

        List<CandidateRow> rows = new ArrayList<>();

        Set<Long> candidatePersonIds = assignments.stream()
                .map(assignment -> assignment.getCandidate().getPersonId())
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, List<PersonContact>> contactsByCandidate =
                candidatePersonIds.isEmpty()
                        ? Map.of()
                        : personContactRepository
                          .findByPersonPersonIdIn(candidatePersonIds)
                          .stream()
                          .collect(Collectors.groupingBy(
                                  contact -> contact.getPerson().getPersonId()
                          ));

        for (CandidateCoordinatorAssignment assignment : assignments) {

            Person candidate = assignment.getCandidate();

            if (candidate == null || candidate.getPersonId() == null) {
                continue;
            }

            StudentApplication application =
                    studentApplicationRepository
                            .findByPersonPersonId(candidate.getPersonId())
                            .orElse(null);

            String stage = "";

            if (application != null
                    && application.getApplicationStage() != null
                    && application.getApplicationStage().getApplicationStageName() != null) {

                stage = application.getApplicationStage()
                        .getApplicationStageName()
                        .trim()
                        .toUpperCase();
            }

            boolean placed = "PLACED".equals(stage);

            boolean activeSales =
                    salesAssignmentRepository
                            .existsByStudentPersonIdAndAssignmentStatus(
                                    candidate.getPersonId(),
                                    SalesAssignmentStatus.ACTIVE
                            );

            boolean inClass = false;

            StudentBatch studentBatch = assignment.getStudentBatch();

            if (studentBatch != null && studentBatch.getBatch() != null) {

                LocalDate startDate =
                        studentBatch.getBatch().getStartDate();

                LocalDate endDate =
                        studentBatch.getBatch().getEndDate();

                String batchStage =
                        studentBatch.getApplicationStage() == null
                                ? ""
                                : studentBatch.getApplicationStage()
                                  .getApplicationStageName();

                String batchStatus =
                        studentBatch.getBatch().getBatchStatus() == null
                                ? ""
                                : studentBatch.getBatch().getBatchStatus()
                                  .getBatchStatusName();

                boolean validEnrollment =
                        studentBatch.getDroppedDate() == null
                                && studentBatch.getCompletedDate() == null
                                && !"CANCELLED".equalsIgnoreCase(batchStatus)
                                && !"COMPLETED".equalsIgnoreCase(batchStatus)
                                && isEligibleEnrollmentStage(batchStage)
                                && isEligibleEnrollmentStage(stage);

                inClass = validEnrollment
                        && startDate != null
                        && !today.isBefore(startDate.plusDays(56))
                        && (endDate == null || !today.isAfter(endDate));
            }

            /*
             * Assignment visibility is independent of follow-up eligibility.
             *
             * Every ACTIVE assignment remains visible.
             * Follow-up phase is determined separately.
             */
            String effectivePhase;

            if (placed) {
                effectivePhase = "PLACED";
            } else if (activeSales) {
                effectivePhase = "SALES";
            } else {
                effectivePhase = "IN_CLASS";
            }

            List<PersonContact> contacts =
                    contactsByCandidate.getOrDefault(
                            candidate.getPersonId(),
                            List.of()
                    );

            rows.add(new CandidateRow(
                    assignment.getAssignmentId(),
                    candidate.getPersonId(),
                    fullName(candidate),
                    preferredContact(
                            contacts,
                            "PRIMARY_EMAIL",
                            "ALTERNATE_EMAIL"
                    ),
                    preferredContact(
                            contacts,
                            "PRIMARY_PHONE",
                            "ALTERNATE_PHONE"
                    ),
                    effectivePhase,
                    assignment.getCoordinator() == null
                            ? null
                            : fullName(assignment.getCoordinator()),
                    assignment.getAssignedAt()
            ));
        }

        long inClass = rows.stream()
                .filter(row -> "IN_CLASS".equals(row.currentStage()))
                .count();

        long sales = rows.stream()
                .filter(row -> "SALES".equals(row.currentStage()))
                .count();

        long placed = rows.stream()
                .filter(row -> "PLACED".equals(row.currentStage()))
                .count();

        return new DashboardResponse(
                rows.size(),
                inClass,
                sales,
                placed,
                rows
        );
    }


    // Added by Shweta - 2026-12-02
    // Prefer primary contact, then alternate. Values are read from the existing
    // person_contacts table; no candidate-specific contact columns are required.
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
                .sorted((left, right) -> Boolean.compare(
                        Boolean.TRUE.equals(right.getIsPrimary()),
                        Boolean.TRUE.equals(left.getIsPrimary())
                ))
                .filter(contact -> {
                    String type = contact.getContactType().getContactTypeName();
                    return primaryType.equalsIgnoreCase(type)
                            || alternateType.equalsIgnoreCase(type);
                })
                .sorted((left, right) -> {
                    String leftType = left.getContactType().getContactTypeName();
                    String rightType = right.getContactType().getContactTypeName();
                    return Integer.compare(
                            contactPriority(rightType, primaryType),
                            contactPriority(leftType, primaryType)
                    );
                })
                .map(contact -> contact.getContactValue().trim())
                .findFirst()
                .orElse(null);
    }

    private int contactPriority(String type, String primaryType) {
        return primaryType.equalsIgnoreCase(type) ? 1 : 0;
    }

    // Added by Shweta - 2026-11-27
    // Keep all valid enrollment lifecycle stages consistent.
    private boolean isEligibleEnrollmentStage(String stage) {

        return stage != null
                && List.of(
                "ENROLLED",
                "SUCCESSFULLY_ENROLLED",
                "IN_CLASS"
        ).contains(stage.trim().toUpperCase());
    }

    private String fullName(Person person) {
        return Stream.of(
                        person.getFirstName(),
                        person.getMiddleName(),
                        person.getLastName()
                )
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(" "));
    }
}