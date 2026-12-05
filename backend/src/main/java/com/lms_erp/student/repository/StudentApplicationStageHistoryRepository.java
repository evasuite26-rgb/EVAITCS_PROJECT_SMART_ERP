package com.lms_erp.student.repository;

import com.lms_erp.student.entity.StudentApplicationStageHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// Added by Shweta - 2026-10-30
public interface StudentApplicationStageHistoryRepository
        extends JpaRepository<StudentApplicationStageHistory, Long> {

    List<StudentApplicationStageHistory>
    findByStudentApplication_PersonIdOrderByChangedAtDescHistoryIdDesc(
            Long personId
    );

    // Added by Shweta - 2026-11-20
    long countByChangedAtGreaterThanEqualAndChangedAtLessThan(
            LocalDateTime from,
            LocalDateTime to
    );

    Optional<StudentApplicationStageHistory>
    findFirstByStudentApplication_PersonIdAndNewStage_ApplicationStageNameIgnoreCaseOrderByChangedAtDescHistoryIdDesc(
            Long personId,
            String stageName
    );
}