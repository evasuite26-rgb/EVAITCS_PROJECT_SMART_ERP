package com.lms_erp.program.controller;

import com.lms_erp.program.dto.CurriculumTopicRequest;
import com.lms_erp.program.dto.CurriculumTopicResponse;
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
public class CurriculumTopicController {

    private final CurriculumService curriculumService;

    // =========================================================
    // ADD TOPIC
    // POST /api/curriculum/weeks/{weekId}/topics
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/weeks/{curriculumWeekId}/topics")
    public ResponseEntity<CurriculumTopicResponse> addTopic(
            @PathVariable Long curriculumWeekId,
            @Valid @RequestBody CurriculumTopicRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED).body(
                curriculumService.addTopic(
                        curriculumWeekId,
                        request
                )
        );
    }

    // =========================================================
    // UPDATE TOPIC
    // PUT /api/curriculum/topics/{topicId}
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/topics/{curriculumTopicId}")
    public ResponseEntity<CurriculumTopicResponse> updateTopic(
            @PathVariable Long curriculumTopicId,
            @Valid @RequestBody CurriculumTopicRequest request) {

        return ResponseEntity.ok(
                curriculumService.updateTopic(
                        curriculumTopicId,
                        request
                )
        );
    }

    // =========================================================
    // DELETE TOPIC
    // DELETE /api/curriculum/topics/{topicId}
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/topics/{curriculumTopicId}")
    public ResponseEntity<Void> deleteTopic(
            @PathVariable Long curriculumTopicId) {

        curriculumService.deleteTopic(curriculumTopicId);

        return ResponseEntity.noContent().build();
    }
}