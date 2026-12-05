package com.lms_erp.student.repository;

import com.lms_erp.student.entity.ProfileChangeRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProfileChangeRequestRepository
        extends JpaRepository<ProfileChangeRequest, Long> {

    List<ProfileChangeRequest> findByCandidatePersonIdAndStatus(
            Long candidatePersonId,
            String status
    );

    List<ProfileChangeRequest> findByStatus(String status);

    // Added by Shweta - 2026-10-29
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM ProfileChangeRequest r WHERE r.requestId = :requestId")
    Optional<ProfileChangeRequest> findByIdForUpdate(@Param("requestId") Long requestId);
}