package com.lms_erp.auth.service;

import com.lms_erp.auth.entity.LoginHistory;
import com.lms_erp.auth.entity.UserSession;
import com.lms_erp.auth.repository.LoginHistoryRepository;
import com.lms_erp.auth.repository.UserSessionRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.user.entity.User;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserSessionService {

    private final UserSessionRepository sessionRepository;
    private final LoginHistoryRepository historyRepository;
    private final EntityManager entityManager;

    @Value("${security.session.idle-timeout:15m}")
    private Duration idleTimeout;

    @Value("${security.session.absolute-timeout:12h}")
    private Duration absoluteTimeout;

    @Value("${security.session.activity-update-throttle:60s}")
    private Duration activityThrottle;

    @Transactional
    public String createSession(User user, HttpServletRequest request) {

        LocalDateTime now = UtcDateTime.now();
        String uuid = UUID.randomUUID().toString();

        UserSession session = UserSession.builder()
                .sessionUuid(uuid)
                .user(user)
                .ipAddress(resolveClientIp(request))
                .userAgent(truncate(request.getHeader("User-Agent"), 500))
                .lastActivityAt(now)
                .expiresAt(now.plus(absoluteTimeout))
                .sessionStatus(UserSession.SessionStatus.ACTIVE)
                .build();

        sessionRepository.save(session);

        saveHistory(
                user,
                session,
                user.getUsername(),
                LoginHistory.EventType.LOGIN,
                request,
                null
        );

        return uuid;
    }

    // Added by Shweta - 2026-11-12
    @Transactional
    public boolean isSessionActive(
            String uuid,
            HttpServletRequest request
    ) {
        if (uuid == null || uuid.isBlank()) {
            return false;
        }

        UserSession session = sessionRepository
                .findBySessionUuidWithUser(uuid)
                .orElse(null);

        if (session == null
                || session.getSessionStatus()
                != UserSession.SessionStatus.ACTIVE) {
            return false;
        }

        LocalDateTime now = UtcDateTime.now();

        boolean absoluteExpired =
                !session.getExpiresAt().isAfter(now);

        boolean idleExpired =
                !session.getLastActivityAt()
                        .isAfter(now.minus(idleTimeout));

        if (absoluteExpired || idleExpired) {
            expireSession(session, request);
            return false;
        }

        return true;
    }
    @Transactional
    public boolean heartbeat(String uuid, HttpServletRequest request) {

        if (uuid == null || uuid.isBlank()) {
            return false;
        }

        LocalDateTime now = UtcDateTime.now();

        UserSession session = sessionRepository
                .findBySessionUuidWithUser(uuid)
                .orElse(null);

        if (session == null
                || session.getSessionStatus()
                != UserSession.SessionStatus.ACTIVE) {
            return false;
        }

        // Do not revive an idle-expired or absolute-expired session.
        if (!session.getExpiresAt().isAfter(now)
                || !session.getLastActivityAt()
                .isAfter(now.minus(idleTimeout))) {

            expireSession(session, request);
            return false;
        }

        // Avoid writing to the database on every mouse/keyboard event.
        if (session.getLastActivityAt()
                .plus(activityThrottle).isBefore(now)) {

            sessionRepository.refreshActivity(
                    uuid,
                    now,
                    now.minus(idleTimeout)
            );
        }

        return true;
    }

    @Transactional
    public void logout(String uuid, HttpServletRequest request) {

        if (uuid == null || uuid.isBlank()) {
            return;
        }

        UserSession session = sessionRepository
                .findBySessionUuidWithUser(uuid)
                .orElse(null);

        if (session == null
                || session.getSessionStatus()
                != UserSession.SessionStatus.ACTIVE) {
            return;
        }

        LocalDateTime now = UtcDateTime.now();

        int updated = sessionRepository.revoke(uuid, now);

        if (updated == 1) {
            saveHistory(
                    session.getUser(),
                    session,
                    session.getUser().getUsername(),
                    LoginHistory.EventType.LOGOUT,
                    request,
                    null
            );
        }
    }
    @Transactional
    public void expireSession(
            UserSession session,
            HttpServletRequest request
    ) {
        if (session == null
                || session.getSessionStatus()
                != UserSession.SessionStatus.ACTIVE) {
            return;
        }

        // Added by Shweta - 2026-11-17
        Long sessionId = session.getSessionId();
        Long userId = session.getUser().getUserId();
        String username = session.getUser().getUsername();

        int updated = sessionRepository.expireActiveSession(
                session.getSessionUuid()
        );

        if (updated == 1) {

            User managedUser = entityManager.getReference(User.class, userId);

            UserSession managedSession =
                    entityManager.getReference(UserSession.class, sessionId);

            saveHistory(
                    managedUser,
                    managedSession,
                    username,
                    LoginHistory.EventType.SESSION_EXPIRED,
                    request,
                    "IDLE_OR_ABSOLUTE_TIMEOUT"
            );
        }
    }

    @Transactional
    public void recordFailedLogin(
            String attemptedUsername,
            HttpServletRequest request,
            String reason
    ) {
        saveHistory(
                null,
                null,
                attemptedUsername,
                LoginHistory.EventType.FAILED_LOGIN,
                request,
                truncate(reason, 100)
        );
    }

    private void saveHistory(
            User user,
            UserSession session,
            String username,
            LoginHistory.EventType eventType,
            HttpServletRequest request,
            String reason
    ) {
        historyRepository.save(LoginHistory.builder()
                .user(user)
                .session(session)
                .attemptedUsername(truncate(username, 255))
                .eventType(eventType)
                .ipAddress(resolveClientIp(request))
                .userAgent(truncate(request.getHeader("User-Agent"), 500))
                .eventAt(UtcDateTime.now())
                .failureReason(reason)
                .build());
    }

    private String resolveClientIp(HttpServletRequest request) {
        // Do not trust X-Forwarded-For unless your reverse proxy is configured
        // to strip client-supplied forwarded headers and set its own.
        return truncate(request.getRemoteAddr(), 45);
    }

    private String truncate(String value, int maxLength) {
        if (value == null) return null;
        return value.length() <= maxLength
                ? value
                : value.substring(0, maxLength);
    }
}