package com.lms_erp.sales.dto;
import com.lms_erp.sales.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;

/** One hold request that protects up to 3 alternate slots. */
public record SalesSlotHoldBatchRequest(
        @NotNull Long studentPersonId,
        @NotNull Long clientId,
        Long contactId,
        Long clientJobId,
        @NotNull SalesInterviewRoundType roundType,
        @NotNull SalesInterviewMode interviewMode,
        @NotBlank @Size(max = 64) String timeZone,
        @NotEmpty @Size(max = 3) List<@Valid Slot> slots,
        LocalDateTime responseDueAt,
        @Size(max = 500) String reason) {

    public record Slot(@NotNull LocalDateTime slotStart, @NotNull LocalDateTime slotEnd) {}
}
