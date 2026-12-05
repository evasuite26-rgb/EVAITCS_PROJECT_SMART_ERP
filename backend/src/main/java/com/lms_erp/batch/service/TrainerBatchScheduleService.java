package com.lms_erp.batch.service;

import com.lms_erp.batch.dto.TrainerBatchScheduleCreateRequest;
import com.lms_erp.batch.dto.TrainerBatchScheduleResponse;
import com.lms_erp.batch.entity.Batch;

import java.util.List;

public interface TrainerBatchScheduleService {

    TrainerBatchScheduleResponse createSchedule(
            TrainerBatchScheduleCreateRequest request
    );

    /**
     * Creates the trainer schedule using an already-created first batch.
     * The existing batch becomes sequence 1; subsequent 9-week batches
     * are generated from its end date for the 12-month planning horizon.
     */
    TrainerBatchScheduleResponse createScheduleForBatch(
            Batch batch,
            Integer batchDurationWeeks
    );

    TrainerBatchScheduleResponse getSchedule(
            Long scheduleId
    );

    List<TrainerBatchScheduleResponse> getSchedulesByTrainer(
            Long trainerId
    );

    TrainerBatchScheduleResponse getActiveScheduleByTrainer(
            Long trainerId
    );

    /**
     * Recalculates all batches after an edited batch in the same
     * trainer schedule. The edited batch keeps its new dates; every
     * following batch starts on the next day and keeps the schedule's
     * configured recurring duration (normally 9 weeks).
     */
    void rescheduleFollowingBatches(
            Batch editedBatch
    );

    /**
     * Extends the affected part of a trainer schedule when an approved
     * leave interrupts the trainer's batch timeline.
     */
    void extendScheduleForApprovedLeave(
            Long trainerPersonId,
            java.time.LocalDate leaveStartDate,
            java.time.LocalDate leaveEndDate
    );
}