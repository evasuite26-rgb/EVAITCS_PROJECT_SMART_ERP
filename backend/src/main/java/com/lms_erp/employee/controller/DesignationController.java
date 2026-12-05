package com.lms_erp.employee.controller;

import com.lms_erp.employee.dto.DesignationRequest;
import com.lms_erp.employee.dto.DesignationResponse;
import com.lms_erp.employee.service.DesignationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/designations")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class DesignationController {

    private final DesignationService designationService;
    @PostMapping
    public DesignationResponse createDesignation(
            @RequestBody DesignationRequest request) {

        return designationService.createDesignation(request);
    }
    @PutMapping("/{designationId}")
    public DesignationResponse updateDesignation(
            @PathVariable Long designationId,
            @RequestBody DesignationRequest request) {

        return designationService.updateDesignation(designationId, request);
    }
    @GetMapping("/{designationId}")
    public DesignationResponse getDesignationById(
            @PathVariable Long designationId) {

        return designationService.getDesignationById(designationId);
    }
    // Added by Srishti Nigam - 26 Nov 2026 - read-only list needed by COUNSELLOR_TEAM_LEAD on the enroll-as-employee form
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR_TEAM_LEAD')")
    @GetMapping
    public List<DesignationResponse> getAllDesignations() {
        return designationService.getAllDesignations();
    }

    @GetMapping("/department/{departmentId}")
    public List<DesignationResponse> getDesignationsByDepartment(
            @PathVariable Long departmentId) {
        return designationService.getDesignationsByDepartment(departmentId);
    }
    @DeleteMapping("/{designationId}")
    public String deleteDesignation(@PathVariable Long designationId) {

        designationService.deleteDesignation(designationId);

        return "Designation deleted successfully";
    }
}