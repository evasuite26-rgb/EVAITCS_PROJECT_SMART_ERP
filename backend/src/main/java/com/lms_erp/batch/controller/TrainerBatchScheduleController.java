package com.lms_erp.batch.controller;

import com.lms_erp.batch.dto.TrainerBatchScheduleCreateRequest;
import com.lms_erp.batch.dto.TrainerBatchScheduleResponse;
import com.lms_erp.batch.service.TrainerBatchScheduleService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/batch-schedules")
@RequiredArgsConstructor
public class TrainerBatchScheduleController {

    private final TrainerBatchScheduleService
            trainerBatchScheduleService;

    // =====================================================
    // CREATE TRAINER 12-MONTH SCHEDULE
    // =====================================================

    @PostMapping
    public ResponseEntity<TrainerBatchScheduleResponse> createSchedule(
            @RequestBody TrainerBatchScheduleCreateRequest request
    ) {

        TrainerBatchScheduleResponse response =
                trainerBatchScheduleService.createSchedule(
                        request
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // =====================================================
    // GET SCHEDULE BY ID
    // =====================================================

    @GetMapping("/{scheduleId}")
    public ResponseEntity<TrainerBatchScheduleResponse> getSchedule(
            @PathVariable Long scheduleId
    ) {

        return ResponseEntity.ok(
                trainerBatchScheduleService.getSchedule(
                        scheduleId
                )
        );
    }

    // =====================================================
    // GET ALL SCHEDULES OF TRAINER
    // =====================================================

    @GetMapping("/trainer/{trainerId}")
    public ResponseEntity<List<TrainerBatchScheduleResponse>>
    getSchedulesByTrainer(
            @PathVariable Long trainerId
    ) {

        return ResponseEntity.ok(
                trainerBatchScheduleService
                        .getSchedulesByTrainer(trainerId)
        );
    }

    // =====================================================
    // GET ACTIVE SCHEDULE OF TRAINER
    // =====================================================

    @GetMapping("/trainer/{trainerId}/active")
    public ResponseEntity<TrainerBatchScheduleResponse>
    getActiveScheduleByTrainer(
            @PathVariable Long trainerId
    ) {

        return ResponseEntity.ok(
                trainerBatchScheduleService
                        .getActiveScheduleByTrainer(trainerId)
        );
    }
}