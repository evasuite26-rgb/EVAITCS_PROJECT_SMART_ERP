
package com.lms_erp.candidatecoordinator.entity;

import com.lms_erp.person.entity.Person;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "candidate_coordinator_call_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidateCoordinatorCallLog {

    public enum CallOutcome {
        ANSWERED,
        NO_ANSWER,
        BUSY,
        CALLBACK_REQUESTED,
        WRONG_NUMBER,
        COMPLAINT,
        OTHER
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "call_log_id")
    private Long callLogId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "task_id", nullable = false)
    private CandidateCoordinatorFollowupTask task;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "called_by_person_id", nullable = false)
    private Person calledBy;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "call_outcome",
            nullable = false,
            columnDefinition = "ENUM('ANSWERED','NO_ANSWER','BUSY','CALLBACK_REQUESTED','WRONG_NUMBER','COMPLAINT','OTHER')"
    )
    private CallOutcome callOutcome;

    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "callback_date")
    private LocalDate callbackDate;

    @Column(name = "called_at", nullable = false)
    private LocalDateTime calledAt;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
