package com.lms_erp.auth.dto;

import lombok.*;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthResponse {

    private String message;

    private String token;

    private String role;

    private List<String> roles;

    private Long userId;

    private String firstName;

    private String lastName;

    private String fullName;

    private Boolean mustChangePassword;

    private Long personId;
    private String designation;
}
