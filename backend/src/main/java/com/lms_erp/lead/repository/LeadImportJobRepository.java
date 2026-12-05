package com.lms_erp.lead.repository;

import com.lms_erp.lead.entity.LeadImportJob;
import com.lms_erp.lead.enums.LeadImportJobStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LeadImportJobRepository
        extends JpaRepository<LeadImportJob, Long> {

    Optional<LeadImportJob> findFirstByStatusOrderByImportJobIdDesc(
            LeadImportJobStatus status
    );

    Optional<LeadImportJob> findFirstByStatusOrderByUploadDateDesc(
            LeadImportJobStatus status
    );

    Optional<LeadImportJob> findFirstByStatusInOrderByImportJobIdDesc(
            List<LeadImportJobStatus> statuses
    );

}