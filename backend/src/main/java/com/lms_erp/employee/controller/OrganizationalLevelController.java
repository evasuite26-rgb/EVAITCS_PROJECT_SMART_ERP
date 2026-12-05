package com.lms_erp.employee.controller;

import com.lms_erp.employee.dto.OrganizationalLevelResponse;
import com.lms_erp.employee.service.OrganizationalLevelService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/organizational-levels")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class OrganizationalLevelController {

    private final OrganizationalLevelService organizationalLevelService;

    @GetMapping
    public List<OrganizationalLevelResponse> getActiveLevels() {
        return organizationalLevelService.getActiveLevels();
    }
}
