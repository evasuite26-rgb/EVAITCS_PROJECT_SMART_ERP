package com.lms_erp.batch.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssessmentScheduleResponse {

    private Long batchId;

    private Integer assessmentWeek;

    private Long studentPersonId;

    private String studentName;

    private String assessmentDate;

    private String assessmentTime;

    private String status;
}