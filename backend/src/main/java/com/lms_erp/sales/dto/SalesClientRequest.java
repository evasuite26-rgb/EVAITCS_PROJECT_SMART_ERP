package com.lms_erp.sales.dto;
import jakarta.validation.constraints.*;
public record SalesClientRequest(@NotBlank @Size(max=255) String name,@Size(max=255) String location,@Size(max=500) String website) {}
