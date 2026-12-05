package com.lms_erp.sales.entity;

import com.lms_erp.person.entity.Person;
import com.lms_erp.sales.enums.SalesAssignmentEndReason;
import com.lms_erp.sales.enums.SalesAssignmentLifecyclePhase;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sales_student_assignments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesStudentAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sales_student_assignment_id")
    private Long salesStudentAssignmentId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "student_person_id",
            nullable = false
    )
    private Person student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "sales_employee_person_id",
            nullable = false
    )
    private Person salesEmployee;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "assigned_by_person_id",
            nullable = false
    )
    private Person assignedBy;


    @Enumerated(EnumType.STRING)
    @Column(
            name = "assignment_status",
            nullable = false,
            length = 20
    )
    @Builder.Default
    private SalesAssignmentStatus assignmentStatus =
            SalesAssignmentStatus.ACTIVE;


    @Column(
            name = "assigned_at",
            nullable = false
    )
    private LocalDateTime assignedAt;


    @Column(name = "ended_at")
    private LocalDateTime endedAt;


    // Added by Shweta - 2026-10-24
// Current assignment phase and duration.
    @Enumerated(EnumType.STRING)
    @Column(name = "lifecycle_phase", length = 30)
    private SalesAssignmentLifecyclePhase lifecyclePhase;

    // Added by Shweta - 2026-10-24
    @Column(name = "lifecycle_cycle_number")
    private Integer lifecycleCycleNumber;

    // Added by Shweta - 2026-10-24
    @Column(name = "lifecycle_due_at")
    private LocalDateTime lifecycleDueAt;

    // Added by Shweta - 2026-10-24
    @Enumerated(EnumType.STRING)
    @Column(name = "end_reason", length = 40)
    private SalesAssignmentEndReason endReason;

    // Added by Shweta - 2026-10-24
    @Column(
            name = "profile_reconfirmation_required",
            nullable = false
    )
    @Builder.Default
    private Boolean profileReconfirmationRequired = false;

}