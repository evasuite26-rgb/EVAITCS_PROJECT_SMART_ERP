package com.lms_erp.batch.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssessmentStudentResponse {

    private Long personId;

    private String studentName;

    private String PhoneNumber;

    private String email;

    private String assessmentStatus;

    private boolean assessmentCompleted;

    private boolean externalAssessmentCompleted;

    private String preferredDate;

    private String preferredTime;
}