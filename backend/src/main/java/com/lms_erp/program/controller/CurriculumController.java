package com.lms_erp.program.controller;

import com.lms_erp.program.dto.CurriculumVersionRequest;
import com.lms_erp.program.dto.CurriculumVersionResponse;
import com.lms_erp.program.entity.ProgramCurriculumVersion;
import com.lms_erp.program.service.CurriculumService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/programs")
@RequiredArgsConstructor
public class CurriculumController {

    private final CurriculumService curriculumService;

    // =========================================================
    // GET ALL CURRICULUM VERSIONS OF A PROGRAM
    // GET /api/programs/{programId}/curriculum-versions
    // =========================================================
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAINER', 'STUDENT')")
    @GetMapping({
            "/{programId}/curriculum-versions",
            "/{programId}/curriculums"
    })
    public ResponseEntity<List<CurriculumVersionResponse>> getCurriculumVersions(
            @PathVariable Long programId) {

        return ResponseEntity.ok(
                curriculumService.getCurriculumVersions(programId)
        );
    }

    // =========================================================
    // GET CURRICULUM VERSION BY PROGRAM + VERSION NUMBER
    // GET /api/programs/{programId}/curriculum-versions/{versionNumber}
    // =========================================================
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAINER', 'STUDENT')")
    @GetMapping({
            "/{programId}/curriculum-versions/{versionNumber}",
            "/{programId}/curriculums/{versionNumber}"
    })
    public ResponseEntity<CurriculumVersionResponse> getCurriculumVersion(
            @PathVariable Long programId,
            @PathVariable Integer versionNumber) {

        return ResponseEntity.ok(
                curriculumService.getCurriculumVersion(
                        programId,
                        versionNumber
                )
        );
    }

    // =========================================================
    // GET COMPLETE CURRICULUM BY VERSION ID
    // Includes:
    // - Version
    // - Weeks
    // - Topics (including nested subtopics)
    // - Milestones
    //
    // GET /api/programs/curriculum-versions/{id}
    // =========================================================
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAINER', 'STUDENT')")
    @GetMapping("/curriculum-versions/{curriculumVersionId}")
    public ResponseEntity<CurriculumVersionResponse> getCompleteCurriculum(
            @PathVariable Long curriculumVersionId) {

        return ResponseEntity.ok(
                curriculumService.getCompleteCurriculum(
                        curriculumVersionId
                )
        );
    }

    // =========================================================
    // CREATE CURRICULUM VERSION
    // POST /api/programs/curriculum-versions
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/curriculum-versions")
    public ResponseEntity<CurriculumVersionResponse> createCurriculumVersion(
            @Valid @RequestBody CurriculumVersionRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED).body(
                curriculumService.createCurriculumVersion(request)
        );
    }

    // =========================================================
    // COPY PREVIOUS PUBLISHED CONTENT INTO AN EXISTING EMPTY DRAFT
    // POST /api/programs/curriculum-versions/{id}/copy-from-previous
    // =========================================================
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/curriculum-versions/{curriculumVersionId}/copy-from-previous")
    public ResponseEntity<CurriculumVersionResponse> copyFromPreviousPublishedVersion(
            @PathVariable Long curriculumVersionId) {
        return ResponseEntity.ok(
                curriculumService.copyFromPreviousPublishedVersion(curriculumVersionId)
        );
    }

    // =========================================================
    // UPDATE CURRICULUM VERSION
    // PUT /api/programs/curriculum-versions/{id}
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/curriculum-versions/{curriculumVersionId}")
    public ResponseEntity<CurriculumVersionResponse> updateCurriculumVersion(
            @PathVariable Long curriculumVersionId,
            @Valid @RequestBody CurriculumVersionRequest request) {

        return ResponseEntity.ok(
                curriculumService.updateCurriculumVersion(
                        curriculumVersionId,
                        request
                )
        );
    }

    // =========================================================
    // PUBLISH CURRICULUM VERSION
    // PATCH /api/programs/curriculum-versions/{id}/publish
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/curriculum-versions/{curriculumVersionId}/publish")
    public ResponseEntity<CurriculumVersionResponse> publishCurriculumVersion(
            @PathVariable Long curriculumVersionId) {

        return ResponseEntity.ok(
                curriculumService.publishCurriculumVersion(
                        curriculumVersionId
                )
        );
    }

    // =========================================================
    // ARCHIVE CURRICULUM VERSION
    // PATCH /api/programs/curriculum-versions/{id}/archive
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/curriculum-versions/{curriculumVersionId}/archive")
    public ResponseEntity<CurriculumVersionResponse> archiveCurriculumVersion(
            @PathVariable Long curriculumVersionId) {

        return ResponseEntity.ok(
                curriculumService.archiveCurriculumVersion(
                        curriculumVersionId
                )
        );
    }
}