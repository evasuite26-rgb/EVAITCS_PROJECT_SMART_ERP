package com.lms_erp.student.controller;

import com.lms_erp.student.dto.StudentCredentialResponse;
import com.lms_erp.student.service.StudentCredentialService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/counselor")
@RequiredArgsConstructor

public class StudentCredentialController {

    private final StudentCredentialService service;

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD','ADMIN')")
    @GetMapping("/student-credentials")
    public List<StudentCredentialResponse> getAll() {

        return service.getAllCredentials();
    }


    // Added by Shweta - 29 September 2026
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD','ADMIN')")
    @PostMapping(
            "/student-credentials/{personId}/reactivate"
    )
    public ResponseEntity<StudentCredentialResponse>
    reactivateInvitation(
            @PathVariable Long personId
    ) {

        return ResponseEntity.ok(
                service.reactivateInvitation(
                        personId
                )
        );
    }
}