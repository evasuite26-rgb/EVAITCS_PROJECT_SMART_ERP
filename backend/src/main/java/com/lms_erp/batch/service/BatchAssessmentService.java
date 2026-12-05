package com.lms_erp.batch.service;

import com.lms_erp.batch.dto.AssessmentScheduleRequest;
import com.lms_erp.batch.dto.AssessmentScheduleResponse;
import com.lms_erp.batch.dto.AssessmentStudentResponse;

import java.util.List;

public interface BatchAssessmentService {

    List<AssessmentStudentResponse> getAssessmentStudents(
            Long batchId,
            Integer week
    );

    AssessmentScheduleResponse scheduleAssessment(
            AssessmentScheduleRequest request
    );
}