package com.lms_erp.batch.controller;

import com.lms_erp.batch.dto.BatchCurriculumAssignmentRequest;
import com.lms_erp.batch.dto.BatchCurriculumAssignmentResponse;
import com.lms_erp.batch.dto.BatchCurriculumResponse;
import com.lms_erp.batch.dto.BatchCurriculumTopicResponse;
import com.lms_erp.batch.dto.UpdateTopicProgressRequest;
import com.lms_erp.batch.service.BatchCurriculumService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/batches")
@RequiredArgsConstructor
public class BatchCurriculumController {

    private final BatchCurriculumService batchCurriculumService;

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{batchId}/curriculum/assign")
    public ResponseEntity<BatchCurriculumAssignmentResponse> assignCurriculum(
            @PathVariable Long batchId,
            @Valid @RequestBody BatchCurriculumAssignmentRequest request) {

        request.setBatchId(batchId);

        return ResponseEntity.ok(
                batchCurriculumService.assignCurriculum(request)
        );
    }
    @PreAuthorize("hasAnyRole('ADMIN','TRAINER','STUDENT','EXTERNAL_TRAINER')")
    @GetMapping("/{batchId}/curriculum")

    public ResponseEntity<BatchCurriculumResponse> getBatchCurriculum(
            @PathVariable Long batchId) {

        return ResponseEntity.ok(
                batchCurriculumService.getBatchCurriculum(batchId)
        );
    }

    @PreAuthorize("hasAnyRole('TRAINER', 'ADMIN')")
    @PatchMapping("/{batchId}/curriculum/topics/{topicId}")
    public ResponseEntity<BatchCurriculumTopicResponse> updateTopicProgress(
            @PathVariable Long batchId,
            @PathVariable Long topicId,
            @Valid @RequestBody UpdateTopicProgressRequest request) {

        return ResponseEntity.ok(
                batchCurriculumService.updateTopicProgress(
                        batchId,
                        topicId,
                        request
                )
        );
    }
    /**
     * Explicitly migrates an existing batch to another published curriculum
     * version. Existing assignment history is retained.
     */
    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{batchId}/curriculum/migrate")
    public ResponseEntity<BatchCurriculumAssignmentResponse> migrateCurriculum(
            @PathVariable Long batchId,
            @Valid @RequestBody BatchCurriculumAssignmentRequest request) {

        request.setBatchId(batchId);

        return ResponseEntity.ok(
                batchCurriculumService.migrateCurriculum(batchId, request)
        );
    }
}
