
package com.lms_erp.sales.dto;

// Added by Shweta - 2026-10-30
public record SalesClientJobResponse(
        Long jobId,
        Long clientId,
        String externalJobId,
        String erpJobCode,
        String title,
        String description,
        String status
) {}
