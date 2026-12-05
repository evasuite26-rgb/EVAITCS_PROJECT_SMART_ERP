package com.lms_erp.sales.dto;
import jakarta.validation.constraints.*;
public record SalesClientJobRequest(@NotNull Long clientId,@Size(max=100) String externalJobId,@NotBlank @Size(max=255) String title,String description) {}
