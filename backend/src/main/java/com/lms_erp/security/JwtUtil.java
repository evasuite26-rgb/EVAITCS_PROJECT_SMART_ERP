package com.lms_erp.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtUtil {

    @Value("${jwt.secret}")
    private String secretKey;

    private SecretKey key;

    @PostConstruct
    public void init() {
        if (secretKey == null || secretKey.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "JWT secret must contain at least 32 bytes."
            );
        }

        key = Keys.hmacShaKeyFor(
                secretKey.getBytes(StandardCharsets.UTF_8)
        );
    }

    public String generateToken(UserDetails userDetails) {
        return generateToken(userDetails, null, null);
    }

    public String generateToken(UserDetails userDetails, String activeRole) {
        return generateToken(userDetails, activeRole, null);
    }

    // Added by Shweta - 2026-11-12
    public String generateToken(
            UserDetails userDetails,
            String activeRole,
            String sessionUuid
    ) {
        Date now = new Date();

        Date expiry = new Date(
                now.getTime() + SecurityConstants.EXPIRATION_TIME
        );

        var builder = Jwts.builder()
                .subject(userDetails.getUsername())
                .issuer(SecurityConstants.ISSUER)
                .issuedAt(now)
                .expiration(expiry);

        if (activeRole != null && !activeRole.isBlank()) {
            builder.claim("activeRole", activeRole);
        }

        if (sessionUuid != null && !sessionUuid.isBlank()) {
            builder.claim("sid", sessionUuid);
        }

        return builder.signWith(key).compact();
    }

    public String extractUsername(String token) {
        return extractClaims(token).getSubject();
    }

    public Claims extractClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String extractSessionUuid(String token) {
        return extractClaims(token).get("sid", String.class);
    }

    public boolean validateToken(String token, UserDetails userDetails) {
        try {
            String username = extractUsername(token);

            return username.equals(userDetails.getUsername())
                    && !isTokenExpired(token);
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    public boolean isTokenExpired(String token) {
        Date expiry = extractClaims(token).getExpiration();
        return expiry == null || expiry.before(new Date());
    }
}