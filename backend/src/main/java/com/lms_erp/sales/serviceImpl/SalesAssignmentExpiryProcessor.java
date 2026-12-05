
package com.lms_erp.sales.serviceImpl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.sales.entity.SalesStudentAssignment;
import com.lms_erp.sales.enums.SalesAssignmentEndReason;
import com.lms_erp.sales.enums.SalesAssignmentLifecyclePhase;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import com.lms_erp.sales.repository.SalesStudentAssignmentRepository;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.repository.StudentApplicationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

// Added by Shweta - 2026-10-24
@Service
@RequiredArgsConstructor
public class SalesAssignmentExpiryProcessor {

    private final SalesStudentAssignmentRepository assignments;

    private final StudentApplicationRepository studentApplications;

    private final NotificationService notificationService;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void expire(Long assignmentId) {

        SalesStudentAssignment assignment =
                assignments.lockByAssignmentId(assignmentId)
                        .orElse(null);

        if (assignment == null) {
            return;
        }

        // Already ended by offer confirmation or another scheduler.
        if (assignment.getAssignmentStatus()
                != SalesAssignmentStatus.ACTIVE) {
            return;
        }

        LocalDateTime now = UtcDateTime.now();

        if (assignment.getLifecycleDueAt() == null
                || assignment.getLifecycleDueAt().isAfter(now)) {
            return;
        }

        SalesAssignmentLifecyclePhase phase =
                assignment.getLifecyclePhase();

        if (phase == null) {
            return;
        }

        SalesAssignmentEndReason reason = switch (phase) {

            case INITIAL_90 ->
                    SalesAssignmentEndReason.INITIAL_90_EXPIRED;

            case RESHUFFLED_60 ->
                    SalesAssignmentEndReason.RESHUFFLED_60_EXPIRED;

            case ADMIN_RESTART_150 ->
                    SalesAssignmentEndReason.ADMIN_150_EXPIRED;
        };

        StudentApplication candidate =
                studentApplications
                        .findById(
                                assignment.getStudent().getPersonId()
                        )
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "Student application not found for assignment "
                                                + assignmentId
                                )
                        );

        // End assignment.
        assignment.setAssignmentStatus(
                SalesAssignmentStatus.ENDED
        );

        assignment.setEndedAt(now);
        assignment.setEndReason(reason);

        assignments.save(assignment);

        // Added by Shweta - 2026-10-24
        // Save notifications inside the same transaction.
        // If notification persistence fails, expiry rolls back.
        notificationService.notifySalesAssignmentExpired(
                assignment,
                candidate
        );
    }
}
