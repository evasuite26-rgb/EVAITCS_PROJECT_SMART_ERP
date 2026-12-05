package com.lms_erp.employee.repository;

import com.lms_erp.employee.entity.OrganizationalLevel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrganizationalLevelRepository extends JpaRepository<OrganizationalLevel, Long> {

    List<OrganizationalLevel> findAllByActiveTrueOrderByLevelRankAsc();

    Optional<OrganizationalLevel> findByLevelCodeIgnoreCase(String levelCode);
}
