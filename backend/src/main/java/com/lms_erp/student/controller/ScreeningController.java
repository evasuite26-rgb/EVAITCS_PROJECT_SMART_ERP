package com.lms_erp.student.controller;

import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.*;
import com.lms_erp.student.service.ScreeningService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/screening")
@RequiredArgsConstructor
public class ScreeningController {

    private final ScreeningService screeningService;
    private final CurrentUserService currentUserService;

    @PostMapping("/technical/start/{meetingId}")
    public ResponseEntity<TechnicalAssessmentResponse> startTechnicalScreening(
            @PathVariable Long meetingId
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.startTechnicalScreening(
                        personId,
                        meetingId
                )
        );
    }

    @GetMapping("/technical/current/{meetingId}")
    public ResponseEntity<TechnicalQuestionResponse> getCurrentQuestion(
            @PathVariable Long meetingId
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.getCurrentQuestion(
                        personId,
                        meetingId
                )
        );
    }

    @PostMapping("/technical/rating/{meetingId}")
    public ResponseEntity<TechnicalAssessmentResponse> saveTechnicalRating(
            @PathVariable Long meetingId,
            @RequestBody TechnicalRatingRequest request
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.saveTechnicalRating(
                        personId,
                        meetingId,
                        request
                )
        );
    }

    @PostMapping("/technical/submit/{meetingId}")
    public ResponseEntity<TechnicalAssessmentResponse> submitTechnicalScreening(
            @PathVariable Long meetingId
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.submitTechnicalScreening(
                        personId,
                        meetingId
                )
        );
    }

    @GetMapping("/technical/result/{meetingId}")
    public ResponseEntity<TechnicalAssessmentResponse> getTechnicalAssessment(
            @PathVariable Long meetingId
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.getTechnicalAssessment(
                        personId,
                        meetingId
                )
        );
    }

    @GetMapping("/communication/{meetingId}")
    public ResponseEntity<CommunicationAssessmentResponse>
    getCommunicationAssessment(
            @PathVariable Long meetingId
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.getCommunicationAssessment(
                        personId,
                        meetingId
                )
        );
    }

    @PostMapping("/communication/{meetingId}")
    public ResponseEntity<CommunicationAssessmentResponse>
    submitCommunicationAssessment(
            @PathVariable Long meetingId,
            @RequestBody CommunicationAssessmentRequest request
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.submitCommunicationAssessment(
                        personId,
                        meetingId,
                        request
                )
        );
    }

    @GetMapping("/communication/student/{studentPersonId}")
    public ResponseEntity<CommunicationAssessmentResponse>
    getCounsellorCommunicationAssessment(
            @PathVariable Long studentPersonId
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.getCounsellorCommunicationAssessment(
                        personId,
                        studentPersonId
                )
        );
    }
    @PostMapping("/communication/student/{studentPersonId}")
    public ResponseEntity<CommunicationAssessmentResponse>
    submitCounsellorCommunicationAssessment(
            @PathVariable Long studentPersonId,
            @RequestBody CommunicationAssessmentRequest request
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.submitCounsellorCommunicationAssessment(
                        personId,
                        studentPersonId,
                        request
                )
        );
    }

    // Added by Srishti Nigam | 03-Dec-2026 - Counsellor / Team Lead remark endpoints (internal, one per meeting).
    @GetMapping("/technical/remark/{meetingId}")
    public ResponseEntity<ScreeningRemarkResponse> getRemark(
            @PathVariable Long meetingId
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.getRemark(
                        personId,
                        meetingId
                )
        );
    }

    @PostMapping("/technical/remark/{meetingId}")
    public ResponseEntity<ScreeningRemarkResponse> submitRemark(
            @PathVariable Long meetingId,
            @RequestBody ScreeningRemarkRequest request
    ) {
        Long personId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                screeningService.submitRemark(
                        personId,
                        meetingId,
                        request
                )
        );
    }
    // Added by Srishti Nigam | 03-Dec-2026 - Admin / Team Lead approve or reject Counsellor remark.
    @PostMapping("/technical/remark/{meetingId}/review")
    public ResponseEntity<ScreeningRemarkResponse> reviewRemark(
            @PathVariable Long meetingId,
            @RequestBody ScreeningRemarkReviewRequest request
    ) {
        Long personId = currentUserService.getCurrentPersonId();
        return ResponseEntity.ok(screeningService.reviewRemark(personId, meetingId, request));
    }

}