package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.BatchScheduleItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BatchScheduleItemRepository
        extends JpaRepository<BatchScheduleItem, Long> {

    List<BatchScheduleItem> findByScheduleScheduleIdOrderBySequenceNumberAsc(
            Long scheduleId
    );

    Optional<BatchScheduleItem> findByScheduleScheduleIdAndSequenceNumber(
            Long scheduleId,
            Integer sequenceNumber
    );

    Optional<BatchScheduleItem> findByBatchBatchId(Long batchId);

    List<BatchScheduleItem> findByScheduleScheduleIdAndSequenceNumberGreaterThanOrderBySequenceNumberAsc(
            Long scheduleId,
            Integer sequenceNumber
    );

    Optional<BatchScheduleItem> findFirstByScheduleScheduleIdOrderBySequenceNumberDesc(
            Long scheduleId
    );

    boolean existsByScheduleScheduleIdAndBatchBatchId(
            Long scheduleId,
            Long batchId
    );
}