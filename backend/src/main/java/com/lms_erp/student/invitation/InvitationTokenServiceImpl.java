package com.lms_erp.student.invitation;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Set;

// Added by Shweta - 2026-10-29
@Service
@RequiredArgsConstructor
public class InvitationTokenServiceImpl
        implements InvitationTokenService {

    private final ApplicationInvitationTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final StudentApplicationRepository studentApplicationRepository;
    private final ApplicationStageRepository applicationStageRepository;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Value("${app.student-invitation-validity-days:7}")
    private long invitationValidityDays;

    private static final Set<String> ACTIVE_APPLICATION_STAGES =
            Set.of(
                    "REGISTERED",
                    "APPLICATION_STARTED",
                    "DRAFT",
                    "RECHECK_REQUIRED"
            );

    @PostConstruct
    private void validateConfiguration() {
        if (frontendUrl == null || frontendUrl.isBlank()) {
            throw new IllegalStateException(
                    "app.frontend-url must be configured"
            );
        }

        frontendUrl = frontendUrl.trim();

        if (frontendUrl.endsWith("/")) {
            frontendUrl = frontendUrl.substring(
                    0, frontendUrl.length() - 1
            );
        }

        if (invitationValidityDays <= 0) {
            throw new IllegalStateException(
                    "Invitation validity must be greater than zero"
            );
        }
    }

    // Generate a fresh invitation.
    @Override
    @Transactional
    public String generateInvitationLink(
            StudentApplication application
    ) {
        validateApplicationStage(application);

        ApplicationInvitationToken invitation =
                tokenRepository.findByStudentApplication(application)
                        .orElseGet(ApplicationInvitationToken::new);

        return rotateToken(invitation, application);
    }

    // Validate only the hashed representation.
    @Override
    @Transactional(readOnly = true)
    public ApplicationInvitationToken validateToken(String token) {

        String tokenHash =
                InvitationTokenSecurity.hashToken(token);

        ApplicationInvitationToken invitation =
                tokenRepository.findByToken(tokenHash)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Invalid invitation link"
                                )
                        );

        validateApplicationStage(
                invitation.getStudentApplication()
        );

        if (invitation.getExpiryTime() == null ||
                !invitation.getExpiryTime()
                        .isAfter(UtcDateTime.now())) {

            throw new IllegalStateException(
                    "Invitation link has expired."
            );
        }

        if (invitation.getStatus() != InvitationStatus.SENT) {
            throw new IllegalStateException(
                    "Invitation is not active."
            );
        }

        return invitation;
    }

    @Override
    @Transactional(readOnly = true)
    public Long getPersonIdFromToken(String token) {

        return validateToken(token)
                .getStudentApplication()
                .getPersonId();
    }

    // Password change consumes the invitation.
    @Override
    @Transactional
    public void changePasswordByInvitation(
            ChangePasswordByInvitationRequest request
    ) {
        if (request == null ||
                request.getToken() == null ||
                request.getNewPassword() == null ||
                request.getConfirmPassword() == null ||
                request.getCurrentPassword() == null) {

            throw new IllegalArgumentException(
                    "All password fields are required."
            );
        }

        ApplicationInvitationToken invitation =
                validateToken(request.getToken());

        User user = userRepository
                .findByPersonPersonId(
                        invitation.getStudentApplication().getPersonId()
                )
                .orElseThrow(() ->
                        new IllegalStateException("User not found.")
                );

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPassword()
        )) {
            throw new IllegalArgumentException(
                    "Current password is incorrect."
            );
        }

        if (!request.getNewPassword()
                .equals(request.getConfirmPassword())) {

            throw new IllegalArgumentException(
                    "Passwords do not match."
            );
        }

        ApplicationStageMaster stage =
                applicationStageRepository
                        .findByApplicationStageName(
                                "APPLICATION_STARTED"
                        )
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "APPLICATION_STARTED stage not found."
                                )
                        );

        LocalDateTime now = UtcDateTime.now();

        user.setPassword(
                passwordEncoder.encode(request.getNewPassword())
        );
        user.setMustChangePassword(false);
        user.setPasswordChangedAt(now);
        user.setTemporaryPasswordEncrypted(null);

        userRepository.save(user);

        StudentApplication application =
                invitation.getStudentApplication();

        application.setApplicationStage(stage);
        studentApplicationRepository.save(application);

        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setAcceptedAt(now);
        tokenRepository.save(invitation);
    }

    @Override
    @Transactional
    public void markInvitationSent(
            StudentApplication application
    ) {
        ApplicationInvitationToken invitation =
                tokenRepository.findByStudentApplication(application)
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "Invitation not found"
                                )
                        );

        if (invitation.getStatus() == InvitationStatus.ACCEPTED) {
            throw new IllegalStateException(
                    "Accepted invitation cannot be marked sent."
            );
        }

        if (invitation.getExpiryTime() == null ||
                !invitation.getExpiryTime()
                        .isAfter(UtcDateTime.now())) {
            throw new IllegalStateException(
                    "Cannot mark expired invitation as sent."
            );
        }

        invitation.setStatus(InvitationStatus.SENT);
        invitation.setSentAt(UtcDateTime.now());

        tokenRepository.save(invitation);
    }

    // Hashed tokens cannot be reconstructed from DB.
    // Listing credentials must not silently rotate links.
    @Override
    @Transactional(readOnly = true)
    public String getOrCreateInvitationLink(
            StudentApplication application
    ) {
        return null;
    }

    @Override
    @Transactional
    public String reactivateInvitationLink(
            StudentApplication application
    ) {
        validateApplicationStage(application);

        ApplicationInvitationToken invitation =
                tokenRepository.findByStudentApplication(application)
                        .orElseGet(ApplicationInvitationToken::new);

        return rotateToken(invitation, application);
    }

    private String rotateToken(
            ApplicationInvitationToken invitation,
            StudentApplication application
    ) {
        String rawToken =
                InvitationTokenSecurity.generateToken();

        LocalDateTime now = UtcDateTime.now();

        invitation.setStudentApplication(application);
        invitation.setToken(
                InvitationTokenSecurity.hashToken(rawToken)
        );
        invitation.setStatus(InvitationStatus.SENT);
        invitation.setSentAt(now);
        invitation.setAcceptedAt(null);
        invitation.setExpiryTime(
                now.plusDays(invitationValidityDays)
        );

        tokenRepository.saveAndFlush(invitation);

        return buildInvitationLink(rawToken);
    }

    private void validateApplicationStage(
            StudentApplication application
    ) {
        if (application == null ||
                application.getApplicationStage() == null ||
                application.getApplicationStage()
                        .getApplicationStageName() == null) {

            throw new IllegalStateException(
                    "Invalid student application."
            );
        }

        String stage = application.getApplicationStage()
                .getApplicationStageName()
                .toUpperCase();

        if (!ACTIVE_APPLICATION_STAGES.contains(stage)) {
            throw new IllegalStateException(
                    "This application link is no longer active."
            );
        }
    }

    private String buildInvitationLink(String rawToken) {
        return frontendUrl + "/application/start/" + rawToken;
    }
}