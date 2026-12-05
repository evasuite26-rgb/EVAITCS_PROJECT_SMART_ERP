package com.lms_erp.trainer.controller;

import com.lms_erp.trainer.dto.DayZeroAssessmentRequest;
import com.lms_erp.trainer.dto.DayZeroAssessmentResponse;
import com.lms_erp.trainer.service.TrainerDayZeroService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/trainer/day-zero")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TRAINER')")
public class TrainerDayZeroController {

    private final TrainerDayZeroService trainerDayZeroService;


    // =====================================================
    // CREATE DAY ZERO ASSESSMENT
    // =====================================================

    @PostMapping
    public ResponseEntity<DayZeroAssessmentResponse> saveAssessment(
            @Valid @RequestBody DayZeroAssessmentRequest request
    ) {

        return ResponseEntity.ok(
                trainerDayZeroService.saveAssessment(request)
        );
    }


    // =====================================================
    // GET DAY ZERO ASSESSMENT
    // =====================================================

    @GetMapping("/student/{studentBatchId}")
    public ResponseEntity<DayZeroAssessmentResponse> getAssessment(
            @PathVariable Long studentBatchId
    ) {

        DayZeroAssessmentResponse assessment =
                trainerDayZeroService.getAssessment(
                        studentBatchId
                );

        if (assessment == null) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(assessment);
    }
}