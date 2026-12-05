package com.lms_erp.student.repository;

import com.lms_erp.student.entity.StudentBatchStageHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;


public interface StudentBatchStageHistoryRepository
        extends JpaRepository<StudentBatchStageHistory, Long> {

    List<StudentBatchStageHistory>
    findByStudentBatch_StudentBatchIdOrderByChangedAtDescHistoryIdDesc(
            Long studentBatchId
    );

    long countByChangedAtGreaterThanEqualAndChangedAtLessThan(
            LocalDateTime from,
            LocalDateTime to
    );
}