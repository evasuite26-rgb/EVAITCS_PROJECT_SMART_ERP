package com.lms_erp.batch.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainerBatchScheduleResponse {

    private Long scheduleId;

    private Long trainerId;

    private String trainerName;

    private Long programId;

    private String programName;

    private LocalDate scheduleStartDate;

    private Integer scheduleDurationMonths;

    private Integer batchDurationWeeks;

    private String status;

    private List<TrainerBatchScheduleItemResponse> batches;
}