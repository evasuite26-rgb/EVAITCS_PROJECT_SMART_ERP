package com.lms_erp.candidatecoordinator.entity;

import com.lms_erp.person.entity.Person;
import com.lms_erp.student.entity.StudentBatch;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "candidate_coordinator_assignments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateCoordinatorAssignment {

    public enum AssignmentStatus {
        SCHEDULED,
        ACTIVE,
        ENDED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "assignment_id")
    private Long assignmentId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "candidate_person_id", nullable = false)
    private Person candidate;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "coordinator_person_id", nullable = false)
    private Person coordinator;

    // Null for system-generated Week-9 round-robin assignments; populated for
    // manually created assignments. This avoids falsely attributing automation
    // to an Admin account.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_by_person_id", nullable = true)
    private Person assignedBy;

    // Added by Shweta - 2026-11-27
    // Links the coordinator assignment to the exact student enrollment.
    // Nullable for existing manual Sales / Placed assignments.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_batch_id")
    private StudentBatch studentBatch;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "assignment_status",
            nullable = false,
            columnDefinition = "ENUM('SCHEDULED','ACTIVE','ENDED')"
    )
    @Builder.Default
    private AssignmentStatus assignmentStatus = AssignmentStatus.ACTIVE;

    @Column(name = "assigned_at", nullable = false)
    private LocalDateTime assignedAt;

    @Column(name = "ended_at")
    private LocalDateTime endedAt;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}