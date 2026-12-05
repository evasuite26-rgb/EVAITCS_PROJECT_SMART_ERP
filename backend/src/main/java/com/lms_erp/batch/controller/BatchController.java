package com.lms_erp.batch.controller;

import com.lms_erp.batch.dto.*;
import com.lms_erp.batch.service.BatchService;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/batches")
@RequiredArgsConstructor

public class BatchController {

    private final BatchService batchService;



    // ==========================================================
    // 1. DASHBOARD OVERVIEW
    // ==========================================================
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/dashboard")
    public ResponseEntity<BatchDashboardResponse> getDashboard() {
        return ResponseEntity.ok(batchService.getDashboard());
    }

    // ==========================================================
    // CREATE BATCH
    // ==========================================================
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<?> createBatch(
            @RequestBody BatchCreateRequest request
    ) {
        return ResponseEntity.ok(
                batchService.createBatch(request)
        );
    }

    // ==========================================================
    // GENERATE BATCH CODE
    // ==========================================================
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/generate-code/{programId}")
    public ResponseEntity<?> generateBatchCode(
            @PathVariable Long programId
    ) {
        return ResponseEntity.ok(
                batchService.generateBatchCode(programId)
        );
    }

    // ==========================================================
    // GET ALL PROGRAMS
    // ==========================================================
    @PreAuthorize("hasAnyRole('ADMIN','TRAINER')")
    @GetMapping("/programs")
    public ResponseEntity<?> getAllPrograms() {
        return ResponseEntity.ok(
                batchService.getAllPrograms()
        );


    }

    // ==========================================================
    // GET ALL TRAINERS (DROPDOWN OPTIMIZED)
    // ==========================================================
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/trainers")
    public ResponseEntity<?> getAllTrainers() {
        return ResponseEntity.ok(
                batchService.getAllTrainers()
        );
    }

    // ==========================================================
    // GET ALL BATCHES
    // ==========================================================
    // Added by Srishti Nigam - 26 Nov 2026 - COUNSELLOR_TEAM_LEAD needs the batch list to enroll a student
    @PreAuthorize("hasAnyRole('ADMIN','TRAINER','COUNSELLOR_TEAM_LEAD')")
    @GetMapping
    public ResponseEntity<List<BatchResponse>> getAllBatches() {
        return ResponseEntity.ok(
                batchService.getAllBatches()
        );
    }




    // ==========================================================
    // ASSIGN TRAINER TO BATCH
    // ==========================================================
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/assign-trainer")
    public ResponseEntity<?> assignTrainer(
            @RequestBody AssignTrainerRequest request
    ) {
        batchService.assignTrainer(request);
        return ResponseEntity.ok(
                "Trainer assigned successfully"
        );
    }

    // ==========================================================
    // GET BATCH DETAILS
    // ==========================================================
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','TRAINER','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    @GetMapping("/{batchId}")
    public ResponseEntity<BatchDetailsResponse> getBatchDetails(
            @PathVariable Long batchId
    ) {
        return ResponseEntity.ok(
                batchService.getBatchDetails(batchId)
        );
    }

    // ==========================================================
    // UPDATE BATCH
    // ==========================================================
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{batchId}")
    public ResponseEntity<BatchResponse> updateBatch(
            @PathVariable Long batchId,
            @RequestBody UpdateBatchRequest request
    ) {
        return ResponseEntity.ok(
                batchService.updateBatch(
                        batchId,
                        request
                )
        );
    }
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{batchId}")
    public ResponseEntity<?> deleteBatch(
            @PathVariable Long batchId
    ) {
        batchService.deleteBatch(batchId);

        return ResponseEntity.ok(
                "Batch Deleted Successfully"
        );
    }
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/trainers/available")
    public ResponseEntity<?> getAvailableTrainers() {

        return ResponseEntity.ok(
                batchService.getAvailableTrainers()
        );
    }
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/trainers/available/{batchId}")
    public ResponseEntity<?> getAvailableTrainersForEdit(
            @PathVariable Long batchId
    ) {

        return ResponseEntity.ok(
                batchService.getAvailableTrainersForEdit(batchId)
        );
    }

    // ==========================================================
// GET AVAILABLE TRAINERS BY DATE
// ==========================================================
// Used by Create Batch.
//
// Frontend sends:
//
// GET /api/batches/trainers/available-by-date
//     ?startDate=2026-10-01
//     &endDate=2026-12-01
//
// Backend returns only trainers who are free during
// the requested batch period.
//
// This prevents the frontend from showing a trainer
// who is already assigned to another overlapping batch.
// ==========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/trainers/available-by-date")
    public ResponseEntity<?> getAvailableTrainersByDate(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate
    ) {

        // ------------------------------------------------------
        // Validate start date
        // ------------------------------------------------------

        if (startDate == null) {
            throw new IllegalArgumentException(
                    "Start date is required"
            );
        }

        // ------------------------------------------------------
        // Validate end date
        // ------------------------------------------------------

        if (endDate == null) {
            throw new IllegalArgumentException(
                    "End date is required"
            );
        }

        // ------------------------------------------------------
        // End date cannot be before start date
        // ------------------------------------------------------

        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date"
            );
        }

        // ------------------------------------------------------
        // Get trainers available during this period
        // ------------------------------------------------------

        return ResponseEntity.ok(
                batchService.getAvailableTrainersByDate(
                        startDate,
                        endDate
                )
        );
    }
}