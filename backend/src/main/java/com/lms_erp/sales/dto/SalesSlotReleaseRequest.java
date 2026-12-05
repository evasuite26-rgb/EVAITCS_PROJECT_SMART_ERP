package com.lms_erp.sales.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
public record SalesSlotReleaseRequest(
        @NotBlank @Size(max=500)
        String reason
) {}
