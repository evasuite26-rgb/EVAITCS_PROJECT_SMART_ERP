package com.lms_erp.trainer.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor

@Builder
public class TrainerBatchSummaryResponse {

    private Long batchId;

    private String batchCode;

    private String batchName;

    private Long enrolledStudentCount;

    private Long graduatedStudentCount;

    private Long placedStudentCount;

    private Long droppedStudentCount;

    public TrainerBatchSummaryResponse(
            Long batchId,
            String batchCode,
            String batchName,
            Long enrolledStudentCount,
            Long graduatedStudentCount,
            Long placedStudentCount,
            Long droppedStudentCount
    ) {
        this.batchId = batchId;
        this.batchCode = batchCode;
        this.batchName = batchName;
        this.enrolledStudentCount = enrolledStudentCount;
        this.graduatedStudentCount = graduatedStudentCount;
        this.placedStudentCount = placedStudentCount;
        this.droppedStudentCount = droppedStudentCount;
    }
}