
package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.BatchAssessmentTrigger;
import com.lms_erp.batch.enums.BatchAssessmentTriggerStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BatchAssessmentTriggerRepository
        extends JpaRepository<BatchAssessmentTrigger, Long> {

    Optional<BatchAssessmentTrigger> findByBatch_BatchIdAndAssessmentWeek(
            Long batchId,
            Integer assessmentWeek
    );

    @Query("""
            SELECT t
            FROM BatchAssessmentTrigger t
            JOIN FETCH t.batch b
            WHERE t.status = :status
              AND t.triggerDate <= :triggerDate
            """)
    List<BatchAssessmentTrigger> findPendingTriggers(
            @Param("status") BatchAssessmentTriggerStatus status,
            @Param("triggerDate") LocalDate triggerDate
    );

    boolean existsByBatch_BatchIdAndAssessmentWeek(
            Long batchId,
            Integer assessmentWeek
    );
}
