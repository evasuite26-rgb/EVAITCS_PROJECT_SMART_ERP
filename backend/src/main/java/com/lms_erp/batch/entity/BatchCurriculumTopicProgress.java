package com.lms_erp.batch.entity;

import com.lms_erp.batch.enums.TopicProgressStatus;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.program.entity.CurriculumTopic;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "batch_curriculum_topic_progress",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_batch_curriculum_topic_progress",
                        columnNames = {
                                "batch_id",
                                "curriculum_topic_id"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchCurriculumTopicProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "batch_topic_progress_id")
    private Long batchTopicProgressId;

    // ---------------------------------------------------------
    // BATCH
    // ---------------------------------------------------------

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "batch_id",
            nullable = false,
            foreignKey = @ForeignKey(
                    name = "fk_batch_topic_progress_batch"
            )
    )
    private Batch batch;

    // ---------------------------------------------------------
    // CURRICULUM TOPIC
    // ---------------------------------------------------------

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "curriculum_topic_id",
            nullable = false,
            foreignKey = @ForeignKey(
                    name = "fk_batch_topic_progress_topic"
            )
    )
    private CurriculumTopic curriculumTopic;

    // ---------------------------------------------------------
    // STATUS
    // ---------------------------------------------------------

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    @Builder.Default
    private TopicProgressStatus status =
            TopicProgressStatus.NOT_STARTED;

    // ---------------------------------------------------------
    // COMPLETION INFORMATION
    // ---------------------------------------------------------

    @Column(name = "completed_by_person_id")
    private Long completedByPersonId;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    // ---------------------------------------------------------
    // AUDIT
    // ---------------------------------------------------------

    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = UtcDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = UtcDateTime.now();
    }
}