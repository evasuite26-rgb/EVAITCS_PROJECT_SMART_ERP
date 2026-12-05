package com.lms_erp.security;

import com.lms_erp.user.entity.User;
import com.lms_erp.user.entity.UserRole;
import com.lms_erp.user.repository.UserRepository;
import com.lms_erp.user.repository.UserRoleRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Server-side enforcement of the mandatory first-login password change for
 * Employee accounts.
 *
 * While users.must_change_password is true, an Employee-side account can only
 * call the endpoints needed to change the password (and read its own profile /
 * log out). Every other API call is rejected with 403, so the change cannot be
 * skipped by calling the API directly.
 *
 * Student-side accounts (LEAD / STUDENT / CANDIDATE) are not affected: they
 * keep using their existing invitation-based password flow.
 */
@Component
@RequiredArgsConstructor
public class MustChangePasswordFilter extends OncePerRequestFilter {

    private static final Set<String> ALLOWED_PATHS = Set.of(
            "/auth/me",
            "/auth/logout",
            "/api/users/change-password"
    );

    private static final Set<String> STUDENT_SIDE_ROLES = Set.of(
            "LEAD",
            "STUDENT",
            "CANDIDATE"
    );

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        if (!requiresPasswordChange(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(
                "{\"code\":\"PASSWORD_CHANGE_REQUIRED\","
                        + "\"message\":\"You must change your temporary password before continuing.\"}"
        );
    }

    private boolean requiresPasswordChange(HttpServletRequest request) {

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return false;
        }

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof UserDetails details)) {
            return false;
        }

        String path = request.getRequestURI();
        String contextPath = request.getContextPath();
        if (contextPath != null && !contextPath.isEmpty() && path.startsWith(contextPath)) {
            path = path.substring(contextPath.length());
        }
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        if (ALLOWED_PATHS.contains(path)) {
            return false;
        }

        User user = userRepository
                .findByUsername(details.getUsername())
                .orElse(null);

        if (user == null || !Boolean.TRUE.equals(user.getMustChangePassword())) {
            return false;
        }

        List<UserRole> roles =
                userRoleRepository.findAllByUserUserId(user.getUserId());

        boolean studentSide = roles.stream()
                .map(userRole -> userRole.getRole() == null
                        ? null
                        : userRole.getRole().getRoleName())
                .filter(java.util.Objects::nonNull)
                .map(name -> name.trim().toUpperCase(Locale.ROOT))
                .anyMatch(STUDENT_SIDE_ROLES::contains);

        return !studentSide;
    }
}
