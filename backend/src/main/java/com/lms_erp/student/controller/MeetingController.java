package com.lms_erp.student.controller;

import com.lms_erp.batch.dto.AssessmentStudentResponse;
import com.lms_erp.student.dto.CancelMeetingRequest;
import com.lms_erp.student.dto.MeetingParticipantResponse;
import com.lms_erp.student.dto.MeetingRequest;
import com.lms_erp.student.dto.MeetingResponse;
import com.lms_erp.student.enums.MeetingParticipantType;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.service.MeetingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/meetings")
@RequiredArgsConstructor
public class MeetingController {

    private final MeetingService meetingService;

    @GetMapping("/participants")
    public ResponseEntity<List<MeetingParticipantResponse>>
    getParticipants(
            @RequestParam MeetingParticipantType type
    ) {

        return ResponseEntity.ok(
                meetingService.getParticipants(type)
        );
    }

    @PostMapping
    public ResponseEntity<MeetingResponse>
    createMeeting(
            @Valid @RequestBody MeetingRequest request
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        meetingService.createMeeting(request)
                );
    }

    @GetMapping
    public ResponseEntity<List<MeetingResponse>>
    getMyMeetings(
            @RequestParam(required = false)
            MeetingStatus status
    ) {

        return ResponseEntity.ok(
                meetingService.getMyMeetings(status)
        );
    }

    @GetMapping("/{meetingId}")
    public ResponseEntity<MeetingResponse>
    getMeeting(
            @PathVariable Long meetingId
    ) {

        return ResponseEntity.ok(
                meetingService.getMeeting(meetingId)
        );
    }

    @PatchMapping("/{meetingId}/status")
    public ResponseEntity<MeetingResponse>
    updateStatus(
            @PathVariable Long meetingId,
            @RequestParam MeetingStatus status
    ) {

        return ResponseEntity.ok(
                meetingService.updateStatus(
                        meetingId,
                        status
                )
        );
    }

    @PostMapping("/{meetingId}/start")
    public ResponseEntity<MeetingResponse> startMeeting(
            @PathVariable Long meetingId
    ) {
        return ResponseEntity.ok(
                meetingService.startMeeting(meetingId)
        );
    }


    @GetMapping("/assessment-students")
    public ResponseEntity<List<AssessmentStudentResponse>>
    getBatchAssessmentStudents(
            @RequestParam Long batchId,
            @RequestParam Integer assessmentWeek
    ) {

        return ResponseEntity.ok(
                meetingService.getBatchAssessmentStudents(
                        batchId,
                        assessmentWeek
                )
        );
    }

    // Used by the scheduling page; 403 = not allowed (leave exception).
    @GetMapping("/assessment/{batchId}/{assessmentWeek}/access")
    public ResponseEntity<Void> checkAssessmentSchedulingAccess(
            @PathVariable Long batchId,
            @PathVariable Integer assessmentWeek
    ) {
        meetingService.validateAssessmentSchedulingAccess(
                batchId,
                assessmentWeek
        );

        return ResponseEntity.ok().build();
    }

    @PostMapping("/assessment/{batchId}/{assessmentWeek}")
    public ResponseEntity<MeetingResponse>
    scheduleBatchAssessment(
            @PathVariable Long batchId,
            @PathVariable Integer assessmentWeek,
            @Valid @RequestBody MeetingRequest request
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        meetingService.scheduleBatchAssessment(
                                request,
                                batchId,
                                assessmentWeek
                        )
                );
    }

    // =========================================================
// NEW ADDED BY SRISHTI
// Trainer/Examiner accepts or rejects assessment request
// =========================================================
    @PatchMapping("/{meetingId}/assessment-response")
    @PreAuthorize("hasRole('EXTERNAL_TRAINER')")
    public ResponseEntity<MeetingResponse> respondToAssessment(
            @PathVariable Long meetingId,
            @RequestParam MeetingStatus status
    ) {

        return ResponseEntity.ok(
                meetingService.respondToAssessment(
                        meetingId,
                        status
                )
        );
    }

    /**
     * Returns all batch assessment requests assigned to the
     * currently authenticated trainer/examiner.
     *
     * The endpoint keeps the existing "/assessment/pending" URL so
     * the current frontend does not need to change. It intentionally
     * returns SCHEDULED, ACCEPTED and REJECTED records.
     */
    @GetMapping("/assessment/pending")
    @PreAuthorize("hasRole('EXTERNAL_TRAINER')")
    public ResponseEntity<List<MeetingResponse>>
    getPendingAssessmentRequests() {

        return ResponseEntity.ok(
                meetingService.getTrainerAssessmentRequests()
        );
    }

    /**
     * Explicit endpoint for all assessment requests assigned to the
     * currently authenticated trainer/examiner.
     */
    @GetMapping("/assessment/assigned")
    @PreAuthorize("hasRole('EXTERNAL_TRAINER')")
    public ResponseEntity<List<MeetingResponse>>
    getAssignedAssessmentRequests() {

        return ResponseEntity.ok(
                meetingService.getAssignedAssessmentRequests()
        );
    }
    @PostMapping(
            "/batch/{batchId}/assessment/{assessmentWeek}/external-trainer"
    )
    public ResponseEntity<MeetingResponse>
    scheduleExternalTrainerAssessment(
            @PathVariable Long batchId,
            @PathVariable Integer assessmentWeek,
            @Valid @RequestBody MeetingRequest request
    ) {

        return ResponseEntity.ok(
                meetingService.scheduleExternalTrainerAssessment(
                        request,
                        batchId,
                        assessmentWeek
                )
        );
    }

    @PostMapping("/{meetingId}/start-assessment")
    public ResponseEntity<MeetingResponse>
    startExternalTrainerAssessment(
            @PathVariable Long meetingId
    ) {

        return ResponseEntity.ok(
                meetingService.startExternalTrainerAssessment(
                        meetingId
                )
        );
    }

    // =========================================================
    // CONVERT TO EMPLOYEE
    // Counsellor sends the conversion request + meeting details
    // to an Admin (reuses the existing meeting scheduling rules).
    // =========================================================
    @PostMapping("/employee-conversion")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<MeetingResponse>
    scheduleEmployeeConversion(
            @Valid @RequestBody MeetingRequest request
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        meetingService.scheduleEmployeeConversion(
                                request
                        )
                );
    }

    @PostMapping("/{meetingId}/cancel")
    public ResponseEntity<MeetingResponse> cancelMeeting(
            @PathVariable Long meetingId,
            @Valid @RequestBody CancelMeetingRequest request
    ) {
        return ResponseEntity.ok(
                meetingService.cancelMeeting(meetingId, request)
        );
    }
}