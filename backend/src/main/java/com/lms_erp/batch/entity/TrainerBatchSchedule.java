package com.lms_erp.batch.entity;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.batch.enums.TrainerBatchScheduleStatus;
import com.lms_erp.program.entity.Program;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "trainer_batch_schedules")
@Getter
@Setter
@NoArgsConstructor
public class TrainerBatchSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "schedule_id")
    private Long scheduleId;

    // =====================================================
    // TRAINER
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "trainer_person_id",
            nullable = false
    )
    private Employee trainer;

    // =====================================================
    // PROGRAM
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "program_id",
            nullable = false
    )
    private Program program;

    // =====================================================
    // SCHEDULE CONFIGURATION
    // =====================================================

    @Column(name = "schedule_start_date", nullable = false)
    private LocalDate scheduleStartDate;

    @Column(name = "schedule_duration_months", nullable = false)
    private Integer scheduleDurationMonths = 12;

    @Column(name = "batch_duration_weeks", nullable = false)
    private Integer batchDurationWeeks;

    // =====================================================
    // STATUS
    // =====================================================

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private TrainerBatchScheduleStatus status = TrainerBatchScheduleStatus.ACTIVE;

    // =====================================================
    // AUDIT
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_person_id")
    private Employee createdBy;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // =====================================================
    // SCHEDULE ITEMS
    // =====================================================

    @OneToMany(
            mappedBy = "schedule",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("sequenceNumber ASC")
    private List<BatchScheduleItem> scheduleItems = new ArrayList<>();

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