package com.lms_erp.sales.dto;

public record SalesClientContactResponse(
        Long contactId,
        Long clientId,
        String name,
        String email,
        String phone,
        Boolean active
) {}