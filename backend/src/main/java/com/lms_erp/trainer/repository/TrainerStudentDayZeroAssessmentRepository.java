package com.lms_erp.trainer.repository;

import com.lms_erp.trainer.entity.TrainerStudentDayZeroAssessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TrainerStudentDayZeroAssessmentRepository
        extends JpaRepository<TrainerStudentDayZeroAssessment, Long> {

    Optional<TrainerStudentDayZeroAssessment>
    findByStudentBatchStudentBatchId(Long studentBatchId);

    boolean existsByStudentBatchStudentBatchId(Long studentBatchId);
}