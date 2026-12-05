package com.lms_erp.batch.dto;

import lombok.*;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchResponse {

    private Long batchId;

    private String batchCode;

    private String batchName;

    private String trainerName;


    private String programName;

    private String status;

    private LocalDate startDate;

    private LocalDate endDate;

    private Integer currentStrength;

    private Integer maxStudents;

    /** Constructor for JPQL projections where COUNT returns Long. */
    public BatchResponse(
            Long batchId,
            String batchCode,
            String batchName,
            String trainerName,
            String programName,
            String status,
            LocalDate startDate,
            LocalDate endDate,
            Long currentStrength,
            Integer maxStudents
    ) {
        this.batchId = batchId;
        this.batchCode = batchCode;
        this.batchName = batchName;
        this.trainerName = trainerName;
        this.programName = programName;
        this.status = status;
        this.startDate = startDate;
        this.endDate = endDate;
        this.currentStrength = currentStrength == null ? 0 : Math.toIntExact(currentStrength);
        this.maxStudents = maxStudents;
    }
}