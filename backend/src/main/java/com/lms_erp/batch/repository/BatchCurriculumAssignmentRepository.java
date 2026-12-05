package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.BatchCurriculumAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BatchCurriculumAssignmentRepository
        extends JpaRepository<BatchCurriculumAssignment, Long> {

    Optional<BatchCurriculumAssignment> findByBatchBatchIdAndActiveTrue(
            Long batchId
    );
}