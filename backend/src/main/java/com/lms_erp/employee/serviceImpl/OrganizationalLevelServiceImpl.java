package com.lms_erp.employee.serviceImpl;

import com.lms_erp.employee.dto.OrganizationalLevelResponse;
import com.lms_erp.employee.repository.OrganizationalLevelRepository;
import com.lms_erp.employee.service.OrganizationalLevelService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrganizationalLevelServiceImpl implements OrganizationalLevelService {

    private final OrganizationalLevelRepository organizationalLevelRepository;

    @Override
    public List<OrganizationalLevelResponse> getActiveLevels() {
        return organizationalLevelRepository.findAllByActiveTrueOrderByLevelRankAsc()
                .stream()
                .map(level -> OrganizationalLevelResponse.builder()
                        .organizationalLevelId(level.getOrganizationalLevelId())
                        .levelCode(level.getLevelCode())
                        .levelName(level.getLevelName())
                        .levelRank(level.getLevelRank())
                        .description(level.getDescription())
                        .build())
                .toList();
    }
}
