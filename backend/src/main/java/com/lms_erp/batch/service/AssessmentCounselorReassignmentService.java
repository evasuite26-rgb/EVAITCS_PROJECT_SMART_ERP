package com.lms_erp.batch.service;

import com.lms_erp.batch.dto.AssessmentReassignmentResponse;
import com.lms_erp.batch.entity.AssessmentCounselorReassignment;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchAssessmentTrigger;
import com.lms_erp.batch.enums.AssessmentReassignmentStatus;
import com.lms_erp.batch.repository.AssessmentCounselorReassignmentRepository;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.dto.CounsellorDropdownResponse;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.entity.EmployeeLeaveRequest;
import com.lms_erp.employee.repository.EmployeeLeaveRepository;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.repository.NotificationRepository;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.entity.Person;
import com.lms_erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Leave exception for batch assessment scheduling.
 *
 * Normal rule (unchanged): the batch's First Counsellor schedules the
 * assessment. Only when that counsellor has APPROVED leave overlapping the
 * scheduling period of a trigger is a per-trigger reassignment request raised
 * for Admin. batches.counselor_person_id is never modified.
 */
@Service
@RequiredArgsConstructor
public class AssessmentCounselorReassignmentService {

    public static final String ENTITY_TYPE = "ASSESSMENT_REASSIGNMENT";

    private final AssessmentCounselorReassignmentRepository reassignmentRepository;
    private final EmployeeLeaveRepository employeeLeaveRepository;
    private final EmployeeRepository employeeRepository;
    private final BatchRepository batchRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    // =====================================================
    // 1. TRIGGER HOOK (called by AssessmentTriggerServiceImpl)
    //
    // true  -> First Counsellor on approved leave (or a request already
    //          exists): the scheduler must NOT notify the counsellor and
    //          must leave the trigger PENDING.
    // false -> counsellor available: existing flow continues unchanged.
    // =====================================================
    @Transactional
    public boolean holdIfCounsellorOnLeave(
            BatchAssessmentTrigger trigger,
            Employee firstCounsellor
    ) {

        // Never create a second request / assignment for the same trigger.
        if (reassignmentRepository.existsByTriggerId(trigger.getTriggerId())) {
            return true;
        }

        Batch batch = trigger.getBatch();

        LocalDate[] period = resolveSchedulingPeriod(
                batch,
                trigger.getAssessmentWeek(),
                trigger.getTriggerDate()
        );

        // Only APPROVED leave counts; pending / rejected / cancelled are ignored.
        List<EmployeeLeaveRequest> leaves =
                employeeLeaveRepository.findApprovedOverlapping(
                        firstCounsellor.getPersonId(),
                        period[0],
                        period[1]
                );

        if (leaves.isEmpty()) {
            return false;
        }

        EmployeeLeaveRequest leave = leaves.get(0);

        AssessmentCounselorReassignment request =
                new AssessmentCounselorReassignment();

        request.setTriggerId(trigger.getTriggerId());
        request.setBatchId(batch.getBatchId());
        request.setAssessmentWeek(trigger.getAssessmentWeek());
        request.setOriginalCounselorPersonId(firstCounsellor.getPersonId());
        request.setLeaveRequestId(leave.getLeaveRequestId());
        request.setLeaveStartDate(leave.getStartDate());
        request.setLeaveEndDate(leave.getEndDate());
        request.setPeriodStartDate(period[0]);
        request.setPeriodEndDate(period[1]);
        request.setStatus(AssessmentReassignmentStatus.PENDING);

        request = reassignmentRepository.save(request);

        // Existing notification mechanism -> every Admin.
        String message =
                "First Counsellor " + fullName(firstCounsellor.getPerson())
                        + " of Batch " + batch.getBatchCode()
                        + " - " + batch.getBatchName()
                        + " is on approved leave from " + leave.getStartDate()
                        + " to " + leave.getEndDate()
                        + ". Week " + trigger.getAssessmentWeek()
                        + " Assessment needs a replacement Counsellor.";

        for (Employee admin : employeeRepository.findAllAdmins()) {
            notificationService.notifyAbsenceEvent(
                    admin,
                    null,
                    batch,
                    "Counsellor Reassignment Request",
                    message,
                    NotificationType.COUNSELLOR_REASSIGNMENT_REQUIRED,
                    ENTITY_TYPE,
                    request.getReassignmentId()
            );
        }

        return true;
    }

    /**
     * Scheduling period of one trigger: from the trigger date until the end
     * of the assessment week (batch start + (week-1) weeks + 6 days), and at
     * least 7 days so catch-up triggers for past weeks still get a window.
     * Week numbering matches AssessmentTriggerServiceImpl.
     */
    LocalDate[] resolveSchedulingPeriod(
            Batch batch,
            Integer assessmentWeek,
            LocalDate triggerDate
    ) {
        LocalDate weekEnd = batch.getStartDate()
                .plusWeeks(assessmentWeek - 1L)
                .plusDays(6);

        LocalDate minimumEnd = triggerDate.plusDays(6);

        return new LocalDate[]{
                triggerDate,
                weekEnd.isAfter(minimumEnd) ? weekEnd : minimumEnd
        };
    }

