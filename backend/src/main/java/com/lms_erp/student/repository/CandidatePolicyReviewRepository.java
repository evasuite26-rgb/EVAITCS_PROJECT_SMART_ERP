
package com.lms_erp.student.repository;

import com.lms_erp.student.entity.CandidatePolicyReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CandidatePolicyReviewRepository
        extends JpaRepository<CandidatePolicyReview, Long> {

    boolean existsByPersonIdAndPolicyVersionId(
            Long personId,
            Long policyVersionId
    );
}
