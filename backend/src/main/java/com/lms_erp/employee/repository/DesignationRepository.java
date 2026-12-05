package com.lms_erp.employee.repository;

import com.lms_erp.employee.entity.Designation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DesignationRepository extends JpaRepository<Designation, Long> {

    // Kept for existing initializers and other legacy callers.
    Optional<Designation> findByDesignationName(String designationName);

    boolean existsByDesignationName(String designationName);

    boolean existsByDesignationNameAndDepartment_DepartmentId(String designationName, Long departmentId);

    Optional<Designation> findByDesignationNameAndDepartment_DepartmentId(String designationName, Long departmentId);

    List<Designation> findByDepartment_DepartmentId(Long departmentId);
}
