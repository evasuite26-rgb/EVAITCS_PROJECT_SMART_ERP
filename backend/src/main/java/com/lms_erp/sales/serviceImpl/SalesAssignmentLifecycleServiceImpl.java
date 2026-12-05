
package com.lms_erp.sales.serviceImpl;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.sales.entity.SalesStudentAssignment;
import com.lms_erp.sales.enums.SalesAssignmentEndReason;
import com.lms_erp.sales.enums.SalesAssignmentLifecyclePhase;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import com.lms_erp.sales.repository.SalesStudentAssignmentRepository;
import com.lms_erp.sales.service.SalesAssignmentLifecycleService;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.repository.StudentApplicationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Added by Shweta - 2026-10-24
@Service
@RequiredArgsConstructor
public class SalesAssignmentLifecycleServiceImpl
        implements SalesAssignmentLifecycleService {

    private static final int MAX_ACTIVE_CANDIDATES = 3;
    private static final int BATCH_SIZE = 100;

    private final SalesStudentAssignmentRepository assignments;
    private final EmployeeRepository employeeRepository;
    private final PersonRepository personRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;
    private final SalesAssignmentExpiryProcessor expiryProcessor;

    // =========================================================
    // 1. AUTOMATIC EXPIRY
    // =========================================================

    // Added by Shweta - 2026-10-24
    @Override
    @Scheduled(fixedDelay = 60000)
    public void processDueAssignments() {

        /*
         * Process each assignment in its own transaction.
         * ExpiryProcessor is a separate Spring bean.
         */
        while (true) {

            List<Long> dueIds =
                    assignments.findDueLifecycleAssignmentIds(
                            SalesAssignmentStatus.ACTIVE,
                            LocalDateTime.now(ZoneOffset.UTC),
                            PageRequest.of(0, BATCH_SIZE)
                    );

            if (dueIds.isEmpty()) {
                return;
            }

            for (Long assignmentId : dueIds) {
                expiryProcessor.expire(assignmentId);
            }
        }
    }

    // Added by Shweta - 2026-10-24
    @Override
    public void expireAssignment(Long assignmentId) {

        // Reuse atomic expiry + notification processor.
        expiryProcessor.expire(assignmentId);
    }

    // =========================================================
    // 2. ASSIGNMENT HISTORY RESPONSE
    // =========================================================

    // Added by Shweta - 2026-10-24
    // Reuse the existing Person identity for display names.
    private String personFullName(Person person) {

        if (person == null) {
            return "Unknown";
        }

        String firstName = person.getFirstName() == null
                ? ""
                : person.getFirstName().trim();

        String middleName = person.getMiddleName() == null
                ? ""
                : person.getMiddleName().trim();

        String lastName = person.getLastName() == null
                ? ""
                : person.getLastName().trim();

        String fullName = String.join(
                " ",
                firstName,
                middleName,
                lastName
        ).trim().replaceAll("\\s+", " ");

        return fullName.isEmpty()
                ? "Unknown"
                : fullName;
    }

    // Added by Shweta - 2026-10-24
    // Shared response for lifecycle reviews, history and actions.
    private Map<String, Object> assignmentView(
            SalesStudentAssignment assignment
    ) {

        Map<String, Object> data = new LinkedHashMap<>();

        Person student = assignment.getStudent();
        Person salesEmployee = assignment.getSalesEmployee();
        Person assignedBy = assignment.getAssignedBy();

        data.put(
                "assignmentId",
                assignment.getSalesStudentAssignmentId()
        );

        data.put("studentPersonId", student.getPersonId());

        // Candidate name for Team Lead and Admin review.
        data.put("studentName", personFullName(student));
        data.put("candidateName", personFullName(student));

        data.put(
                "salesEmployeePersonId",
                salesEmployee.getPersonId()
        );

        // Previous/current Sales employee display name.
        data.put(
                "salesEmployeeName",
                personFullName(salesEmployee)
        );

        data.put(
                "employeeName",
                personFullName(salesEmployee)
        );

        data.put(
                "assignedByPersonId",
                assignedBy.getPersonId()
        );

        data.put(
                "assignedByName",
                personFullName(assignedBy)
        );

        data.put("assignedAt", assignment.getAssignedAt());
        data.put("endedAt", assignment.getEndedAt());
        data.put("dueAt", assignment.getLifecycleDueAt());
        data.put("phase", assignment.getLifecyclePhase());

        data.put(
                "cycleNumber",
                assignment.getLifecycleCycleNumber()
        );

        data.put("status", assignment.getAssignmentStatus());
        data.put("endReason", assignment.getEndReason());

        data.put(
                "profileReconfirmationRequired",
                assignment.getProfileReconfirmationRequired()
        );

        return data;
    }


    // Added by Shweta - 2026-10-24
    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getCandidateHistory(
            Long studentPersonId
    ) {

        return assignments
                .findByStudentPersonIdOrderByAssignedAtAsc(
                        studentPersonId
                )
                .stream()
                .map(this::assignmentView)
                .toList();
    }

    private void validateLatestAssignment(
            SalesStudentAssignment previous
    ) {

        Long studentPersonId =
                previous.getStudent().getPersonId();

        List<SalesStudentAssignment> history =
                assignments.findByStudentPersonIdOrderByAssignedAtAsc(
                        studentPersonId
                );

        boolean newerAssignmentExists = history.stream()
                .anyMatch(item -> {

                    if (item.getSalesStudentAssignmentId()
                            .equals(
                                    previous.getSalesStudentAssignmentId()
                            )) {
                        return false;
                    }

                    boolean laterDate =
                            item.getAssignedAt().isAfter(
                                    previous.getAssignedAt()
                            );

                    boolean sameDateWithHigherId =
                            item.getAssignedAt().isEqual(
                                    previous.getAssignedAt()
                            )
                                    && item.getSalesStudentAssignmentId()
                                    > previous.getSalesStudentAssignmentId();

                    return laterDate || sameDateWithHigherId;
                });

        if (newerAssignmentExists) {

            throw HttpException.conflict(
                    "This lifecycle review has already been resolved."
            );
        }
    }

    // =========================================================
    // 4. PENDING LIFECYCLE REVIEWS
    // =========================================================

    // Added by Shweta - 2026-10-24
    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPendingReviews() {

        boolean admin =
                currentUserService.hasAdminAccess();

        List<SalesStudentAssignment> reviews =
                new ArrayList<>(
                        assignments.findLifecycleReviewAssignments(
                                SalesAssignmentStatus.ENDED,
                                SalesAssignmentEndReason.INITIAL_90_EXPIRED
                        )
                );

        if (admin) {

            reviews.addAll(
                    assignments.findLifecycleReviewAssignments(
                            SalesAssignmentStatus.ENDED,
                            SalesAssignmentEndReason.RESHUFFLED_60_EXPIRED
                    )
            );

            reviews.addAll(
                    assignments.findLifecycleReviewAssignments(
                            SalesAssignmentStatus.ENDED,
                            SalesAssignmentEndReason.ADMIN_150_EXPIRED
                    )
            );
        }

        return reviews.stream()
                .filter(assignment -> {

                    List<SalesStudentAssignment> history =
                            assignments
                                    .findByStudentPersonIdOrderByAssignedAtAsc(
                                            assignment.getStudent()
                                                    .getPersonId()
                                    );

                    return history.stream().noneMatch(item -> {

                        if (item.getSalesStudentAssignmentId()
                                .equals(
                                        assignment.getSalesStudentAssignmentId()
                                )) {
                            return false;
                        }

                        return item.getAssignedAt()
                                .isAfter(assignment.getAssignedAt())
                                || (
                                item.getAssignedAt()
                                        .isEqual(assignment.getAssignedAt())
                                        && item.getSalesStudentAssignmentId()
                                        > assignment.getSalesStudentAssignmentId()
                        );
                    });
                })
                .map(this::assignmentView)
                .toList();
    }

    // =========================================================
    // 5. SHARED SALES EMPLOYEE VALIDATION
    // =========================================================

    // Added by Shweta - 2026-10-24
    private Employee validateSalesEmployee(
            Long salesEmployeePersonId
    ) {

        if (salesEmployeePersonId == null) {
            throw HttpException.badRequest(
                    "Please select a Sales employee."
            );
        }

        Employee employee =
                employeeRepository
                        .findByPersonIdForUpdate(
                                salesEmployeePersonId
                        )
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Sales employee not found."
                                )
                        );

        boolean activeSalesEmployee =
                employeeRepository.findActiveSalesEmployees()
                        .stream()
                        .anyMatch(item ->
                                item.getPersonId().equals(
                                        salesEmployeePersonId
                                )
                        );

        if (!activeSalesEmployee) {

            throw HttpException.badRequest(
                    "Selected employee is not an active Sales employee."
            );
        }

        long activeCount =
                assignments
                        .countBySalesEmployeePersonIdAndAssignmentStatus(
                                salesEmployeePersonId,
                                SalesAssignmentStatus.ACTIVE
                        );

        if (activeCount >= MAX_ACTIVE_CANDIDATES) {

            throw HttpException.conflict(
                    "Sales employee already has 3 active candidates."
            );
        }

        return employee;
    }

    // Added by Shweta - 2026-10-24
    private void validateNoActiveAssignment(
            Long studentPersonId
    ) {

        if (assignments.existsByStudentPersonIdAndAssignmentStatus(
                studentPersonId,
                SalesAssignmentStatus.ACTIVE
        )) {

            throw HttpException.conflict(
                    "Candidate already has an active Sales assignment."
            );
        }
    }

    // Added by Shweta - 2026-10-24
    private Person getCurrentPerson() {

        return personRepository.findById(
                currentUserService.getCurrentPersonId()
        ).orElseThrow(() ->
                HttpException.notFound(
                        "Current user not found."
                )
        );
    }

    // Added by Shweta - 2026-10-24
    private StudentApplication getCandidate(
            Long studentPersonId
    ) {

        return studentApplicationRepository
                .findById(studentPersonId)
                .orElseThrow(() ->
                        HttpException.notFound(
                                "Candidate application not found."
                        )
                );
    }

    // =========================================================
    // 6. TEAM LEAD REASSIGNMENT - 60 DAYS
    // =========================================================

    // Added by Shweta - 2026-10-24
    @Override
    @Transactional
    public Map<String, Object> reassignCandidate(
            Long assignmentId,
            Long newSalesEmployeePersonId
    ) {

        SalesStudentAssignment previous =
                assignments.lockByAssignmentId(assignmentId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Assignment not found."
                                )
                        );

        if (previous.getAssignmentStatus()
                != SalesAssignmentStatus.ENDED
                || previous.getEndReason()
                != SalesAssignmentEndReason.INITIAL_90_EXPIRED) {

            throw HttpException.conflict(
                    "Only expired initial 90-day assignments can be reshuffled."
            );
        }

        // Prevent stale reassignment.
        validateLatestAssignment(previous);

        Long studentPersonId =
                previous.getStudent().getPersonId();

        if (previous.getSalesEmployee().getPersonId()
                .equals(newSalesEmployeePersonId)) {

            throw HttpException.badRequest(
                    "Reshuffling requires a different Sales employee."
            );
        }

        Employee salesEmployee =
                validateSalesEmployee(newSalesEmployeePersonId);

        validateNoActiveAssignment(studentPersonId);

        Person assignedBy = getCurrentPerson();

        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);

        SalesStudentAssignment reassigned =
                SalesStudentAssignment.builder()
                        .student(previous.getStudent())
                        .salesEmployee(salesEmployee.getPerson())
                        .assignedBy(assignedBy)
                        .assignmentStatus(
                                SalesAssignmentStatus.ACTIVE
                        )
                        .assignedAt(now)
                        .lifecyclePhase(
                                SalesAssignmentLifecyclePhase.RESHUFFLED_60
                        )
                        .lifecycleCycleNumber(
                                previous.getLifecycleCycleNumber()
                        )
                        .lifecycleDueAt(now.plusDays(60))
                        .profileReconfirmationRequired(true)
                        .build();

        assignments.save(reassigned);

        StudentApplication candidate =
                getCandidate(studentPersonId);

        notificationService.notifySalesCandidateAssigned(
                salesEmployee,
                candidate
        );

        return assignmentView(reassigned);
    }

    // =========================================================
    // 7. ADMIN MARK INACTIVE
    // =========================================================

    // Added by Shweta - 2026-10-24
    @Override
    @Transactional
    public Map<String, Object> markInactive(
            Long assignmentId
    ) {

        SalesStudentAssignment assignment =
                assignments.lockByAssignmentId(assignmentId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Assignment not found."
                                )
                        );

        boolean eligible =
                assignment.getAssignmentStatus()
                        == SalesAssignmentStatus.ENDED
                        && (
                        assignment.getEndReason()
                                == SalesAssignmentEndReason.RESHUFFLED_60_EXPIRED
                                ||
                                assignment.getEndReason()
                                        == SalesAssignmentEndReason.ADMIN_150_EXPIRED
                );

        if (!eligible) {

            throw HttpException.conflict(
                    "Candidate is not eligible for Admin inactivation."
            );
        }

        // Prevent Admin action on an older assignment.
        validateLatestAssignment(assignment);

        validateNoActiveAssignment(
                assignment.getStudent().getPersonId()
        );

        assignment.setEndReason(
                SalesAssignmentEndReason.ADMIN_INACTIVATED
        );

        assignments.save(assignment);

        notificationService.resolveAdminSalesLifecycleNotification(
                assignment.getSalesStudentAssignmentId()
        );

        return assignmentView(assignment);

    }

    @Override
    @Transactional
    public Map<String, Object> restartCandidate(
            Long assignmentId
    ) {

        SalesStudentAssignment previous =
                assignments.lockByAssignmentId(assignmentId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Assignment not found."
                                )
                        );

        boolean eligible =
                previous.getAssignmentStatus()
                        == SalesAssignmentStatus.ENDED
                        && (
                        previous.getEndReason()
                                == SalesAssignmentEndReason.RESHUFFLED_60_EXPIRED
                                ||
                                previous.getEndReason()
                                        == SalesAssignmentEndReason.ADMIN_150_EXPIRED
                );

        if (!eligible) {
            throw HttpException.conflict(
                    "Candidate is not eligible for Admin restart."
            );
        }

        validateLatestAssignment(previous);

        Long studentPersonId =
                previous.getStudent().getPersonId();

        validateNoActiveAssignment(studentPersonId);

        previous.setEndReason(
                SalesAssignmentEndReason.ADMIN_RESTART_APPROVED
        );

        assignments.save(previous);

