package com.lms_erp.sales.controller;

import com.lms_erp.sales.dto.*;
import com.lms_erp.sales.enums.SalesInterviewResult;
import com.lms_erp.sales.service.SalesService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/sales")
@RequiredArgsConstructor
public class SalesController {

    private final SalesService salesService;

    @PreAuthorize("hasRole('TEAMLEAD')")
    @GetMapping("/team-lead/dashboard")
    public SalesDashboardResponse getTeamLeadDashboard() {
        return salesService.getDashboard();
    }

    @PreAuthorize("hasRole('TEAMLEAD')")
    @GetMapping("/team-lead/students")
    public SalesStudentPageResponse getEligibleStudents(
            @RequestParam(required = false)
            String search,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "20")
            int size
    ) {

        return salesService.getEligibleStudents(
                search,
                page,
                size
        );
    }

    @PreAuthorize("hasRole('TEAMLEAD')")
    @GetMapping("/team-lead/team")
    public List<SalesTeamMemberResponse> getSalesTeam() {
        return salesService.getSalesTeam();
    }

    @PreAuthorize("hasRole('TEAMLEAD')")
    @PostMapping("/team-lead/assignments")
    public SalesAssignmentResponse assignStudents(
            @Valid
            @RequestBody
            SalesAssignmentRequest request
    ) {

        return salesService.assignStudents(request);
    }
    //  Sales Employee dashboard API
    @PreAuthorize("hasRole('TEAMSALES')")
    @GetMapping("/employee/dashboard")
    public SalesDashboardResponse getEmployeeDashboard() {

        return salesService.getEmployeeDashboard();
    }

    // Added by Shweta - 02 Oct 2026
    @PreAuthorize("hasRole('TEAMSALES')")
    @GetMapping("/employee/students/{studentPersonId}/profile")
    public SalesStudentProfileResponse getStudentSalesProfile(
            @PathVariable Long studentPersonId
    ) {

        return salesService.getStudentSalesProfile(
                studentPersonId
        );
    }


    // Added by Shweta - 02 Oct 2026
    @PreAuthorize("hasRole('TEAMSALES')")
    @PostMapping(
            value = "/employee/students/{studentPersonId}/profile",
            consumes = "multipart/form-data"
    )
    public SalesStudentProfileResponse createStudentSalesProfile(

            @PathVariable Long studentPersonId,

            @Valid
            @RequestPart("profile")
            SalesStudentProfileRequest request,

            @RequestPart("resume")
            org.springframework.web.multipart.MultipartFile resume


    ) {

        return salesService.createStudentSalesProfile(
                studentPersonId,
                request,
                resume
        );
    }

    @PreAuthorize("hasRole('TEAMSALES')")
    @PutMapping(
            value = "/employee/students/{studentPersonId}/profile",
            consumes = "multipart/form-data"
    )
    public SalesStudentProfileResponse updateStudentSalesProfile(

            @PathVariable Long studentPersonId,

            @Valid
            @RequestPart("profile")
            SalesStudentProfileRequest request,

            @RequestPart(
                    value = "resume",
                    required = false
            )
            org.springframework.web.multipart.MultipartFile resume
    ) {

        return salesService.updateStudentSalesProfile(
                studentPersonId,
                request,
                resume
        );
    }

    // interview scheduler code

    @PreAuthorize("hasRole('TEAMSALES')")
    @GetMapping("/employee/interviews/availability")
    public SalesInterviewAvailabilityResponse getInterviewAvailability(
            @RequestParam
            java.time.LocalDate date
    ) {

        return salesService.getInterviewAvailability(date);
    }

    @PreAuthorize("hasRole('TEAMSALES')")
    @PostMapping("/employee/interviews")
    public SalesInterviewResponse scheduleInterview(
            @Valid
            @RequestBody
            SalesInterviewRequest request
    ) {

        return salesService.scheduleInterview(request);
    }

    @PreAuthorize("hasRole('TEAMSALES')")
    @GetMapping("/employee/students/{studentPersonId}/interviews")
    public List<SalesInterviewResponse> getStudentInterviewHistory(
            @PathVariable Long studentPersonId
    ) {

        return salesService.getStudentInterviewHistory(
                studentPersonId
        );
    }
    @PreAuthorize("hasRole('TEAMSALES')")
    @PutMapping("/employee/interviews/{interviewId}/complete")
    public SalesInterviewResponse completeInterview(
            @PathVariable Long interviewId,
            @RequestParam
            SalesInterviewResult result
    ) {

        return salesService.completeInterview(
                interviewId,
                result
        );
    }
    @PreAuthorize("hasRole('TEAMSALES')")
    @PutMapping("/employee/interviews/{interviewId}/cancel")
    public void cancelInterview(
            @PathVariable Long interviewId
    ) {

        salesService.cancelInterview(
                interviewId
        );
    }
    // Added by Shweta - Sales ID proof upload
    @PostMapping(
            value = "/employee/students/{studentPersonId}/id-proof",
            consumes = "multipart/form-data"
    )
    public ResponseEntity<SalesStudentProfileResponse> uploadStudentIdProof(
            @PathVariable Long studentPersonId,
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.ok(
                salesService.uploadStudentIdProof(
                        studentPersonId,
                        file
                )
        );
    }
    // Added by Shweta - Sales contact-only update
    @PreAuthorize("hasRole('TEAMSALES')")
    @PatchMapping("/employee/students/{studentPersonId}/contact")
    public SalesStudentProfileResponse updateStudentSalesContact(
            @PathVariable Long studentPersonId,
            @Valid @RequestBody SalesStudentContactRequest request
    ) {
        return salesService.updateStudentSalesContact(
                studentPersonId,
                request
        );
    }

    // Added by Shweta - View Sales student resume
    @PreAuthorize("hasRole('TEAMSALES')")
    @GetMapping("/employee/students/{studentPersonId}/resume")
    public org.springframework.http.ResponseEntity<byte[]> viewStudentSalesResume(
            @PathVariable Long studentPersonId
    ) {
        return salesService.viewStudentSalesResume(studentPersonId);
    }

