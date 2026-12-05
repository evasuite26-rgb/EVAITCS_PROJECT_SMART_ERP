package com.lms_erp.lead.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Reversible authenticated encryption for the one-time temporary password
 * embedded in an employee-credentials notification.
 *
 * The key is derived with domain separation from a stable application secret.
 * A dedicated app.notification.encryption-secret can be configured; jwt.secret
 * is the backwards-compatible fallback.
 */
@Component
public class EmployeeCredentialCryptoService {

    private static final String PREFIX = "ENC:v1:";
    private static final int NONCE_LENGTH = 12;
    private static final int GCM_TAG_BITS = 128;
    private static final Pattern PASSWORD_LINE =
            Pattern.compile("(?m)(Temporary password:\\s*)([^\\r\\n]+)");

    private final SecretKeySpec key;
    private final SecureRandom secureRandom = new SecureRandom();

    public EmployeeCredentialCryptoService(
            @Value("${app.notification.encryption-secret:${jwt.secret}}")
            String masterSecret
    ) {
        if (masterSecret == null || masterSecret.isBlank()) {
            throw new IllegalStateException(
                    "A stable notification encryption secret or jwt.secret must be configured."
            );
        }

        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            byte[] keyBytes = sha256.digest(
                    ("EVATICS-EMPLOYEE-CREDENTIAL-NOTIFICATION-v1:" + masterSecret)
                            .getBytes(StandardCharsets.UTF_8)
            );
            this.key = new SecretKeySpec(keyBytes, "AES");
            Arrays.fill(keyBytes, (byte) 0);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to initialize credential encryption.", ex);
        }
    }

    public String encrypt(String plaintext) {
        if (plaintext == null) {
            throw new IllegalArgumentException("Temporary password is required.");
        }

        try {
            byte[] nonce = new byte[NONCE_LENGTH];
            secureRandom.nextBytes(nonce);

            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(
                    Cipher.ENCRYPT_MODE,
                    key,
                    new GCMParameterSpec(GCM_TAG_BITS, nonce)
            );
            byte[] encrypted = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));

            byte[] payload = new byte[nonce.length + encrypted.length];
            System.arraycopy(nonce, 0, payload, 0, nonce.length);
            System.arraycopy(encrypted, 0, payload, nonce.length, encrypted.length);

            return PREFIX + Base64.getEncoder().encodeToString(payload);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to encrypt employee temporary password.", ex);
        }
    }

    public String decrypt(String encryptedValue) {
        if (encryptedValue == null || !encryptedValue.startsWith(PREFIX)) {
            throw new IllegalArgumentException("Encrypted employee password is missing or invalid.");
        }

        try {
            byte[] payload = Base64.getDecoder().decode(
                    encryptedValue.substring(PREFIX.length())
            );
            if (payload.length <= NONCE_LENGTH) {
                throw new IllegalArgumentException("Encrypted employee password payload is invalid.");
            }

            byte[] nonce = Arrays.copyOfRange(payload, 0, NONCE_LENGTH);
            byte[] ciphertext = Arrays.copyOfRange(payload, NONCE_LENGTH, payload.length);

            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(
                    Cipher.DECRYPT_MODE,
                    key,
                    new GCMParameterSpec(GCM_TAG_BITS, nonce)
            );
            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Unable to decrypt employee credentials. Check that the notification encryption secret has not changed.",
                    ex
            );
        }
    }

    public String encryptPasswordInMessage(String message) {
        if (message == null || message.isBlank()) {
            throw new IllegalArgumentException("Employee credential notification message is empty.");
        }

        Matcher matcher = PASSWORD_LINE.matcher(message);
        if (!matcher.find()) {
            throw new IllegalArgumentException(
                    "Employee credential notification does not contain a Temporary password line."
            );
        }

        String currentValue = matcher.group(2).trim();
        if (currentValue.startsWith(PREFIX)) {
            return message;
        }

        String replacement = matcher.group(1) + encrypt(currentValue);
        return matcher.replaceFirst(Matcher.quoteReplacement(replacement));
    }

    public String decryptPasswordInMessage(String message) {
        if (message == null || message.isBlank()) {
            return message;
        }

        Matcher matcher = PASSWORD_LINE.matcher(message);
        if (!matcher.find()) {
            return message;
        }

        String encryptedValue = matcher.group(2).trim();
        if (!encryptedValue.startsWith(PREFIX)) {
            // Never return legacy plaintext credentials from the API.
            throw new IllegalStateException(
                    "Legacy employee credential notification has not been encrypted yet."
            );
        }

        String replacement = matcher.group(1) + decrypt(encryptedValue);
        return matcher.replaceFirst(Matcher.quoteReplacement(replacement));
    }
}
