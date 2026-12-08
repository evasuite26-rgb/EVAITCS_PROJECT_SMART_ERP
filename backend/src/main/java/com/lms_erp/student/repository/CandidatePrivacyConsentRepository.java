
package com.lms_erp.student.repository;

import com.lms_erp.student.entity.CandidatePrivacyConsent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CandidatePrivacyConsentRepository
        extends JpaRepository<CandidatePrivacyConsent, Long> {

    boolean existsByPersonIdAndPolicyVersionId(
            Long personId,
            Long policyVersionId
    );
}
