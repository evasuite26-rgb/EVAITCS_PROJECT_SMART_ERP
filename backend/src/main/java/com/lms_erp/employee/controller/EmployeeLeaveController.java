package com.lms_erp.employee.controller;

import com.lms_erp.employee.dto.EmployeeLeaveRequestDto;
import com.lms_erp.employee.dto.EmployeeLeaveResponseDto;
import com.lms_erp.employee.service.EmployeeLeaveService;
import com.lms_erp.security.CurrentUserService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Added by Shweta - 2026-11-23
@RestController
@RequestMapping("/api/employee-leaves")
@RequiredArgsConstructor
public class EmployeeLeaveController {

    private final EmployeeLeaveService employeeLeaveService;

    private final CurrentUserService currentUserService;

    // =====================================================
    // APPLY MY LEAVE
    // Authenticated employee identity comes from JWT.
    // Never trust personId supplied by frontend.
    // =====================================================

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<EmployeeLeaveResponseDto> applyLeave(
            @Valid @RequestBody EmployeeLeaveRequestDto request) {

        Long currentPersonId =
                currentUserService.getCurrentPersonId();

        request.setPersonId(currentPersonId);

        return ResponseEntity.ok(
                employeeLeaveService.applyLeave(request)
        );
    }

    // =====================================================
    // GET MY LEAVES
    // Works for Trainer, External Trainer, HR,
    // Sales Employee, Team Lead and Interview Coordinator.
    // =====================================================

    @GetMapping("/mine")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<EmployeeLeaveResponseDto>>
    getMyLeaves() {

        Long currentPersonId =
                currentUserService.getCurrentPersonId();

        return ResponseEntity.ok(
                employeeLeaveService.getLeavesByEmployee(
                        currentPersonId
                )
        );
    }

    // =====================================================
    // ADMIN: GET LEAVES BY EMPLOYEE PERSON ID
    // =====================================================

    @GetMapping("/employee/{personId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<EmployeeLeaveResponseDto>>
    getLeavesByEmployee(
            @PathVariable Long personId) {

        return ResponseEntity.ok(
                employeeLeaveService.getLeavesByEmployee(personId)
        );
    }

    // =====================================================
    // ADMIN: GET ALL LEAVE REQUESTS
    // =====================================================

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<EmployeeLeaveResponseDto>>
    getAllLeaveRequests() {

        return ResponseEntity.ok(
                employeeLeaveService.getAllLeaveRequests()
        );
    }

    // =====================================================
    // ADMIN: APPROVE LEAVE
    // =====================================================

    @PutMapping("/{leaveRequestId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EmployeeLeaveResponseDto> approveLeave(
            @PathVariable Long leaveRequestId,
            Authentication authentication) {

        return ResponseEntity.ok(
                employeeLeaveService.approveLeave(
                        leaveRequestId,
                        authentication.getName()
                )
        );
    }

    // =====================================================
    // ADMIN: REJECT LEAVE
    // =====================================================

    @PutMapping("/{leaveRequestId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EmployeeLeaveResponseDto> rejectLeave(
            @PathVariable Long leaveRequestId,
            Authentication authentication) {

        return ResponseEntity.ok(
                employeeLeaveService.rejectLeave(
                        leaveRequestId,
                        authentication.getName()
                )
        );
    }
}