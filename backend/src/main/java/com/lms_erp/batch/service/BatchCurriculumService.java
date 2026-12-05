package com.lms_erp.batch.service;

import com.lms_erp.batch.dto.BatchCurriculumAssignmentRequest;
import com.lms_erp.batch.dto.BatchCurriculumAssignmentResponse;
import com.lms_erp.batch.dto.BatchCurriculumResponse;
import com.lms_erp.batch.dto.BatchCurriculumTopicResponse;
import com.lms_erp.batch.dto.UpdateTopicProgressRequest;

public interface BatchCurriculumService {

    BatchCurriculumAssignmentResponse assignCurriculum(
            BatchCurriculumAssignmentRequest request
    );

    BatchCurriculumResponse getBatchCurriculum(Long batchId);

    BatchCurriculumTopicResponse updateTopicProgress(
            Long batchId,
            Long topicId,
            UpdateTopicProgressRequest request
    );

    boolean isAssessmentAvailable(Long batchId, Integer milestoneWeek);
    BatchCurriculumAssignmentResponse migrateCurriculum(
            Long batchId,
            BatchCurriculumAssignmentRequest request
    );
}
