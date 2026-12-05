package com.lms_erp.program.controller;

import com.lms_erp.program.dto.CurriculumMilestoneRequest;
import com.lms_erp.program.dto.CurriculumMilestoneResponse;
import com.lms_erp.program.service.CurriculumService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/curriculum")
@RequiredArgsConstructor
public class CurriculumMilestoneController {

    private final CurriculumService curriculumService;

    // =========================================================
    // ADD MILESTONE
    // POST /api/curriculum/versions/{versionId}/milestones
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/versions/{curriculumVersionId}/milestones")
    public ResponseEntity<CurriculumMilestoneResponse> addMilestone(
            @PathVariable Long curriculumVersionId,
            @Valid @RequestBody CurriculumMilestoneRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED).body(
                curriculumService.addMilestone(
                        curriculumVersionId,
                        request
                )
        );
    }

    // =========================================================
    // UPDATE MILESTONE
    // PUT /api/curriculum/milestones/{milestoneId}
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/milestones/{milestoneId}")
    public ResponseEntity<CurriculumMilestoneResponse> updateMilestone(
            @PathVariable Long milestoneId,
            @Valid @RequestBody CurriculumMilestoneRequest request) {

        return ResponseEntity.ok(
                curriculumService.updateMilestone(
                        milestoneId,
                        request
                )
        );
    }

    // =========================================================
    // DELETE MILESTONE
    // DELETE /api/curriculum/milestones/{milestoneId}
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/milestones/{milestoneId}")
    public ResponseEntity<Void> deleteMilestone(
            @PathVariable Long milestoneId) {

        curriculumService.deleteMilestone(milestoneId);

        return ResponseEntity.noContent().build();
    }
}