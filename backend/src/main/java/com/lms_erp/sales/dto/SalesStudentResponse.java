package com.lms_erp.sales.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
public class SalesStudentResponse {

    //Sales student listing response
    private Long studentPersonId;

    private String studentName;

    private Long batchId;

    private String batchName;

    private LocalDate completedDate;

    private Boolean assigned;
}