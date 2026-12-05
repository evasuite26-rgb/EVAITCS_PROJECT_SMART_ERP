package com.lms_erp.sales.dto;

// Added by Shweta - Sales dashboard interview counts
public record SalesInterviewRoundCount(
        long recruiterCallCount,
        long assessmentCount,
        long technicalCount,
        long managerialCount,
        long hrCount,
        long finalCount
) {

    public static SalesInterviewRoundCount empty() {
        return new SalesInterviewRoundCount(
                0L,
                0L,
                0L,
                0L,
                0L,
                0L
        );
    }
}