package com.lms_erp.batch.controller;

import com.lms_erp.batch.dto.AssessmentScheduleRequest;
import com.lms_erp.batch.dto.AssessmentScheduleResponse;
import com.lms_erp.batch.dto.AssessmentStudentResponse;
import com.lms_erp.batch.service.BatchAssessmentService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/batches")
@RequiredArgsConstructor
public class BatchAssessmentController {

    private final BatchAssessmentService batchAssessmentService;


    // =====================================================
    // GET STUDENTS FOR ASSESSMENT
    // =====================================================

    @GetMapping("/{batchId}/assessment/students")
    public ResponseEntity<List<AssessmentStudentResponse>>
    getAssessmentStudents(

            @PathVariable Long batchId,

            @RequestParam Integer week
    ) {

        List<AssessmentStudentResponse> students =
                batchAssessmentService.getAssessmentStudents(
                        batchId,
                        week
                );

        return ResponseEntity.ok(students);
    }


    // =====================================================
    // SCHEDULE STUDENT ASSESSMENT
    // =====================================================

    @PostMapping("/assessment/schedule")
    public ResponseEntity<AssessmentScheduleResponse>
    scheduleAssessment(

            @RequestBody AssessmentScheduleRequest request
    ) {

        AssessmentScheduleResponse response =
                batchAssessmentService.scheduleAssessment(
                        request
                );

        return ResponseEntity.ok(response);
    }
}