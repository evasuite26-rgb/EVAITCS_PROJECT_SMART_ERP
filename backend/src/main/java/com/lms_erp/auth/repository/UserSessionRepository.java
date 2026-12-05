package com.lms_erp.auth.repository;

import com.lms_erp.auth.entity.UserSession;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface UserSessionRepository
        extends JpaRepository<UserSession, Long> {

    // Added by Shweta - 2026-11-17
    // Fetch User along with session wherever audit username is required.
    @Query("""
        SELECT s
        FROM UserSession s
        JOIN FETCH s.user
        WHERE s.sessionUuid = :uuid
    """)
    Optional<UserSession> findBySessionUuidWithUser(
            @Param("uuid") String uuid
    );

    Optional<UserSession> findBySessionUuid(String sessionUuid);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE UserSession s
           SET s.lastActivityAt = :now
         WHERE s.sessionUuid = :uuid
           AND s.sessionStatus =
                com.lms_erp.auth.entity.UserSession.SessionStatus.ACTIVE
           AND s.lastActivityAt > :idleCutoff
           AND s.expiresAt > :now
        """)
    int refreshActivity(
            @Param("uuid") String uuid,
            @Param("now") LocalDateTime now,
            @Param("idleCutoff") LocalDateTime idleCutoff
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE UserSession s
           SET s.sessionStatus =
                com.lms_erp.auth.entity.UserSession.SessionStatus.REVOKED,
               s.revokedAt = :now
         WHERE s.sessionUuid = :uuid
           AND s.sessionStatus =
                com.lms_erp.auth.entity.UserSession.SessionStatus.ACTIVE
        """)
    int revoke(
            @Param("uuid") String uuid,
            @Param("now") LocalDateTime now
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE UserSession s
           SET s.sessionStatus =
                com.lms_erp.auth.entity.UserSession.SessionStatus.EXPIRED
         WHERE s.sessionUuid = :uuid
           AND s.sessionStatus =
                com.lms_erp.auth.entity.UserSession.SessionStatus.ACTIVE
        """)
    int expireActiveSession(
            @Param("uuid") String uuid
    );
}