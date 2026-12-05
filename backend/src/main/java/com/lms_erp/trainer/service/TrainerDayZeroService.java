package com.lms_erp.trainer.service;

import com.lms_erp.trainer.dto.DayZeroAssessmentRequest;
import com.lms_erp.trainer.dto.DayZeroAssessmentResponse;

public interface TrainerDayZeroService {

    DayZeroAssessmentResponse saveAssessment(
            DayZeroAssessmentRequest request
    );

    DayZeroAssessmentResponse getAssessment(
            Long studentBatchId
    );
}