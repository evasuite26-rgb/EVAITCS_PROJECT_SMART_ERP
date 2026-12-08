
package com.lms_erp.student.repository;

import com.lms_erp.student.entity.PolicyVersion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PolicyVersionRepository
        extends JpaRepository<PolicyVersion, Long> {

    List<PolicyVersion>
    findByStatusAndEffectiveAtLessThanEqualOrderByPolicyCodeAscVersionNumberDesc(
            PolicyVersion.PolicyStatus status,
            LocalDateTime effectiveAt
    );

    // Added by Shweta - 2026-12-04
    // Return all effective published versions, newest version first.
    default List<PolicyVersion> findPublishedPolicies(
            LocalDateTime now
    ) {
        return findByStatusAndEffectiveAtLessThanEqualOrderByPolicyCodeAscVersionNumberDesc(
                PolicyVersion.PolicyStatus.PUBLISHED,
                now
        );
    }
}
