package com.lms_erp.student.controller;

import com.lms_erp.student.dto.StudentAssessmentRequest;
import com.lms_erp.student.dto.StudentAssessmentResponse;
import com.lms_erp.student.dto.StudentAssessmentStudentResponse;
import com.lms_erp.student.service.StudentAssessmentService;
import com.lms_erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/student-assessments")
@RequiredArgsConstructor
public class StudentAssessmentController {

    private final StudentAssessmentService studentAssessmentService;
    private final CurrentUserService currentUserService;


    // ============================================================
    // GET BATCH STUDENTS
    // ============================================================

    @GetMapping("/batch/{batchId}/students")
    public ResponseEntity<List<StudentAssessmentStudentResponse>>
    getBatchStudentsForAssessment(
            @PathVariable Long batchId,
            @RequestParam Integer assessmentWeek
    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .getBatchStudentsForAssessment(
                                batchId,
                                assessmentWeek
                        )
        );
    }


    // ============================================================
    // START EXTERNAL TRAINER ASSESSMENT
    // ============================================================
    //
    // Called when External Trainer clicks:
    //
    //        [ START ASSESSMENT ]
    //
    // The MeetingService has already handled:
    //
    // 1. Meeting exists
    // 2. Meeting is BATCH_ASSESSMENT
    // 3. Correct External Trainer
    // 4. Meeting is accepted
    // 5. 15-minute start window
    // 6. Meeting changed to IN_PROGRESS
    //
    // This endpoint initializes/returns the
    // EXTERNAL_TRAINER StudentAssessment.
    //
    // ============================================================

    @PostMapping("/external-trainer/start/{meetingId}")
    public ResponseEntity<StudentAssessmentResponse>
    startExternalTrainerAssessment(

            @PathVariable Long meetingId,

            @RequestParam Long evaluatorPersonId

    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .startExternalTrainerAssessment(
                                meetingId,
                                evaluatorPersonId
                        )
        );
    }


    // ============================================================
    // GET OR CREATE STUDENT ASSESSMENT
    // ============================================================

    @GetMapping("/student/{studentPersonId}")
    public ResponseEntity<StudentAssessmentResponse>
    getOrCreateAssessment(

            @PathVariable Long studentPersonId,

            @RequestParam Long batchId,

            @RequestParam Integer assessmentWeek,

            @RequestParam String evaluatorType,

            @RequestParam Long evaluatorPersonId
    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .getOrCreateAssessment(
                                batchId,
                                studentPersonId,
                                assessmentWeek,
                                evaluatorType,
                                evaluatorPersonId
                        )
        );
    }


    // ============================================================
    // SAVE ASSESSMENT
    // ============================================================

    @PostMapping
    public ResponseEntity<StudentAssessmentResponse>
    saveAssessment(
            @RequestBody StudentAssessmentRequest request
    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .saveAssessment(request)
        );
    }


    // ============================================================
    // GET EXISTING ASSESSMENT
    // ============================================================

    @GetMapping("/student/{studentPersonId}/saved")
    public ResponseEntity<StudentAssessmentResponse>
    getAssessment(

            @PathVariable Long studentPersonId,

            @RequestParam Long batchId,

            @RequestParam Integer assessmentWeek,

            @RequestParam String evaluatorType
    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .getAssessment(
                                batchId,
                                studentPersonId,
                                assessmentWeek,
                                evaluatorType
                        )
        );
    }


    // ============================================================
    // GET ROLE-BASED VISIBLE ASSESSMENT RESULTS
    // ============================================================

    @GetMapping("/student/{studentPersonId}/results")
    @PreAuthorize("hasAnyRole('ADMIN','TRAINER','EXTERNAL_TRAINER')")
    public ResponseEntity<List<StudentAssessmentResponse>>
    getVisibleAssessmentResults(

            @PathVariable Long studentPersonId,

            @RequestParam Long batchId,

            @RequestParam Integer assessmentWeek
    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .getVisibleAssessmentResults(
                                batchId,
                                studentPersonId,
                                assessmentWeek
                        )
        );
    }


    // ============================================================
    // STUDENT: VIEW OWN COMPLETED ASSESSMENT RESULTS
    // ============================================================

    @GetMapping("/my-results")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<List<StudentAssessmentResponse>>
    getMyAssessmentResults() {
        Long studentPersonId = currentUserService.getCurrentPersonId();

        // Added by Srishti Nigam - 24 Nov 2026 - Student can see only the
        // External Trainer's assessment results.
        return ResponseEntity.ok(
                studentAssessmentService.getStudentAssessmentResults(studentPersonId)
                        .stream()
                        .filter(result ->
                                "EXTERNAL_TRAINER".equalsIgnoreCase(
                                        result.evaluatorType()
                                )
                        )
                        .toList()
        );
    }


    // ============================================================
    // CHECK STUDENT ASSESSMENT
    // ============================================================

    @GetMapping("/student/{studentPersonId}/completed")
    public ResponseEntity<Boolean>
    isAssessmentCompleted(

            @PathVariable Long studentPersonId,

            @RequestParam Long batchId,

            @RequestParam Integer assessmentWeek,

            @RequestParam String evaluatorType
    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .isAssessmentCompleted(
                                batchId,
                                studentPersonId,
                                assessmentWeek,
                                evaluatorType
                        )
        );
    }


    // ============================================================
    // CHECK COMPLETE BATCH
    // ============================================================

    @GetMapping("/batch/{batchId}/completed")
    public ResponseEntity<Boolean>
    isBatchAssessmentCompleted(

            @PathVariable Long batchId,

            @RequestParam Integer assessmentWeek,

            @RequestParam String evaluatorType
    ) {

        return ResponseEntity.ok(
                studentAssessmentService
                        .isBatchAssessmentCompleted(
                                batchId,
                                assessmentWeek,
                                evaluatorType
                        )
        );
    }
}