package com.lms_erp.employee.service;

import com.lms_erp.employee.dto.OrganizationalLevelResponse;

import java.util.List;

public interface OrganizationalLevelService {
    List<OrganizationalLevelResponse> getActiveLevels();
}
