
package com.lms_erp.sales.repository;

import com.lms_erp.sales.entity.SalesStudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

// Added by Shweta - 2026-10-26
@Repository
public interface SalesStudentProfileRepository
        extends JpaRepository<SalesStudentProfile, Long> {

    // Current assignment profile.
    Optional<SalesStudentProfile>
    findByAssignmentSalesStudentAssignmentId(
            Long assignmentId
    );

    boolean existsByAssignmentSalesStudentAssignmentId(
            Long assignmentId
    );

    // Historical profiles.
    List<SalesStudentProfile>
    findByStudentPersonIdOrderByCreatedAtDesc(
            Long studentPersonId
    );

    // Temporary compatibility for existing callers.
    boolean existsByStudentPersonId(
            Long studentPersonId
    );
}
