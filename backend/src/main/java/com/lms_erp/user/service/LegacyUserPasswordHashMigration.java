package com.lms_erp.user.service;

import com.lms_erp.lead.service.EmployeeCredentialCryptoService;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * One-time safety migration for legacy users whose users.password value is not
 * a BCrypt hash. New and existing authentication passwords are persisted only
 * as BCrypt. A legacy password is kept separately as AES-GCM ciphertext only
 * when the account still requires its initial password change.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class LegacyUserPasswordHashMigration implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmployeeCredentialCryptoService credentialCryptoService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int migrated = 0;

        for (User user : userRepository.findAll()) {
            String storedPassword = user.getPassword();
            if (storedPassword == null || storedPassword.isBlank()
                    || isBcryptHash(storedPassword)) {
                continue;
            }

            boolean stillTemporary = Boolean.TRUE.equals(user.getMustChangePassword())
                    || user.getPasswordChangedAt() == null;

            if (stillTemporary && user.getTemporaryPasswordEncrypted() == null) {
                user.setTemporaryPasswordEncrypted(
                        credentialCryptoService.encrypt(storedPassword)
                );
            }

            user.setPassword(passwordEncoder.encode(storedPassword));
            userRepository.save(user);
            migrated++;
        }

        if (migrated > 0) {
            log.info("Migrated {} legacy user password value(s) to BCrypt.", migrated);
        }
    }

    private boolean isBcryptHash(String value) {
        return value.startsWith("$2a$")
                || value.startsWith("$2b$")
                || value.startsWith("$2y$");
    }
}
