package com.lms_erp.student.service.impl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.exception.HttpException;
import com.lms_erp.lead.entity.Lead;
import com.lms_erp.lead.repository.LeadAssignmentRepository;
import com.lms_erp.lead.repository.LeadRepository;
import com.lms_erp.lead.service.EmployeeCredentialCryptoService;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.StudentCredentialResponse;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.invitation.ApplicationInvitationToken;
import com.lms_erp.student.invitation.ApplicationInvitationTokenRepository;
import com.lms_erp.student.invitation.InvitationTokenService;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.service.StudentCredentialService;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class StudentCredentialServiceImpl
        implements StudentCredentialService {

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    private final EmployeeCredentialCryptoService credentialCryptoService;

    private final StudentApplicationRepository studentApplicationRepository;

    private final InvitationTokenService invitationTokenService;

    private final CurrentUserService currentUserService;

    private final LeadRepository leadRepository;

    private final LeadAssignmentRepository leadAssignmentRepository;

    private final ApplicationStageRepository applicationStageRepository;

    private final ApplicationInvitationTokenRepository invitationTokenRepository;

    private static final Set<String> PENDING_APPLICATION_STAGES =
            Set.of(
                    "REGISTERED",
                    "APPLICATION_STARTED",
                    "DRAFT",
                    "RECHECK_REQUIRED"
            );

    @Override
    @Transactional
    public List<StudentCredentialResponse> getAllCredentials() {

        List<StudentCredentialResponse> result =
                new ArrayList<>();

        // Backfill applications for leads imported before this fix.
        // The credentials query intentionally lists pending applications,
        // so an imported lead without StudentApplication would be skipped.
        ensureImportedLeadApplications();

        List<User> users;

        if (currentUserService.hasAdminAccess()) {

            users =
                    userRepository
                            .findStudentCredentialUsers();

        } else if (
                currentUserService.hasRole("COUNSELLOR")
        ) {

            Long counsellorPersonId =
                    currentUserService
                            .getCurrentPersonId();

            users =
                    userRepository
                            .findStudentCredentialUsersByLeadCreator(
                                    counsellorPersonId
                            );

        } else {

            return result;
        }

        for (User user : users) {

            if (user.getPerson() == null) {
                continue;
            }

            Long personId =
                    user.getPerson().getPersonId();

            StudentApplication application =
                    studentApplicationRepository
                            .findByPersonPersonId(personId)
                            .orElse(null);

            if (application == null) {
                continue;
            }

            if (!isPendingApplication(application)) {
                continue;
            }

            String firstName =
                    user.getPerson().getFirstName() == null
                            ? ""
                            : user.getPerson().getFirstName();

            String lastName =
                    user.getPerson().getLastName() == null
                            ? ""
                            : user.getPerson().getLastName();

            String fullName =
                    (firstName + " " + lastName).trim();

            String invitationLink = null;

            ApplicationInvitationToken invitation =
                    getInvitation(application);

            result.add(
                    buildResponse(
                            user,
                            application,
                            invitation,
                            invitationLink
                    )
            );
        }

        return result;
    }

//    added by srishti

    private void ensureImportedLeadApplications() {

        ApplicationStageMaster registeredStage =
                applicationStageRepository
                        .findByApplicationStageName("REGISTERED")
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "Application stage REGISTERED not found"
                                )
                        );

        for (Lead lead : leadRepository.findAll()) {

            if (lead.getImportJob() == null || lead.getPerson() == null) {
                continue;
            }

            Long personId = lead.getPerson().getPersonId();

            if (studentApplicationRepository
                    .findByPersonPersonId(personId)
                    .isPresent()) {
                continue;
            }

            User user = userRepository
                    .findByPersonPersonId(personId)
                    .orElse(null);

            if (user == null) {
                continue;
            }

            StudentApplication application = new StudentApplication();
            application.setPerson(lead.getPerson());
            application.setApplicationStage(registeredStage);

            leadAssignmentRepository
                    .findByLead_PersonIdAndIsActiveTrue(personId)
                    .ifPresent(assignment ->
                            application.setCounselor(assignment.getEmployee())
                    );

            studentApplicationRepository.save(application);
        }
    }

    // Added by Shweta
    @Override
    @Transactional
    public StudentCredentialResponse reactivateInvitation(
            Long personId
    ) {

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonIdForUpdate(
                                personId
                        )
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Student application not found."
                                )
                        );

        validateCounsellorAccess(
                personId
        );

        if (!isPendingApplication(application)) {

            throw HttpException.badRequest(
                    "This application is no longer eligible for link reactivation."
            );
        }

        String invitationLink =
                invitationTokenService
                        .reactivateInvitationLink(
                                application
                        );

        ApplicationInvitationToken invitation =
                getInvitation(application);

        User user =
                userRepository
                        .findByPersonPersonId(personId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Student user account not found."
                                )
                        );

        return buildResponse(
                user,
                application,
                invitation,
                invitationLink
        );
    }

    // Added by Shweta - 29 September 2026
    private boolean isPendingApplication(
            StudentApplication application
    ) {

        if (
                application.getApplicationStage() == null
        ) {
            return false;
        }

        String stage =
                application
                        .getApplicationStage()
                        .getApplicationStageName();

        return stage != null
                &&
                PENDING_APPLICATION_STAGES.contains(
                        stage.toUpperCase()
                );
    }
    // Added by Shweta - 29 September 2026
    private ApplicationInvitationToken getInvitation(
            StudentApplication application
    ) {

        return invitationTokenRepository
                .findByStudentApplication(application)
                .orElse(null);
    }

    // Added by Shweta - 29 September 2026
    private StudentCredentialResponse buildResponse(
            User user,
            StudentApplication application,
            ApplicationInvitationToken invitation,
            String invitationLink
    ) {

        String firstName =
                user.getPerson().getFirstName() == null
                        ? ""
                        : user.getPerson().getFirstName();

        String lastName =
                user.getPerson().getLastName() == null
                        ? ""
                        : user.getPerson().getLastName();

        String fullName =
                (firstName + " " + lastName).trim();

        String storedPassword = user.getPassword();

        // One-time safety migration for any legacy account whose users.password
        // column still contains plaintext. Move it to BCrypt + AES ciphertext.
        if (storedPassword != null && !isEncodedPassword(storedPassword)) {
            if (user.getTemporaryPasswordEncrypted() == null) {
                user.setTemporaryPasswordEncrypted(
                        credentialCryptoService.encrypt(storedPassword)
                );
            }
            user.setPassword(passwordEncoder.encode(storedPassword));
            user.setMustChangePassword(true);
            user.setPasswordChangedAt(null);
            userRepository.save(user);
        }

        String encryptedTemporaryPassword =
                user.getTemporaryPasswordEncrypted();

        boolean passwordConfigured =
                encryptedTemporaryPassword == null
                        || encryptedTemporaryPassword.isBlank();

        String temporaryPassword = passwordConfigured
                ? null
                : credentialCryptoService.decrypt(encryptedTemporaryPassword);

        String applicationStage =
                application
                        .getApplicationStage()
                        .getApplicationStageName();

        LocalDateTime expiryTime =
                invitation == null
                        ? null
                        : invitation.getExpiryTime();

        boolean expired =
                expiryTime != null
                        &&
                        !expiryTime.isAfter(
                                UtcDateTime.now()
                        );

        String invitationStatus =
                invitation == null
                        || invitation.getStatus() == null
                        ? null
                        : invitation.getStatus().name();

        boolean canReactivate =
                !passwordConfigured
                        &&
                        applicationStage != null
                        &&
                        PENDING_APPLICATION_STAGES.contains(
                                applicationStage.toUpperCase()
                        );

        return new StudentCredentialResponse(
                application.getPersonId(),
                fullName,
                user.getUsername(),
                temporaryPassword,
                invitationLink,
                applicationStage,
                invitationStatus,
                expiryTime,
                expired,
                canReactivate,
                passwordConfigured
        );
    }

    // Added by Shweta - 29 September 2026
    private boolean isEncodedPassword(
            String password
    ) {

        return password != null
                &&
                (
                        password.startsWith("$2a$")
                                ||
                                password.startsWith("$2b$")
                                ||
                                password.startsWith("$2y$")
                );
    }

    // Added by Shweta - 29 September 2026
    private void validateCounsellorAccess(
            Long personId
    ) {

        if (currentUserService.hasAdminAccess()) {
            return;
        }

        if (!currentUserService.hasRole("COUNSELLOR")) {

            throw HttpException.forbidden(
                    "You are not authorized to reactivate this application link."
            );
        }

        Long currentCounsellorPersonId =
                currentUserService
                        .getCurrentPersonId();

        Lead lead =
                leadRepository
                        .findById(personId)
                        .orElseThrow(() ->
                                HttpException.forbidden(
                                        "Student is not assigned to this counsellor."
                                )
                        );

        // Same rule as the credentials list: the counsellor who created the
        // lead OR the counsellor it is currently assigned to. Bulk imported
        // leads are created by the importing Admin and only assigned to a
        // counsellor, so checking createdBy alone rejected them.
        boolean createdByCurrentCounsellor =
                lead.getCreatedBy() != null
                        && lead.getCreatedBy().getPersonId() != null
                        && lead.getCreatedBy()
                        .getPersonId()
                        .equals(currentCounsellorPersonId);

        boolean assignedToCurrentCounsellor =
                leadAssignmentRepository
                        .findByLead_PersonIdAndIsActiveTrue(personId)
                        .map(assignment ->
                                assignment.getEmployee() != null
                                        && currentCounsellorPersonId.equals(
                                        assignment.getEmployee().getPersonId()
                                )
                        )
                        .orElse(false);

        if (!createdByCurrentCounsellor && !assignedToCurrentCounsellor) {

            throw HttpException.forbidden(
                    "Student is not assigned to this counsellor."
            );
        }

        if (Boolean.TRUE.equals(
                lead.getIsArchived()
        )) {

            throw HttpException.badRequest(
                    "Archived student applications cannot be reactivated."
            );
        }
    }
}