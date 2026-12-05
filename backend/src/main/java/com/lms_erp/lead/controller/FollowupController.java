package com.lms_erp.lead.controller;

import com.lms_erp.lead.dto.FollowupRequest;
import com.lms_erp.lead.dto.FollowupResponse;
import com.lms_erp.lead.entity.LeadFollowup;
import com.lms_erp.lead.service.FollowupService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/followups")
@RequiredArgsConstructor
public class FollowupController {

    private final FollowupService followupService;
    @PostMapping
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<String> addFollowup(
            @Valid
            @RequestBody FollowupRequest request
    ) {

        followupService.addFollowup(request);

        return ResponseEntity.ok("Follow-up added successfully");
    }

    @GetMapping("/lead/{leadId}")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<List<FollowupResponse>> getLeadFollowups(
            @PathVariable Long leadId
    ) {

        return ResponseEntity.ok(
                followupService.getLeadFollowups(leadId)
        );
    }

    // =====================================================
    // GET LOGGED-IN COUNSELLOR FOLLOW-UPS
    // =====================================================

    @GetMapping("/my-followups")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<List<LeadFollowup>> getMyFollowups() {

        return ResponseEntity.ok(
                followupService.getMyFollowups()
        );
    }

    // =====================================================
    // GET PENDING FOLLOW-UPS
    // =====================================================

    @GetMapping("/pending")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD')")
    public ResponseEntity<List<LeadFollowup>> getPendingFollowups() {

        return ResponseEntity.ok(
                followupService.getPendingFollowups()
        );
    }
}