    // =====================================================
    // 2. ADMIN: pending requests
    // =====================================================
    @Transactional(readOnly = true)
    public List<AssessmentReassignmentResponse> getPendingRequests() {

        return reassignmentRepository
                .findByStatusOrderByRequestedAtUtcAsc(
                        AssessmentReassignmentStatus.PENDING
                )
                .stream()
                .map(r -> {
                    Batch batch = batchRepository
                            .findById(r.getBatchId())
                            .orElse(null);

                    Employee original = employeeRepository
                            .findById(r.getOriginalCounselorPersonId())
                            .orElse(null);

                    return new AssessmentReassignmentResponse(
                            r.getReassignmentId(),
                            r.getTriggerId(),
                            r.getBatchId(),
                            batch == null ? null : batch.getBatchName(),
                            batch == null ? null : batch.getBatchCode(),
                            r.getAssessmentWeek(),
                            r.getOriginalCounselorPersonId(),
                            original == null ? null : fullName(original.getPerson()),
                            r.getLeaveStartDate(),
                            r.getLeaveEndDate(),
                            r.getPeriodStartDate(),
                            r.getPeriodEndDate()
                    );
                })
                .toList();
    }

    // =====================================================
    // 3. ADMIN: eligible counsellors (dropdown)
    // Active COUNSELLORs, not the original, no approved leave
    // overlapping this request's scheduling period.
    // =====================================================
    @Transactional(readOnly = true)
    public List<CounsellorDropdownResponse> getEligibleCounsellors(
            Long reassignmentId
    ) {

        AssessmentCounselorReassignment request =
                reassignmentRepository.findById(reassignmentId)
                        .orElseThrow(() -> HttpException.notFound(
                                "Reassignment request not found."));

        if (request.getStatus() != AssessmentReassignmentStatus.PENDING) {
            throw HttpException.conflict(
                    "This assessment has already been reassigned.");
        }

        return eligible(request)
                .stream()
                .map(e -> new CounsellorDropdownResponse(
                        e.getPersonId(),
                        fullName(e.getPerson())
                ))
                .toList();
    }

    private List<Employee> eligible(AssessmentCounselorReassignment request) {
        return employeeRepository.findEligibleReplacementCounsellors(
                request.getOriginalCounselorPersonId(),
                request.getPeriodStartDate(),
                request.getPeriodEndDate()
        );
    }

    // =====================================================
    // 4. ADMIN: Save / Assign (validation + history update).
    // The replacement notification is sent by
    // AssessmentTriggerServiceImpl.assignReassignedCounsellor.
    // =====================================================
    @Transactional
    public AssessmentCounselorReassignment assign(
            Long reassignmentId,
            Long replacementPersonId
    ) {

        AssessmentCounselorReassignment request =
                reassignmentRepository.findByIdForUpdate(reassignmentId)
                        .orElseThrow(() -> HttpException.notFound(
                                "Reassignment request not found."));

        if (request.getStatus() != AssessmentReassignmentStatus.PENDING) {
            throw HttpException.conflict(
                    "This assessment has already been reassigned.");
        }

        boolean isEligible = eligible(request).stream()
                .anyMatch(e -> Objects.equals(
                        e.getPersonId(), replacementPersonId));

        if (!isEligible) {
            throw HttpException.conflict(
                    "Selected counsellor is not eligible (inactive, on approved leave, or the original counsellor).");
        }

        Employee admin = currentUserService.getCurrentEmployee();

        request.setReplacementCounselorPersonId(replacementPersonId);
        request.setAssignedByPersonId(admin.getPersonId());
        request.setAssignedAtUtc(UtcDateTime.now());
        request.setStatus(AssessmentReassignmentStatus.ASSIGNED);

        reassignmentRepository.save(request);

        // Resolve (mark read) the Admin notifications of this request.
        List<LeadNotification> adminNotifications =
                notificationRepository
                        .findByEntityTypeAndEntityIdAndNotificationType(
                                ENTITY_TYPE,
                                reassignmentId,
                                NotificationType.COUNSELLOR_REASSIGNMENT_REQUIRED
                        );

        adminNotifications.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(adminNotifications);

        return request;
    }

    // =====================================================
    // 5. AUTHORIZATION for scheduling one assessment
    //
    // No reassignment for this batch + week -> unchanged behaviour.
    // Reassignment PENDING  -> nobody may schedule yet.
    // Reassignment ASSIGNED -> only the Admin-assigned replacement; the
    //                          original counsellor stays blocked even after
    //                          returning from leave.
    // =====================================================
    @Transactional(readOnly = true)
    public void validateSchedulingAccess(
            Long batchId,
            Integer assessmentWeek,
            Long counsellorPersonId
    ) {

        Optional<AssessmentCounselorReassignment> reassignment =
                reassignmentRepository.findByBatchIdAndAssessmentWeek(
                        batchId, assessmentWeek);

        if (reassignment.isEmpty()) {
            return;
        }

        AssessmentCounselorReassignment r = reassignment.get();

        if (r.getStatus() != AssessmentReassignmentStatus.ASSIGNED) {
            throw HttpException.forbidden(
                    "This assessment is waiting for Admin to assign a replacement counsellor.");
        }

        if (!Objects.equals(
                r.getReplacementCounselorPersonId(), counsellorPersonId)) {
            throw HttpException.forbidden(
                    "This assessment has been reassigned to another counsellor.");
        }
    }

    // =====================================================
    // HELPERS
    // =====================================================
    private String fullName(Person person) {
        if (person == null) {
            return "-";
        }
        return java.util.stream.Stream.of(
                        person.getFirstName(),
                        person.getMiddleName(),
                        person.getLastName())
                .filter(s -> s != null && !s.isBlank())
                .reduce((a, b) -> a + " " + b)
                .orElse("-");
    }
}
