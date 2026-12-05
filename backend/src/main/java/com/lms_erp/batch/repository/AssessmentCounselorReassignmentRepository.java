package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.AssessmentCounselorReassignment;
import com.lms_erp.batch.enums.AssessmentReassignmentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AssessmentCounselorReassignmentRepository
        extends JpaRepository<AssessmentCounselorReassignment, Long> {

    boolean existsByTriggerId(Long triggerId);

    Optional<AssessmentCounselorReassignment> findByBatchIdAndAssessmentWeek(
            Long batchId,
            Integer assessmentWeek
    );

    List<AssessmentCounselorReassignment> findByStatusOrderByRequestedAtUtcAsc(
            AssessmentReassignmentStatus status
    );

    // Row lock so two simultaneous Save/Assign clicks cannot both succeed.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM AssessmentCounselorReassignment r WHERE r.reassignmentId = :id")
    Optional<AssessmentCounselorReassignment> findByIdForUpdate(@Param("id") Long id);
}
