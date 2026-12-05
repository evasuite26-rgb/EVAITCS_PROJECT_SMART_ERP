package com.lms_erp.lead.enums;

/**
 * Lifecycle states persisted by reminder_schedule.reminder_status.
 * Keep these values aligned with the database CHECK constraint.
 */
public enum ReminderStatus {
    PENDING,
    MISSED,
    COMPLETED,
    ADMIN_RESOLVED
}
