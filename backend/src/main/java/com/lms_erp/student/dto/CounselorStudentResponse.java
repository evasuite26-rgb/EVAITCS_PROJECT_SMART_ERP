package com.lms_erp.student.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDate;

@Data
@AllArgsConstructor
public class CounselorStudentResponse {

    private Long personId;

    private String studentName;

    private String email;

    private String programName;

    private Long applicationStageId;

    private String applicationStage;

    // Latest "Convert to Employee" request status: SCHEDULED, ACCEPTED, COMPLETED, REJECTED or null.
    private String employeeConversionStatus;

    private Long batchId;
    private String batchName;
    private LocalDate batchStartDate;
    private LocalDate batchEndDate;
    private boolean canEditBatch;
}