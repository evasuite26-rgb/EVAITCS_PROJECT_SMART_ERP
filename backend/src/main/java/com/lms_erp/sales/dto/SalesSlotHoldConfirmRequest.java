package com.lms_erp.sales.dto;

import jakarta.validation.constraints.NotNull;

// Added by Shweta - 22 Oct 2026
public record SalesSlotHoldConfirmRequest(
        @NotNull Long coordinatorPersonId
) {
}