// Added by Shweta - View Sales student ID proof
    @PreAuthorize("hasRole('TEAMSALES')")
    @GetMapping("/employee/students/{studentPersonId}/id-proof")
    public ResponseEntity<byte[]> viewStudentSalesIdProof(
            @PathVariable Long studentPersonId
    ) {
        return salesService.viewStudentSalesIdProof(studentPersonId);
    }
    // Added by Shweta - Team Lead assigned candidate monitoring API
    @PreAuthorize("hasRole('TEAMLEAD')")
    @GetMapping("/team-lead/assigned-candidates")
    public List<SalesAssignedStudentResponse> getTeamLeadAssignedCandidates() {
        return salesService.getTeamLeadAssignedCandidates();
    }

    // Added by Shweta - Admin Sales employee dropdown
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping("/admin/employees")
    public List<SalesTeamMemberResponse> getAdminSalesEmployees() {
        return salesService.getSalesTeam();
    }

    // Added by Shweta - Admin selected employee candidates
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping("/admin/employees/{salesPersonId}/candidates")
    public List<SalesAssignedStudentResponse> getAdminAssignedCandidates(
            @PathVariable Long salesPersonId
    ) {
        return salesService.getAdminAssignedCandidates(salesPersonId);
    }

    // Added by Shweta - Admin read-only interview history
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping(
            "/admin/employees/{salesPersonId}/students/{studentPersonId}/interviews"
    )
    public List<SalesInterviewResponse> getAdminStudentInterviewHistory(
            @PathVariable Long salesPersonId,
            @PathVariable Long studentPersonId
    ) {
        return salesService.getAdminStudentInterviewHistory(
                salesPersonId,
                studentPersonId
        );
    }
    // Added by Shweta - 2026-10-26
// Only ADMIN can view inactive Sales candidate assignments.
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping("/admin/employees/{salesPersonId}/inactive-candidates")
    public List<SalesAssignedStudentResponse> getAdminInactiveCandidates(
            @PathVariable Long salesPersonId
    ) {
        return salesService.getAdminInactiveCandidates(salesPersonId);
    }
    // Added by Shweta - 2026-10-26
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping(
            "/admin/employees/{salesPersonId}/assignments/{assignmentId}/interviews"
    )
    public List<SalesInterviewResponse> getAdminAssignmentInterviewHistory(
            @PathVariable Long salesPersonId,
            @PathVariable Long assignmentId
    ) {
        return salesService.getAdminAssignmentInterviewHistory(
                salesPersonId,
                assignmentId
        );
    }

    // Added by Shweta - 2026-10-27
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping("/admin/batch-handover/pending")
    public List<java.util.Map<String, Object>>
    getPendingBatchHandovers() {

        return salesService.getPendingBatchHandovers();
    }


    // Added by Shweta - 2026-10-27
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping("/admin/batch-handover/assigned")
    public List<java.util.Map<String, Object>>
    getAssignedBatchHandovers() {

        return salesService.getAssignedBatchHandovers();
    }


    // Added by Shweta - 2026-10-27
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @GetMapping("/admin/batch-handover/team-leads")
    public List<java.util.Map<String, Object>>
    getBatchHandoverTeamLeads() {

        return salesService.getBatchHandoverTeamLeads();
    }


    // Added by Shweta - 2026-10-27
   @PreAuthorize("hasAnyRole('ADMIN', 'MANAGEMENT')")
    @PostMapping("/admin/batch-handover/{batchId}/assign")
    public ResponseEntity<Void> assignBatchToTeamLead(
            @PathVariable Long batchId,
            @RequestParam Long teamLeadPersonId
    ) {

        salesService.assignBatchToTeamLead(
                batchId,
                teamLeadPersonId
        );

        return ResponseEntity.noContent().build();
    }
}

