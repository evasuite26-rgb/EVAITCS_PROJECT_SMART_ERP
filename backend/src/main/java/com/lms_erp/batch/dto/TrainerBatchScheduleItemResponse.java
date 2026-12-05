package com.lms_erp.batch.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainerBatchScheduleItemResponse {

    private Long scheduleItemId;

    private Long batchId;

    private String batchCode;

    private String batchName;

    private Integer sequenceNumber;

    private LocalDate plannedStartDate;

    private LocalDate plannedEndDate;

    private String status;
}