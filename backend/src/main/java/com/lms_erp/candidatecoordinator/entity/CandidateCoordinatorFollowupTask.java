
package com.lms_erp.candidatecoordinator.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "candidate_coordinator_followup_tasks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateCoordinatorFollowupTask {

    public enum FollowupPhase {
        IN_CLASS,
        SALES,
        PLACED
    }

    public enum TaskStatus {
        PENDING,
        COMPLETED,
        CANCELLED,
        ESCALATED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "task_id")
    private Long taskId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assignment_id", nullable = false)
    private CandidateCoordinatorAssignment assignment;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "phase",
            nullable = false,
            columnDefinition = "ENUM('IN_CLASS','SALES','PLACED')"
    )
    private FollowupPhase phase;

    @Column(name = "scheduled_date", nullable = false)
    private LocalDate scheduledDate;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "task_status",
            nullable = false,
            columnDefinition = "ENUM('PENDING','COMPLETED','CANCELLED','ESCALATED')"
    )
    @Builder.Default
    private TaskStatus taskStatus = TaskStatus.PENDING;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
