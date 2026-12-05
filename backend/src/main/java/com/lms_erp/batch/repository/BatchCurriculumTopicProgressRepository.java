package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.BatchCurriculumTopicProgress;
import com.lms_erp.batch.enums.TopicProgressStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface BatchCurriculumTopicProgressRepository
        extends JpaRepository<BatchCurriculumTopicProgress, Long> {

    List<BatchCurriculumTopicProgress>
    findByBatchBatchId(Long batchId);

    Optional<BatchCurriculumTopicProgress>
    findByBatchBatchIdAndCurriculumTopicCurriculumTopicId(
            Long batchId,
            Long topicId
    );

    long countByBatchBatchIdAndStatus(
            Long batchId,
            TopicProgressStatus status
    );

    long countByBatchBatchId(Long batchId);

    long countByBatchBatchIdAndCurriculumTopicCurriculumWeekWeekNumberAndStatus(
            Long batchId,
            Integer weekNumber,
            TopicProgressStatus status
    );

    List<BatchCurriculumTopicProgress>
    findByBatchBatchIdAndCurriculumTopicCurriculumWeekCurriculumVersionCurriculumVersionId(
            Long batchId,
            Long curriculumVersionId
    );
    // Added by Shweta - 2026-11-25
    // Executive dashboard: [trainerId, total topics, completed topics]
    // for each trainer's running batches.
    @Query("""
            SELECT p.batch.trainer.personId,
                   COUNT(p),
                   SUM(CASE WHEN p.status =
                       com.lms_erp.batch.enums.TopicProgressStatus.COMPLETED
                       THEN 1 ELSE 0 END)
            FROM BatchCurriculumTopicProgress p
            WHERE p.batch.trainer IS NOT NULL
              AND UPPER(p.batch.batchStatus.batchStatusName)
                  NOT IN ('COMPLETED', 'CANCELLED')
            GROUP BY p.batch.trainer.personId
            """)
    List<Object[]> countTopicsByTrainer();
}