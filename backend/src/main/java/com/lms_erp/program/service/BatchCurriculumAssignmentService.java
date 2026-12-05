package com.lms_erp.program.service;

import com.lms_erp.batch.dto.BatchCurriculumAssignmentRequest;
import com.lms_erp.batch.dto.BatchCurriculumAssignmentResponse;

public interface BatchCurriculumAssignmentService {

    BatchCurriculumAssignmentResponse assignCurriculum(
            BatchCurriculumAssignmentRequest request
    );
}