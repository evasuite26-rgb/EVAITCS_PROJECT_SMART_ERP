package com.lms_erp.student.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class StudentCredentialResponse {

    private Long personId;

    private String studentName;

    private String username;

    private String temporaryPassword;

    private String invitationLink;

    // Added by Shweta
    private String applicationStage;

    // Added by Shweta
    private String invitationStatus;

    private LocalDateTime invitationExpiryTime;

    private Boolean invitationExpired;

    private Boolean canReactivate;

    private Boolean passwordConfigured;
}