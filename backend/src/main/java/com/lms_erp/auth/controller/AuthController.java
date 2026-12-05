
package com.lms_erp.auth.controller;

import com.lms_erp.auth.dto.AuthResponse;
import com.lms_erp.auth.dto.LoginRequest;
import com.lms_erp.auth.dto.RegisterRequest;
import com.lms_erp.auth.service.AuthService;
import com.lms_erp.auth.service.UserSessionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserSessionService userSessionService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @RequestBody RegisterRequest req
    ) {
        return ResponseEntity.ok(authService.register(req));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest request
    ) {
        try {
            return ResponseEntity.ok(authService.login(req, request));
        } catch (BadCredentialsException ex) {
            userSessionService.recordFailedLogin(
                    req.getEmail(),
                    request,
                    "INVALID_CREDENTIALS"
            );
            throw ex;
        }
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/select-role")
    public ResponseEntity<AuthResponse> selectRole(
            @RequestBody Map<String, String> requestBody,
            HttpServletRequest request
    ) {
        String sessionUuid =
                (String) request.getAttribute("AUTH_SESSION_UUID");

        return ResponseEntity.ok(
                authService.selectRole(
                        requestBody.get("role"),
                        sessionUuid
                )
        );
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request) {

        String sessionUuid =
                (String) request.getAttribute("AUTH_SESSION_UUID");

        userSessionService.logout(sessionUuid, request);

        return ResponseEntity.ok(
                Map.of("message", "Logged out successfully")
        );
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/session/heartbeat")
    public ResponseEntity<?> heartbeat(HttpServletRequest request) {

        String sessionUuid =
                (String) request.getAttribute("AUTH_SESSION_UUID");

        boolean active =
                userSessionService.heartbeat(sessionUuid, request);

        if (!active) {
            return ResponseEntity.status(401).body(
                    Map.of(
                            "code", "SESSION_EXPIRED",
                            "message", "Your session has expired."
                    )
            );
        }

        return ResponseEntity.ok(
                Map.of("active", true)
        );
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        return ResponseEntity.ok(authService.getCurrentUser());
    }
}
