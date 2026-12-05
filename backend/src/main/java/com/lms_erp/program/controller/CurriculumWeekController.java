package com.lms_erp.program.controller;

import com.lms_erp.program.dto.CurriculumWeekRequest;
import com.lms_erp.program.dto.CurriculumWeekResponse;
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
public class CurriculumWeekController {

    private final CurriculumService curriculumService;

    // =========================================================
    // ADD WEEK
    // POST /api/curriculum/versions/{versionId}/weeks
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/versions/{curriculumVersionId}/weeks")
    public ResponseEntity<CurriculumWeekResponse> addWeek(
            @PathVariable Long curriculumVersionId,
            @Valid @RequestBody CurriculumWeekRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED).body(
                curriculumService.addWeek(
                        curriculumVersionId,
                        request
                )
        );
    }

    // =========================================================
    // UPDATE WEEK
    // PUT /api/curriculum/weeks/{weekId}
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/weeks/{curriculumWeekId}")
    public ResponseEntity<CurriculumWeekResponse> updateWeek(
            @PathVariable Long curriculumWeekId,
            @Valid @RequestBody CurriculumWeekRequest request) {

        return ResponseEntity.ok(
                curriculumService.updateWeek(
                        curriculumWeekId,
                        request
                )
        );
    }

    // =========================================================
    // DELETE WEEK
    // DELETE /api/curriculum/weeks/{weekId}
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/weeks/{curriculumWeekId}")
    public ResponseEntity<Void> deleteWeek(
            @PathVariable Long curriculumWeekId) {

        curriculumService.deleteWeek(curriculumWeekId);

        return ResponseEntity.noContent().build();
    }
}