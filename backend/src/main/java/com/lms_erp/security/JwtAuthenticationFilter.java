package com.lms_erp.security;

import com.lms_erp.auth.service.UserSessionService;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final CustomUserDetailsService customUserDetailsService;
    private final UserSessionService userSessionService;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.endsWith("/auth/login") || path.endsWith("/auth/register");
    }
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader = request.getHeader(SecurityConstants.AUTH_HEADER);

        if (authHeader == null
                || !authHeader.startsWith(SecurityConstants.TOKEN_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }

        String jwt = authHeader.substring(
                SecurityConstants.TOKEN_PREFIX.length()
        );

        try {
            String username = jwtUtil.extractUsername(jwt);
            String sessionUuid = jwtUtil.extractSessionUuid(jwt);

            if (sessionUuid == null
                    || !userSessionService.isSessionActive(sessionUuid, request)) {
                SecurityContextHolder.clearContext();
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json");
                response.getWriter().write(
                        "{\"code\":\"SESSION_EXPIRED\",\"message\":\"Your session has expired. Please log in again.\"}"
                );
                return;
            }

            UserDetails userDetails =
                    customUserDetailsService.loadUserByUsername(username);

            if (!jwtUtil.validateToken(jwt, userDetails)) {
                SecurityContextHolder.clearContext();
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }

            List<GrantedAuthority> authorities =
                    new ArrayList<>(userDetails.getAuthorities());

            String activeRole = jwtUtil.extractClaims(jwt)
                    .get("activeRole", String.class);

            boolean isSuperAdmin = authorities.stream().anyMatch(a ->
                    "ROLE_SUPER_ADMIN".equalsIgnoreCase(a.getAuthority())
            );

            if (isSuperAdmin && activeRole != null
                    && !activeRole.isBlank()
                    && !"SUPER_ADMIN".equalsIgnoreCase(activeRole)) {

                authorities.removeIf(a ->
                        a.getAuthority() != null
                                && a.getAuthority().startsWith("ROLE_")
                );

                authorities.add(new SimpleGrantedAuthority(
                        "ROLE_" + activeRole.trim().toUpperCase(Locale.ROOT)
                ));
            }

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            authorities
                    );

            authentication.setDetails(
                    new WebAuthenticationDetailsSource().buildDetails(request)
            );

            request.setAttribute("AUTH_SESSION_UUID", sessionUuid);

            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

        } catch (JwtException | IllegalArgumentException ex) {
            SecurityContextHolder.clearContext();
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        } catch (Exception ex) {
            logger.warn("JWT filter error: " + ex.getMessage(), ex);
            SecurityContextHolder.clearContext();
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }

        filterChain.doFilter(request, response);
    }
}