package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.BatchTransferHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BatchTransferHistoryRepository extends JpaRepository<BatchTransferHistory, Long> {

    /** Transfers into or out of a batch, newest first. */
    List<BatchTransferHistory> findByPreviousBatchIdOrNewBatchIdOrderByTransferredAtDesc(
            Long previousBatchId, Long newBatchId
    );

    List<BatchTransferHistory> findByStudentPersonIdOrderByTransferredAtDesc(Long studentPersonId);
}
