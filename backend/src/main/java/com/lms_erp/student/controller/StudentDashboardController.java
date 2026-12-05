package com.lms_erp.student.controller;

import com.lms_erp.batch.dto.BatchCurriculumResponse;
import com.lms_erp.batch.service.BatchCurriculumService;
import com.lms_erp.sales.dto.SalesSchedulerInterviewResponse;
import com.lms_erp.sales.service.SalesSchedulerService;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.MyBatchResponse;
import com.lms_erp.student.dto.StudentDashboardResponse;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.service.StudentDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/student")
@RequiredArgsConstructor
public class StudentDashboardController {

    private final StudentDashboardService service;
    private final CurrentUserService currentUserService;
    private final StudentBatchRepository studentBatchRepository;
    private final BatchCurriculumService batchCurriculumService;
    private final SalesSchedulerService salesSchedulerService;
    @PreAuthorize("hasAnyRole('STUDENT','LEAD')")
    @GetMapping("/dashboard")
    public StudentDashboardResponse dashboard() {
        String email = currentUserService.getCurrentUserPrimaryEmail();
        return service.resolve(email);
    }

    @PreAuthorize("hasRole('STUDENT')")
    @GetMapping("/my-batch")
    public ResponseEntity<?> getMyBatch() {
        String email = currentUserService.getCurrentUserPrimaryEmail();

        return ResponseEntity.ok(
                service.getMyBatch(email)
        );
    }

    @PreAuthorize("hasRole('STUDENT')")
    @GetMapping("/curriculum")
    public ResponseEntity<BatchCurriculumResponse> getMyCurriculum() {

        Long personId = currentUserService.getCurrentPersonId();

        StudentBatch studentBatch =
                studentBatchRepository
                        .findTopByStudentApplicationPersonPersonIdOrderByAssignedDateDesc(
                                personId
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "No batch assigned to this student."
                                )
                        );

        Long batchId = studentBatch.getBatch().getBatchId();

        return ResponseEntity.ok(
                batchCurriculumService.getBatchCurriculum(batchId)
        );
    }

    // Added by Shweta - Student interview history
    @PreAuthorize("hasRole('STUDENT')")
    @GetMapping("/interviews")
    public List<SalesSchedulerInterviewResponse> getMyInterviews() {
        return salesSchedulerService.myInterviewHistory();
    }
}