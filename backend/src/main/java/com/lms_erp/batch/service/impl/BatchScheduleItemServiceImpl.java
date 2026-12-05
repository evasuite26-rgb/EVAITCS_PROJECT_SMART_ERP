package com.lms_erp.batch.service.impl;

import com.lms_erp.batch.dto.TrainerBatchScheduleItemResponse;
import com.lms_erp.batch.entity.BatchScheduleItem;
import com.lms_erp.batch.repository.BatchScheduleItemRepository;
import com.lms_erp.batch.service.BatchScheduleItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BatchScheduleItemServiceImpl
        implements BatchScheduleItemService {

    private final BatchScheduleItemRepository
            batchScheduleItemRepository;

    // =====================================================
    // GET ITEM BY ID
    // =====================================================

    @Override
    public TrainerBatchScheduleItemResponse getScheduleItem(
            Long scheduleItemId
    ) {

        BatchScheduleItem item =
                batchScheduleItemRepository
                        .findById(scheduleItemId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Schedule item not found: "
                                                + scheduleItemId
                                )
                        );

        return mapToResponse(item);
    }

    // =====================================================
    // GET ALL ITEMS OF SCHEDULE
    // =====================================================

    @Override
    public List<TrainerBatchScheduleItemResponse> getItemsBySchedule(
            Long scheduleId
    ) {

        return batchScheduleItemRepository
                .findByScheduleScheduleIdOrderBySequenceNumberAsc(
                        scheduleId
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // =====================================================
    // GET ITEM BY BATCH
    // =====================================================

    @Override
    public TrainerBatchScheduleItemResponse getItemByBatch(
            Long batchId
    ) {

        BatchScheduleItem item =
                batchScheduleItemRepository
                        .findByBatchBatchId(batchId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Schedule item not found for batch: "
                                                + batchId
                                )
                        );

        return mapToResponse(item);
    }

    // =====================================================
    // GET ITEMS AFTER A SEQUENCE
    // =====================================================

    @Override
    public List<TrainerBatchScheduleItemResponse> getItemsAfterSequence(
            Long scheduleId,
            Integer sequenceNumber
    ) {

        return batchScheduleItemRepository
                .findByScheduleScheduleIdAndSequenceNumberGreaterThanOrderBySequenceNumberAsc(
                        scheduleId,
                        sequenceNumber
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // =====================================================
    // GET LAST ITEM
    // =====================================================

    @Override
    public TrainerBatchScheduleItemResponse getLastItem(
            Long scheduleId
    ) {

        BatchScheduleItem item =
                batchScheduleItemRepository
                        .findFirstByScheduleScheduleIdOrderBySequenceNumberDesc(
                                scheduleId
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "No schedule items found for schedule: "
                                                + scheduleId
                                )
                        );

        return mapToResponse(item);
    }

    // =====================================================
    // ENTITY → DTO
    // =====================================================

    private TrainerBatchScheduleItemResponse mapToResponse(
            BatchScheduleItem item
    ) {

        return TrainerBatchScheduleItemResponse.builder()
                .scheduleItemId(
                        item.getScheduleItemId()
                )
                .batchId(
                        item.getBatch() != null
                                ? item.getBatch().getBatchId()
                                : null
                )
                .batchCode(
                        item.getBatch() != null
                                ? item.getBatch().getBatchCode()
                                : null
                )
                .batchName(
                        item.getBatch() != null
                                ? item.getBatch().getBatchName()
                                : null
                )
                .sequenceNumber(
                        item.getSequenceNumber()
                )
                .plannedStartDate(
                        item.getPlannedStartDate()
                )
                .plannedEndDate(
                        item.getPlannedEndDate()
                )
                .status(
                        item.getStatus() != null
                                ? item.getStatus().name()
                                : null
                )
                .build();
    }
}