package com.lms_erp.student.controller;

import com.lms_erp.student.dto.ProfileChangeRequestDto;
import com.lms_erp.student.dto.ProfileChangeReviewDto;
import com.lms_erp.student.entity.ProfileChangeRequest;
import com.lms_erp.student.service.ProfileChangeRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student/profile-change-requests")
@RequiredArgsConstructor
public class ProfileChangeRequestController {

    private final ProfileChangeRequestService service;

    @GetMapping("/candidate/{candidatePersonId}")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize(
            "hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD') or " +
                    "((hasRole('LEAD') or hasRole('STUDENT')) " +
                    "and @profileChangeRequestService.isOwner(#candidatePersonId))"
    )
    public ResponseEntity<List<ProfileChangeRequestDto>> getCandidateRequests(
            @PathVariable Long candidatePersonId
    ) {
        return ResponseEntity.ok(
                service.getCandidateRequests(candidatePersonId)
        );
    }

    @GetMapping("/pending")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<List<ProfileChangeRequestDto>> getPendingRequests() {
        return ResponseEntity.ok(
                service.getPendingRequests()
        );
    }

    @PutMapping("/{requestId}/review")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<ProfileChangeRequestDto> reviewRequest(
            @PathVariable Long requestId,
            @RequestBody ProfileChangeReviewDto dto
    ) {
        ProfileChangeRequest result =
                service.reviewRequest(requestId, dto);

        return ResponseEntity.ok(
                service.toDto(result)
        );
    }

    // Added by Shweta - 2026-11-04
    @GetMapping("/{requestId}/document")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<Resource> getPendingRequestDocument(
            @PathVariable Long requestId
    ) {
        ProfileChangeRequestService.PendingDocumentResponse response =
                service.getPendingRequestDocument(requestId);

        MediaType mediaType;

        try {
            mediaType = MediaType.parseMediaType(
                    response.contentType()
            );
        } catch (Exception ex) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        ResponseEntity.BodyBuilder builder = ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        org.springframework.http.ContentDisposition
                                .inline()
                                .filename(
                                        response.fileName(),
                                        java.nio.charset.StandardCharsets.UTF_8
                                )
                                .build()
                                .toString()
                )
                .header("X-Content-Type-Options", "nosniff");

        if (response.fileSize() != null && response.fileSize() >= 0) {
            builder.contentLength(response.fileSize());
        }

        return builder.body(response.resource());
    }
}