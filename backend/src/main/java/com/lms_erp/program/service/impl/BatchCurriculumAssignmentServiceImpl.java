package com.lms_erp.program.service.impl;

import com.lms_erp.batch.dto.BatchCurriculumAssignmentRequest;
import com.lms_erp.batch.dto.BatchCurriculumAssignmentResponse;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchCurriculumAssignment;
import com.lms_erp.batch.entity.BatchCurriculumTopicProgress;
import com.lms_erp.batch.enums.TopicProgressStatus;
import com.lms_erp.batch.repository.BatchCurriculumAssignmentRepository;
import com.lms_erp.batch.repository.BatchCurriculumTopicProgressRepository;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.program.entity.CurriculumTopic;
import com.lms_erp.program.entity.ProgramCurriculumVersion;
import com.lms_erp.program.enums.CurriculumVersionStatus;
import com.lms_erp.program.repository.CurriculumTopicRepository;
import com.lms_erp.program.repository.ProgramCurriculumVersionRepository;
import com.lms_erp.program.service.BatchCurriculumAssignmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BatchCurriculumAssignmentServiceImpl
        implements BatchCurriculumAssignmentService {

    private final BatchRepository batchRepository;

    private final ProgramCurriculumVersionRepository
            curriculumVersionRepository;

    private final BatchCurriculumAssignmentRepository
            assignmentRepository;

    private final CurriculumTopicRepository
            curriculumTopicRepository;

    private final BatchCurriculumTopicProgressRepository
            topicProgressRepository;


    @Override
    public BatchCurriculumAssignmentResponse assignCurriculum(
            BatchCurriculumAssignmentRequest request) {

        // =====================================================
        // 1. VALIDATE REQUEST
        // =====================================================

        if (request == null) {
            throw new IllegalArgumentException(
                    "Curriculum assignment request is required"
            );
        }


        // =====================================================
        // 2. FIND BATCH
        // =====================================================

        Batch batch = batchRepository
                .findById(request.getBatchId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Batch not found: "
                                        + request.getBatchId()
                        )
                );


        // =====================================================
        // 3. FIND CURRICULUM VERSION
        // =====================================================

        ProgramCurriculumVersion curriculumVersion =
                curriculumVersionRepository
                        .findById(request.getCurriculumVersionId())
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Curriculum version not found: "
                                                + request
                                                .getCurriculumVersionId()
                                )
                        );


        // =====================================================
        // 4. CURRICULUM MUST BE PUBLISHED
        // =====================================================

        if (curriculumVersion.getStatus()
                != CurriculumVersionStatus.PUBLISHED) {

            throw new IllegalArgumentException(
                    "Only a PUBLISHED curriculum can be assigned to a batch."
            );
        }


        // =====================================================
        // 5. SAME PROGRAM VALIDATION
        // =====================================================

        if (batch.getProgram() == null
                || curriculumVersion.getProgram() == null
                || !batch.getProgram()
                .getProgramId()
                .equals(
                        curriculumVersion
                                .getProgram()
                                .getProgramId()
                )) {

            throw new IllegalArgumentException(
                    "Batch and curriculum must belong to the same program."
            );
        }


        // =====================================================
        // 6. CHECK ACTIVE ASSIGNMENT
        // =====================================================

        if (assignmentRepository
                .findByBatchBatchIdAndActiveTrue(
                        batch.getBatchId()
                )
                .isPresent()) {

            throw new IllegalArgumentException(
                    "This batch already has an active curriculum assignment."
            );
        }


        // =====================================================
        // 7. CREATE CURRICULUM ASSIGNMENT
        // =====================================================

        BatchCurriculumAssignment assignment =
                BatchCurriculumAssignment.builder()
                        .batch(batch)
                        .curriculumVersion(curriculumVersion)
                        .effectiveFrom(
                                request.getEffectiveFrom() != null
                                        ? request.getEffectiveFrom()
                                        : LocalDate.now()
                        )
                        .active(true)
                        .build();


        assignment =
                assignmentRepository.save(assignment);


        // =====================================================
        // 8. GET ALL TOPICS OF CURRICULUM
        // =====================================================

        List<CurriculumTopic> topics =
                curriculumTopicRepository
                        .findByCurriculumWeekCurriculumVersionCurriculumVersionIdOrderByCurriculumWeekWeekNumberAscDisplayOrderAsc(
                                curriculumVersion
                                        .getCurriculumVersionId()
                        );


        // =====================================================
        // 9. CREATE TOPIC PROGRESS
        // =====================================================

        for (CurriculumTopic topic : topics) {

            BatchCurriculumTopicProgress progress =
                    BatchCurriculumTopicProgress.builder()
                            .batch(batch)
                            .curriculumTopic(topic)
                            .status(
                                    TopicProgressStatus.NOT_STARTED
                            )
                            .build();

            topicProgressRepository.save(progress);
        }


        // =====================================================
        // 10. RETURN RESPONSE
        // =====================================================

        return BatchCurriculumAssignmentResponse.builder()
                .batchCurriculumAssignmentId(
                        assignment
                                .getBatchCurriculumAssignmentId()
                )
                .batchId(
                        batch.getBatchId()
                )
                .curriculumVersionId(
                        curriculumVersion
                                .getCurriculumVersionId()
                )
                .curriculumVersionName(
                        curriculumVersion
                                .getVersionName()
                )
                .versionNumber(
                        curriculumVersion
                                .getVersionNumber()
                )
                .effectiveFrom(
                        assignment.getEffectiveFrom()
                )
                .effectiveTo(
                        assignment.getEffectiveTo()
                )
                .active(
                        assignment.getActive()
                )
                .build();
    }
}