package com.lms_erp.sales.dto;

import jakarta.validation.constraints.*;

public record SalesClientContactRequest(
        @NotNull
        Long clientId,

        @NotBlank
        @Size(max = 200)
        String name,

        @NotBlank
        @Email
        @Size(max = 254)
        String email,

        @Size(max = 30)
        String phone
) {}