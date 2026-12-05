package com.lms_erp.batch.entity;

import com.lms_erp.batch.enums.AssessmentReassignmentStatus;
import com.lms_erp.common.UtcDateTime;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One row per assessment trigger (batch + assessment week) whose First
 * Counsellor was on approved leave. It is both the Admin request and the
 * permanent reassignment history. batches.counselor_person_id is never changed.
 */
@Entity
@Table(
        name = "batch_assessment_counselor_reassignments",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_reassignment_trigger",
                columnNames = "trigger_id"
        )
)
@Getter
@Setter
public class AssessmentCounselorReassignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "reassignment_id")
    private Long reassignmentId;

    @Column(name = "trigger_id", nullable = false)
    private Long triggerId;

    @Column(name = "batch_id", nullable = false)
    private Long batchId;

    @Column(name = "assessment_week", nullable = false)
    private Integer assessmentWeek;

    @Column(name = "original_counselor_person_id", nullable = false)
    private Long originalCounselorPersonId;

    @Column(name = "leave_request_id", nullable = false)
    private Long leaveRequestId;

    @Column(name = "leave_start_date", nullable = false)
    private LocalDate leaveStartDate;

    @Column(name = "leave_end_date", nullable = false)
    private LocalDate leaveEndDate;

    @Column(name = "period_start_date", nullable = false)
    private LocalDate periodStartDate;

    @Column(name = "period_end_date", nullable = false)
    private LocalDate periodEndDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private AssessmentReassignmentStatus status =
            AssessmentReassignmentStatus.PENDING;

    @Column(name = "replacement_counselor_person_id")
    private Long replacementCounselorPersonId;

    @Column(name = "assigned_by_person_id")
    private Long assignedByPersonId;

    // All timestamps are UTC.
    @Column(name = "requested_at_utc", nullable = false, updatable = false)
    private LocalDateTime requestedAtUtc;

    @Column(name = "assigned_at_utc")
    private LocalDateTime assignedAtUtc;

    @PrePersist
    protected void onCreate() {
        if (requestedAtUtc == null) {
            requestedAtUtc = UtcDateTime.now();
        }
        if (status == null) {
            status = AssessmentReassignmentStatus.PENDING;
        }
    }
}
