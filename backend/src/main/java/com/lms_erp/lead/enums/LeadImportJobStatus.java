package com.lms_erp.lead.enums;

/**
 * Lifecycle statuses used by lead_import_jobs.
 * Keep these values aligned with the database constraint and service transitions.
 */
public enum LeadImportJobStatus {
    UPLOADED,
    CLEANED,
    IMPORTED
}
