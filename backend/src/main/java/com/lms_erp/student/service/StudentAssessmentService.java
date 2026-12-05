package com.lms_erp.student.service;

import com.lms_erp.student.dto.StudentAssessmentRequest;
import com.lms_erp.student.dto.StudentAssessmentResponse;
import com.lms_erp.student.dto.StudentAssessmentStudentResponse;

import java.util.List;

public interface StudentAssessmentService {

    StudentAssessmentResponse getOrCreateAssessment(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType,
            Long evaluatorPersonId
    );

    StudentAssessmentResponse saveAssessment(
            StudentAssessmentRequest request
    );

    StudentAssessmentResponse getAssessment(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType
    );

    List<StudentAssessmentResponse> getVisibleAssessmentResults(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek
    );

    List<StudentAssessmentResponse> getStudentAssessmentResults(
            Long studentPersonId
    );

    boolean isAssessmentCompleted(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType
    );

    boolean isBatchAssessmentCompleted(
            Long batchId,
            Integer assessmentWeek,
            String evaluatorType
    );

    List<StudentAssessmentStudentResponse> getBatchStudentsForAssessment(
            Long batchId,
            Integer assessmentWeek
    );

    StudentAssessmentResponse startExternalTrainerAssessment(
            Long meetingId,
            Long evaluatorPersonId
    );
}