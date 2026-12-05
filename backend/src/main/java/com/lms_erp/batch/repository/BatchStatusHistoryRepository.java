package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.BatchStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

// Added by Shweta - 2026-10-30
public interface BatchStatusHistoryRepository
        extends JpaRepository<BatchStatusHistory, Long> {

    List<BatchStatusHistory>
    findByBatch_BatchIdOrderByChangedAtDescHistoryIdDesc(
            Long batchId
    );
}