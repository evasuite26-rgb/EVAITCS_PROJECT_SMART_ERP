
package com.lms_erp.sales.enums;

// Added by Shweta - 2026-10-24
public enum SalesAssignmentLifecyclePhase {

    INITIAL_90(90),

    RESHUFFLED_60(60),

    ADMIN_RESTART_150(150);

    private final int durationDays;

    SalesAssignmentLifecyclePhase(int durationDays) {
        this.durationDays = durationDays;
    }

    public int getDurationDays() {
        return durationDays;
    }
}
