package com.lms_erp.student.repository;

import com.lms_erp.student.entity.ScreeningSession;
import com.lms_erp.student.enums.ScreeningSessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ScreeningSessionRepository
        extends JpaRepository<ScreeningSession, Long> {

    Optional<ScreeningSession> findByMeetingId(
            Long meetingId
    );

    Optional<ScreeningSession> findFirstByMeetingIdAndStatus(
            Long meetingId,
            ScreeningSessionStatus status
    );

    Optional<ScreeningSession>
    findFirstByPersonIdAndMeetingIdIsNullOrderByScreeningSessionIdDesc(
            Long personId
    );
}