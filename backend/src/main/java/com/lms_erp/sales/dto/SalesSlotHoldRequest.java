package com.lms_erp.sales.dto;
import com.lms_erp.sales.enums.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
public record SalesSlotHoldRequest(@NotNull
                                   Long studentPersonId,
                                   @NotNull Long clientId,
                                   Long contactId,
                                   Long clientJobId,
                                   @NotNull SalesInterviewRoundType roundType,
                                   @NotNull SalesInterviewMode interviewMode,
                                   @NotNull LocalDateTime slotStart,
                                   @NotNull LocalDateTime slotEnd,
                                   LocalDateTime responseDueAt,@Size(max=500)
                                   String reason,
                                   @NotBlank
                                   @Size(max = 64)
                                   String timeZone) {}
