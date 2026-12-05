package com.lms_erp.batch.entity;

import com.lms_erp.batch.enums.BatchScheduleItemStatus;
import com.lms_erp.common.UtcDateTime;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "batch_schedule_items",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_bsi_schedule_sequence",
                        columnNames = {
                                "schedule_id",
                                "sequence_number"
                        }
                ),
                @UniqueConstraint(
                        name = "uq_bsi_schedule_batch",
                        columnNames = {
                                "schedule_id",
                                "batch_id"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class BatchScheduleItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "schedule_item_id")
    private Long scheduleItemId;

    // =====================================================
    // SCHEDULE
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "schedule_id",
            nullable = false
    )
    private TrainerBatchSchedule schedule;

    // =====================================================
    // BATCH
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "batch_id",
            nullable = false
    )
    private Batch batch;

    // =====================================================
    // SEQUENCE
    // =====================================================

    @Column(name = "sequence_number", nullable = false)
    private Integer sequenceNumber;

    // =====================================================
    // PLANNED DATES
    // =====================================================

    @Column(name = "planned_start_date", nullable = false)
    private LocalDate plannedStartDate;

    @Column(name = "planned_end_date", nullable = false)
    private LocalDate plannedEndDate;

    // =====================================================
    // STATUS
    // =====================================================

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private BatchScheduleItemStatus status = BatchScheduleItemStatus.PLANNED;

    // =====================================================
    // AUDIT
    // =====================================================

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // =====================================================
    // LIFECYCLE
    // =====================================================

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