package com.lms_erp.student.controller;

import com.lms_erp.exception.HttpException;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.*;
import com.lms_erp.student.service.StudentApplicationService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/student")
@RequiredArgsConstructor
public class StudentApplicationController {

    private final StudentApplicationService studentApplicationService;
    private final CurrentUserService currentUserService;

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD','ADMIN')")
    @PostMapping(
            value = "/application",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<StudentRegistrationResponse> submitApplication(
            @ModelAttribute StudentApplicationRequest request) {

        StudentRegistrationResponse response =
                studentApplicationService.saveApplication(request);

        return ResponseEntity.ok(response);
    }

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('COUNSELLOR','COUNSELLOR_TEAM_LEAD','ADMIN','STUDENT')")
    @PostMapping(
            value = "/profile/save",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> saveProfile(
            @ModelAttribute StudentApplicationRequest request) {

        studentApplicationService.saveStudentProfile(request);

        return ResponseEntity.ok("Profile Saved");
    }

    @PreAuthorize("hasAnyRole('STUDENT','LEAD')")
    @PutMapping(
            value = "/application/update",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<StudentApplicationResponse> updateApplication(
            @ModelAttribute StudentApplicationRequest request) {

        return ResponseEntity.ok(
                studentApplicationService.updateApplication(request)
        );
    }

    @PreAuthorize("hasAnyRole('STUDENT','LEAD')")
    @GetMapping("/application")
    public ResponseEntity<StudentApplicationResponse> getApplication() {

        String email =
                currentUserService.getCurrentUserPrimaryEmail();

        return ResponseEntity.ok(
                studentApplicationService.getStudentProfile(email)
        );
    }

    @PreAuthorize("hasRole('LEAD')")
    @PutMapping("/final-submit")
    public ResponseEntity<?> finalSubmitApplication(
            @RequestBody CandidatePrivacyConsentRequest consentRequest,
            HttpServletRequest request
    ) {

        String email =
                currentUserService.getCurrentUserPrimaryEmail();

        String clientIp = request.getRemoteAddr();

        String userAgent = request.getHeader("User-Agent");

        studentApplicationService.finalSubmit(
                email,
                clientIp,
                userAgent,
                consentRequest
        );

        return ResponseEntity.ok(
                "Application submitted successfully!"
        );
    }


    @PreAuthorize("hasAnyRole('STUDENT','LEAD')")
    @GetMapping("/application-stage")
    public ResponseEntity<StudentApplicationStageResponse>
    getApplicationStage() {

        String email =
                currentUserService.getCurrentUserPrimaryEmail();

        return ResponseEntity.ok(
                studentApplicationService.getApplicationStage(email)
        );
    }

    @PreAuthorize("hasAnyRole('STUDENT','LEAD')")
    @PutMapping("/application-stage")
    public ResponseEntity<?> updateApplicationStage(
            @RequestBody UpdateApplicationStageRequest request) {

        String email =
                currentUserService.getCurrentUserPrimaryEmail();

        studentApplicationService.updateApplicationStage(
                email,
                request.getApplicationStageId()
        );

        return ResponseEntity.ok(
                "Application stage updated successfully."
        );
    }

    // Added by Shweta - 2026-12-04
    @PreAuthorize("hasAnyRole('LEAD','STUDENT')")
    @GetMapping("/policies/active")
    public ResponseEntity<List<PolicyVersionResponse>> getActivePolicies() {

        Long personId = currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                studentApplicationService.getActivePolicies(personId)
        );
    }

    // Added by Shweta - 2026-12-04
    @PreAuthorize("hasAnyRole('LEAD','STUDENT')")
    @PostMapping("/policies/review")
    public ResponseEntity<?> recordPolicyReview(
            @RequestBody PolicyAcceptanceRequest request,
            HttpServletRequest servletRequest
    ) {

        studentApplicationService.recordPolicyReview(
                currentUserService.getCurrentPersonId(),
                request,
                servletRequest.getRemoteAddr(),
                servletRequest.getHeader("User-Agent")
        );

        return ResponseEntity.ok(
                "Policy review recorded successfully."
        );
    }

}