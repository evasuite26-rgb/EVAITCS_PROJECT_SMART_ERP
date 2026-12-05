package com.lms_erp.batch.service;

import com.lms_erp.batch.dto.TrainerBatchScheduleItemResponse;

import java.util.List;

public interface BatchScheduleItemService {

    TrainerBatchScheduleItemResponse getScheduleItem(
            Long scheduleItemId
    );

    List<TrainerBatchScheduleItemResponse> getItemsBySchedule(
            Long scheduleId
    );

    TrainerBatchScheduleItemResponse getItemByBatch(
            Long batchId
    );

    List<TrainerBatchScheduleItemResponse> getItemsAfterSequence(
            Long scheduleId,
            Integer sequenceNumber
    );

    TrainerBatchScheduleItemResponse getLastItem(
            Long scheduleId
    );
}