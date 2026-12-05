package com.lms_erp.batch.controller;

import com.lms_erp.batch.dto.TrainerBatchScheduleItemResponse;
import com.lms_erp.batch.service.BatchScheduleItemService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/batch-schedule-items")
@RequiredArgsConstructor
public class BatchScheduleItemController {

    private final BatchScheduleItemService batchScheduleItemService;

    // =====================================================
    // GET ITEM BY ID
    // =====================================================

    @GetMapping("/{scheduleItemId}")
    public ResponseEntity<TrainerBatchScheduleItemResponse> getScheduleItem(
            @PathVariable Long scheduleItemId
    ) {

        return ResponseEntity.ok(
                batchScheduleItemService.getScheduleItem(
                        scheduleItemId
                )
        );
    }

    // =====================================================
    // GET ALL ITEMS OF A SCHEDULE
    // =====================================================

    @GetMapping("/schedule/{scheduleId}")
    public ResponseEntity<List<TrainerBatchScheduleItemResponse>>
    getItemsBySchedule(
            @PathVariable Long scheduleId
    ) {

        return ResponseEntity.ok(
                batchScheduleItemService.getItemsBySchedule(
                        scheduleId
                )
        );
    }

    // =====================================================
    // GET ITEM BY BATCH
    // =====================================================

    @GetMapping("/batch/{batchId}")
    public ResponseEntity<TrainerBatchScheduleItemResponse>
    getItemByBatch(
            @PathVariable Long batchId
    ) {

        return ResponseEntity.ok(
                batchScheduleItemService.getItemByBatch(
                        batchId
                )
        );
    }

    // =====================================================
    // GET ALL FUTURE ITEMS AFTER A SEQUENCE
    // =====================================================

    @GetMapping("/schedule/{scheduleId}/after/{sequenceNumber}")
    public ResponseEntity<List<TrainerBatchScheduleItemResponse>>
    getItemsAfterSequence(
            @PathVariable Long scheduleId,
            @PathVariable Integer sequenceNumber
    ) {

        return ResponseEntity.ok(
                batchScheduleItemService
                        .getItemsAfterSequence(
                                scheduleId,
                                sequenceNumber
                        )
        );
    }

    // =====================================================
    // GET LAST BATCH OF SCHEDULE
    // =====================================================

    @GetMapping("/schedule/{scheduleId}/last")
    public ResponseEntity<TrainerBatchScheduleItemResponse>
    getLastItem(
            @PathVariable Long scheduleId
    ) {

        return ResponseEntity.ok(
                batchScheduleItemService.getLastItem(
                        scheduleId
                )
        );
    }
}