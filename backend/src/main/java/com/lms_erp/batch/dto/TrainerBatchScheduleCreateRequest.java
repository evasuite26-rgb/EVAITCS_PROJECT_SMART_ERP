package com.lms_erp.batch.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class TrainerBatchScheduleCreateRequest {

    // =====================================================
    // PROGRAM & TRAINER
    // =====================================================

    private Long programId;

    private Long trainerId;

    // =====================================================
    // FIRST BATCH
    // =====================================================

    private String batchCode;

    private Long batchStatusId;

    private LocalDate scheduleStartDate;

    private Integer minStudents;

    private Integer maxStudents;

    // =====================================================
    // SCHEDULE CONFIGURATION
    // =====================================================

    private Integer scheduleDurationMonths = 12;

    private Integer batchDurationWeeks;
}