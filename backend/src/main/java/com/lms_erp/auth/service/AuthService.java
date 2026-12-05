package com.lms_erp.auth.service;

import com.lms_erp.auth.dto.AuthResponse;
import com.lms_erp.auth.dto.LoginRequest;
import com.lms_erp.auth.dto.RegisterRequest;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.person.entity.*;
import com.lms_erp.person.repository.*;
import com.lms_erp.security.CustomUserDetailsService;
import com.lms_erp.security.JwtUtil;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.invitation.ApplicationInvitationToken;
import com.lms_erp.student.invitation.InvitationTokenService;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.user.entity.Role;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.entity.UserRole;
import com.lms_erp.user.repository.RoleRepository;
import com.lms_erp.user.repository.UserRepository;
import com.lms_erp.user.repository.UserRoleRepository;
import jakarta.servlet.http.HttpServletRequest;
import com.lms_erp.auth.service.UserSessionService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AuthService {

    // =====================================
    // REPOSITORIES
    // =====================================

    private final PersonRepository personRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final PersonContactRepository personContactRepository;
    private final ContactTypeMasterRepository contactTypeRepository;
    private final PersonTypeRepository personTypeRepository;
    private final PersonTypeMapRepository personTypeMapRepository;
    private final EmployeeRepository employeeRepository;

    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    private final CustomUserDetailsService customUserDetailsService;
    private final StudentApplicationRepository studentApplicationRepository;
    private final InvitationTokenService invitationTokenService;
    private final UserSessionService userSessionService;
    // =====================================
    // REGISTER
    // =====================================
    public AuthResponse register(RegisterRequest req) {

        // =====================================================
        // EMAIL ALREADY EXISTS
        // =====================================================

        if (personContactRepository.existsByContactValue(req.getEmail())) {
            throw HttpException.conflict(
                    "An account with this email already exists. Please login or use another email."
            );
        }

        // =====================================================
        // PASSWORD VALIDATION
        // =====================================================

        if (req.getPassword() == null || req.getPassword().isBlank()) {
            throw HttpException.badRequest("Password is required");
        }

        if (req.getConfirmPassword() == null || req.getConfirmPassword().isBlank()) {
            throw HttpException.badRequest("Confirm Password is required");
        }

        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw HttpException.badRequest("Passwords do not match");
        }

        if (req.getPassword().length() < 8) {
            throw HttpException.badRequest("Password must be at least 8 characters");
        }

        // =====================================================
        // CREATE PERSON
        // =====================================================

        Person person = new Person();

        person.setFirstName(req.getFirstName());
        person.setMiddleName(req.getMiddleName());
        person.setLastName(req.getLastName());

        personRepository.save(person);
        ContactTypeMaster emailType = contactTypeRepository
                .findByContactTypeName("PRIMARY_EMAIL")
                .orElseThrow(() ->
                        new RuntimeException("EMAIL contact type not found"));

        PersonContact emailContact = new PersonContact();

        emailContact.setPerson(person);
        emailContact.setContactType(emailType);
        emailContact.setContactValue(req.getEmail());
        emailContact.setIsPrimary(true);

        personContactRepository.save(emailContact);

        if (req.getPhone() != null && !req.getPhone().isBlank()) {

            ContactTypeMaster phoneType = contactTypeRepository
                    .findByContactTypeName("PRIMARY_PHONE")
                    .orElseThrow(() ->
                            new RuntimeException("PHONE contact type not found"));

            PersonContact phoneContact = new PersonContact();

            phoneContact.setPerson(person);
            phoneContact.setContactType(phoneType);
            phoneContact.setContactValue(req.getPhone());
            phoneContact.setIsPrimary(true);

            personContactRepository.save(phoneContact);
        }

        // =====================================================
        // PERSON TYPE
        // =====================================================

        PersonType personType =
                personTypeRepository
                        .findByTypeName("CANDIDATE")
                        .orElseThrow(() ->
                                HttpException.notFound("Person type not found")
                        );

        // =====================================================
        // MAP PERSON TYPE
        // =====================================================

        PersonTypeMap map = new PersonTypeMap();

        map.setPerson(person);
        map.setPersonType(personType);

        personTypeMapRepository.save(map);

        // =====================================================
        // CREATE USER
        // =====================================================

        User user = new User();

        user.setUsername(req.getEmail());

        // Store BCrypt Password
        user.setPassword(
                passwordEncoder.encode(req.getPassword())
        );

        user.setPerson(person);

        user.setFailedAttempts(0);
        user.setIsLocked(false);
        user.setIsActive(true);
        user.setLastLogin(null);

        user.setMustChangePassword(false);

        user.setPasswordChangedAt(UtcDateTime.now());

        userRepository.save(user);

        // =====================================================
        // DEFAULT ROLE
        // =====================================================

        Role role = roleRepository
                .findByRoleName("CANDIDATE")
                .orElseThrow(() ->
                        HttpException.notFound("Candidate role not found")
                );

        // =====================================================
        // USER ROLE
        // =====================================================

        UserRole userRole = new UserRole();

        userRole.setUser(user);
        userRole.setRole(role);

        userRoleRepository.save(userRole);

        // =====================================================
        // RESPONSE
        // =====================================================

        return AuthResponse.builder()
                .message("Registered Successfully")
                .role(role.getRoleName())
                .build();
    }

    // =====================================
    // LOGIN
    // =====================================

    public AuthResponse login(LoginRequest req, HttpServletRequest request) {

        // =====================================
        // FIND USER
        // =====================================

        User user =
                userRepository
                        .findByUsernameIgnoreCase(
                                req.getEmail() == null ? "" : req.getEmail().trim()
                        )
                        .orElseThrow(() ->
                                new BadCredentialsException(
                                        "Invalid email or password"
                                )
                        );

        // =====================================
        // ACCOUNT LOCK CHECK
        // =====================================

        if (Boolean.TRUE.equals(user.getIsLocked())) {
            throw HttpException.unauthorized(
                    "Account Locked. Please contact Administrator."
            );
        }

        // =====================================
        // PASSWORD CHECK
        // =====================================

        String storedPassword = user.getPassword();

        // All active accounts must store BCrypt hashes. Plaintext fallback is
        // intentionally disabled so the database is never treated as a source
        // of readable authentication passwords.
        boolean passwordCorrect = storedPassword != null
                && passwordEncoder.matches(req.getPassword(), storedPassword);

        if (!passwordCorrect) {

            Integer attempts =
                    user.getFailedAttempts() == null
                            ? 0
                            : user.getFailedAttempts();

            attempts++;

            user.setFailedAttempts(attempts);

            if (attempts >= 3) {

                user.setIsLocked(true);

                userRepository.save(user);

                throw HttpException.unauthorized(
                        "Account Locked. Please contact Administrator."
                );
            }

            userRepository.save(user);

            throw new BadCredentialsException(
                    "Invalid email or password"
            );
        }

        // =====================================
        // RESET FAILED ATTEMPTS
        // =====================================

        user.setFailedAttempts(0);

        user.setIsLocked(false);

        user.setLastLogin(UtcDateTime.now());

        userRepository.save(user);

        // =====================================
        // USER ROLE
        // =====================================

        List<UserRole> userRoles =
                userRoleRepository.findAllByUserUserId(user.getUserId());

        if (userRoles.isEmpty()) {
            throw new RuntimeException("No role assigned to user");
        }

        List<String> assignedRoles = userRoles.stream()
                .map(ur -> ur.getRole().getRoleName())
                .filter(java.util.Objects::nonNull)
                .map(r -> { String normalized = r.toUpperCase(Locale.ROOT); return ("SUPERADMIN".equals(normalized) || "SUPER_ADMIN".equals(normalized)) ? "SUPER_ADMIN" : normalized; })
                .distinct()
                .toList();
        boolean superAdmin = assignedRoles.contains("SUPER_ADMIN");
        if (assignedRoles.size() > 1 && !superAdmin) {
            throw new RuntimeException(
                    "User has multiple roles configured. Please contact Administrator."
            );
        }
        String roleName = superAdmin ? "SUPER_ADMIN" : assignedRoles.get(0);

        // =====================================
        // MUST CHANGE PASSWORD WITHOUT INVITATION
        // =====================================

        if ("LEAD".equalsIgnoreCase(roleName)
                && Boolean.TRUE.equals(user.getMustChangePassword())
                && (req.getInvitationToken() == null
                || req.getInvitationToken().isBlank())) {

            throw HttpException.forbidden(
                    "Password must be changed through the invitation link."
            );
        }

        // =====================================
        // INVITATION SECURITY
        // =====================================

        if (req.getInvitationToken() != null
                && !req.getInvitationToken().isBlank()) {

            if (!"LEAD".equalsIgnoreCase(roleName)) {
                throw HttpException.forbidden(
                        "Only Lead can login using an invitation link."
                );
            }

            ApplicationInvitationToken invitationToken =
                    invitationTokenService.validateToken(
                            req.getInvitationToken()
                    );

            StudentApplication invitedApplication =
                    invitationToken.getStudentApplication();

            StudentApplication loginApplication =
                    studentApplicationRepository
                            .findByPerson(user.getPerson())
                            .orElseThrow(() ->
                                    HttpException.forbidden(
                                            "This invitation does not belong to this account."
                                    ));

            if (!java.util.Objects.equals(
                    invitedApplication.getPersonId(),
                    loginApplication.getPersonId())) {

                throw HttpException.forbidden(
                        "This invitation does not belong to this account."
                );
            }
        }

        // =====================================
        // CREATE SERVER-SIDE SESSION
        // Added by Shweta - 2026-11-12
        // =====================================

        UserDetails userDetails =
                customUserDetailsService
                        .loadUserByUsername(
                                user.getUsername()
                        );

        String sessionUuid =
                userSessionService.createSession(user, request);

        // =====================================
        // GENERATE JWT WITH SESSION UUID
        // Added by Shweta - 2026-11-12
        // =====================================

        String token =
                jwtUtil.generateToken(
                        userDetails,
                        null,
                        sessionUuid
                );

        // =====================================
// PERSON ID
// =====================================

        Long personId = user.getPerson().getPersonId();

        String designation = null;

        if (personId != null) {
            designation = employeeRepository
                    .findByPersonIdWithDetails(personId)
                    .map(employee -> employee.getDesignation() != null
                            ? employee.getDesignation().getDesignationName()
                            : null)
                    .orElse(null);
        }
        // =====================================
        // RESPONSE
        // =====================================
        return AuthResponse.builder()

                .message(
                        "Login Success"
                )

                .token(
                        token
                )

                .role(
                        roleName
                )
                // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD handled same as COUNSELLOR
                .roles(superAdmin ? List.of("ADMIN", "COUNSELLOR", "EMPLOYEE", "TRAINER", "EXTERNAL_TRAINER", "LEAD", "STUDENT", "CANDIDATE", "TEAMLEAD", "TEAMSALES", "COUNSELLOR_TEAM_LEAD", "SUPER_ADMIN") : assignedRoles)

                .designation(designation)

                .userId(
                        user.getUserId()
                )


                .personId(personId)

                .firstName(user.getPerson().getFirstName())
                .lastName(user.getPerson().getLastName())
                .fullName(
                        user.getPerson().getFirstName() + " " +
                                user.getPerson().getLastName()
                )
                .mustChangePassword(user.getMustChangePassword())
                .build();
    }


    public AuthResponse selectRole(String requestedRole, String sessionUuid) {
        if (requestedRole == null || requestedRole.isBlank()) {
            throw HttpException.badRequest("A dashboard role is required.");
        }
        String role = requestedRole.trim().toUpperCase(Locale.ROOT);
        // Super Admin is a one-time setup account: only Admin and Counsellor dashboards.
        Set<String> allowed = Set.of("ADMIN", "COUNSELLOR");
        if (!allowed.contains(role)) {
            throw HttpException.badRequest("Unsupported dashboard role.");
        }
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (!(principal instanceof UserDetails details)) {
            throw HttpException.unauthorized("Please log in again.");
        }
        User user = userRepository.findByUsername(details.getUsername())
                .orElseThrow(() -> HttpException.unauthorized("User not found."));
        List<String> actualRoles = userRoleRepository.findAllByUserUserId(user.getUserId()).stream()
                .map(ur -> ur.getRole().getRoleName())
                .filter(java.util.Objects::nonNull)
                .map(r -> { String normalized = r.toUpperCase(Locale.ROOT); return ("SUPERADMIN".equals(normalized) || "SUPER_ADMIN".equals(normalized)) ? "SUPER_ADMIN" : normalized; }).toList();
        if (!actualRoles.contains("SUPER_ADMIN")) {
            throw HttpException.forbidden("Only Super Admin can select the Admin or Counsellor setup dashboard.");
        }
        if (sessionUuid == null || sessionUuid.isBlank()) {
            throw HttpException.unauthorized("Your session is invalid. Please log in again.");
        }

        String token = jwtUtil.generateToken(details, role, sessionUuid);
        return AuthResponse.builder().message("Dashboard role selected")
                .token(token).role(role).roles(List.copyOf(allowed)).userId(user.getUserId())
                .personId(user.getPerson() == null ? null : user.getPerson().getPersonId())
                .firstName(user.getPerson() == null ? "" : user.getPerson().getFirstName())
                .lastName(user.getPerson() == null ? "" : user.getPerson().getLastName())
                .fullName(user.getPerson() == null ? "" : (user.getPerson().getFirstName() + " " + user.getPerson().getLastName()).trim())
                .mustChangePassword(Boolean.TRUE.equals(user.getMustChangePassword())).build();
    }

    public AuthResponse getCurrentUser() {

        // =====================================================
        // GET AUTHENTICATED USER
        // =====================================================

        UserDetails userDetails =
                (UserDetails) SecurityContextHolder
                        .getContext()
                        .getAuthentication()
                        .getPrincipal();

        User user =
                userRepository
                        .findByUsername(userDetails.getUsername())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "User not found"
                                )
                        );


        // =====================================================
        // GET USER ROLE
        // =====================================================

        List<UserRole> userRoles =
                userRoleRepository.findAllByUserUserId(
                        user.getUserId()
                );

        List<String> persistedRoles = userRoles.stream()
                .map(ur -> ur.getRole().getRoleName())
                .filter(java.util.Objects::nonNull)
                .map(r -> { String normalized = r.toUpperCase(Locale.ROOT); return ("SUPERADMIN".equals(normalized) || "SUPER_ADMIN".equals(normalized)) ? "SUPER_ADMIN" : normalized; })
                .toList();
        boolean superAdmin = persistedRoles.contains("SUPER_ADMIN");
        List<String> authenticatedRoles = SecurityContextHolder.getContext()
                .getAuthentication()
                .getAuthorities().stream()
                .map(a -> a.getAuthority())
                .filter(a -> a != null && a.startsWith("ROLE_"))
                .map(a -> a.substring(5).toUpperCase(Locale.ROOT))
                .toList();

        String role;
        if (superAdmin) {
            // With a normal login token the filter preserves ROLE_SUPER_ADMIN.
            // With a selected-dashboard token it replaces all authorities with
            // exactly ROLE_<activeRole>. This makes /auth/me deterministic even
            // if the database account has additional legacy role assignments.
            if (authenticatedRoles.contains("SUPER_ADMIN")) {
                role = "SUPER_ADMIN";
            } else {
                role = authenticatedRoles.stream().findFirst().orElse("SUPER_ADMIN");
            }
        } else {
            role = authenticatedRoles.stream()
                    .findFirst()
                    .orElseGet(() -> persistedRoles.isEmpty() ? null : persistedRoles.get(0));
        }


        // =====================================================
        // PERSON ID
        // =====================================================

        Long personId =
                user.getPerson() != null
                        ? user.getPerson().getPersonId()
                        : null;


        String designation = null;

        if (personId != null) {
            designation = employeeRepository
                    .findByPersonIdWithDetails(personId)
                    .map(employee -> employee.getDesignation() != null
                            ? employee.getDesignation().getDesignationName()
                            : null)
                    .orElse(null);
        }

        // =====================================================
        // FULL NAME
        // =====================================================

        String firstName =
                user.getPerson() != null
                        ? user.getPerson().getFirstName()
                        : "";

        String lastName =
                user.getPerson() != null
                        ? user.getPerson().getLastName()
                        : "";

        String fullName =
                (firstName + " " + lastName).trim();


        // =====================================================
        // RESPONSE
        // =====================================================

        return AuthResponse.builder()

                .message("Current User")

                .userId(
                        user.getUserId()
                )

                .personId(
                        personId
                )

                .designation(designation)

                .role(
                        role
                )
                // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD handled same as COUNSELLOR
                .roles(persistedRoles.contains("SUPER_ADMIN") ? List.of("ADMIN", "COUNSELLOR", "EMPLOYEE", "TRAINER", "EXTERNAL_TRAINER", "LEAD", "STUDENT", "CANDIDATE", "TEAMLEAD", "TEAMSALES", "COUNSELLOR_TEAM_LEAD", "SUPER_ADMIN") : persistedRoles)

                .firstName(
                        firstName
                )

                .lastName(
                        lastName
                )

                .fullName(
                        fullName
                )

                // =============================================
                // IMPORTANT
                // =============================================

                .mustChangePassword(
                        Boolean.TRUE.equals(
                                user.getMustChangePassword()
                        )
                )

                .build();
    }
}