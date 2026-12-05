
package com.lms_erp.student.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StudentAssessmentStudentResponse {

    private Long studentPersonId;

    private String studentName;

    private boolean assessmentCompleted;

    private boolean externalAssessmentCompleted;

    private Double assessmentAverage;

    private String assessmentPerformanceLevel;

    private Double externalAssessmentAverage;

    private String externalAssessmentPerformanceLevel;
}
