package com.lms_erp.batch.entity;

import com.lms_erp.common.UtcDateTime;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import com.lms_erp.batch.enums.BatchAssessmentTriggerStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "batch_assessment_triggers",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_batch_assessment_week",
                        columnNames = {"batch_id", "assessment_week"}
                )
        },
        indexes = {
                @Index(
                        name = "idx_assessment_trigger_date",
                        columnList = "trigger_date"
                ),
                @Index(
                        name = "idx_assessment_trigger_status",
                        columnList = "status"
                )
        }
)
@Getter
@Setter
public class BatchAssessmentTrigger {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "trigger_id")
    private Long triggerId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "batch_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_assessment_trigger_batch")
    )
    private Batch batch;

    @Column(name = "assessment_week", nullable = false)
    private Integer assessmentWeek;

    @Column(name = "trigger_date", nullable = false)
    private LocalDate triggerDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private BatchAssessmentTriggerStatus status =
            BatchAssessmentTriggerStatus.PENDING;
    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(name = "notified_at")
    private LocalDateTime notifiedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = UtcDateTime.now();
        }
        if (status == null) {
            status = BatchAssessmentTriggerStatus.PENDING;
        }
    }
}