// Remove Admin's resolved expiry notification.
        notificationService.resolveAdminSalesLifecycleNotification(
                previous.getSalesStudentAssignmentId()
        );

        return assignmentView(previous);

    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPendingRestarts() {

        return assignments.findPendingAdminRestarts()
                .stream()
                .map(this::assignmentView)
                .toList();
    }


    // Added by Shweta - 2026-10-24
// Team Lead owns the 150-day Sales assignment.
    @Override
    @Transactional
    public Map<String, Object> assignRestartCandidate(
            Long assignmentId,
            Long salesEmployeePersonId
    ) {

        SalesStudentAssignment previous =
                assignments.lockByAssignmentId(assignmentId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Assignment not found."
                                )
                        );

        if (
                previous.getAssignmentStatus()
                        != SalesAssignmentStatus.ENDED
                        ||
                        previous.getEndReason()
                                != SalesAssignmentEndReason.ADMIN_RESTART_APPROVED
        ) {
            throw HttpException.conflict(
                    "Candidate is not awaiting Team Lead restart assignment."
            );
        }

        validateLatestAssignment(previous);

        Long studentPersonId =
                previous.getStudent().getPersonId();

        Employee employee =
                validateSalesEmployee(salesEmployeePersonId);

        validateNoActiveAssignment(studentPersonId);

        Person assignedBy = getCurrentPerson();

        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);

        int nextCycle =
                (previous.getLifecycleCycleNumber() == null
                        ? 1
                        : previous.getLifecycleCycleNumber()) + 1;

        SalesStudentAssignment restarted =
                SalesStudentAssignment.builder()
                        .student(previous.getStudent())
                        .salesEmployee(employee.getPerson())
                        .assignedBy(assignedBy)
                        .assignmentStatus(
                                SalesAssignmentStatus.ACTIVE
                        )
                        .assignedAt(now)
                        .lifecyclePhase(
                                SalesAssignmentLifecyclePhase.ADMIN_RESTART_150
                        )
                        .lifecycleCycleNumber(nextCycle)
                        .lifecycleDueAt(now.plusDays(150))
                        .profileReconfirmationRequired(true)
                        .build();

        assignments.save(restarted);

        StudentApplication candidate =
                getCandidate(studentPersonId);

        // Reuse existing New Candidate Assigned notification.
        notificationService.notifySalesCandidateAssigned(
                employee,
                candidate
        );

        return assignmentView(restarted);
    }

}
