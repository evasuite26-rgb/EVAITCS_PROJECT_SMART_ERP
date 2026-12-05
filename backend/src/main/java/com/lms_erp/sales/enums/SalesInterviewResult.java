
package com.lms_erp.sales.enums;

// Added by Shweta - 2026-10-24
public enum SalesInterviewResult {

    PENDING,

    // Current interview cleared; eligible for next round
    NEXT_ROUND_RECOMMENDED,

    // Confirmed offer received; candidate selected
    SELECTED,

    // Rejected for current company/job opportunity
    REJECTED,

    // Client has temporarily paused the position
    POSITION_ON_HOLD,

    // Same interview round must be rescheduled
    INTERVIEW_RESCHEDULED,

    // Interviewer did not attend
    INTERVIEWER_NO_SHOW,

    // Candidate did not attend
    CANDIDATE_NO_SHOW,

    // Legacy values retained for backward compatibility
    PASSED,
    FAILED,
    HOLD_THIS_POSITION,
    WAIT_FOR_2_WEEKS,
    OTHER
}
