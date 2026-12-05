package com.lms_erp.student.repository;

import com.lms_erp.student.entity.ScreeningRemark;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

// Added by Srishti Nigam | 03-Dec-2026 - Lookup of the single remark recorded for a technical screening meeting.
public interface ScreeningRemarkRepository
        extends JpaRepository<ScreeningRemark, Long> {

    Optional<ScreeningRemark> findByMeetingId(Long meetingId);

    boolean existsByMeetingId(Long meetingId);

    Optional<ScreeningRemark> findByMeetingIdAndApprovalStatus(Long meetingId, String approvalStatus);
}
