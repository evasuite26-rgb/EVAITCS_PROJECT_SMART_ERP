package com.lms_erp.user.entity;

import com.lms_erp.person.entity.Person;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userId;

    // One Person can have separate Student and Employee login accounts.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "person_id", nullable = false)
    private Person person;

    @Column(name = "username", nullable = false, unique = true, length = 255)
    private String username;

    // BCrypt hash used only for authentication. Never serialize it in API responses.
    @JsonIgnore
    private String password;

    // Reversible AES-GCM ciphertext used only to display the initial temporary
    // credential to authorized staff. Cleared after the first password change.
    @JsonIgnore
    @Column(name = "temporary_password_encrypted", length = 1024)
    private String temporaryPasswordEncrypted;

    @Column(name = "is_active")
    private Boolean isActive;

    @Column(name = "is_locked")
    private Boolean isLocked;

    @Column(name = "failed_attempts")
    private Integer failedAttempts;

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    @Column(name = "must_change_password")
    private Boolean mustChangePassword;

    @Column(name = "password_changed_at")
    private LocalDateTime passwordChangedAt;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
