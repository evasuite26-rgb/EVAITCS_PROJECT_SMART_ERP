package com.lms_erp.batch.constants;

import java.util.Set;

public class BatchConstants {

    public static final int DEFAULT_MAX_STUDENTS = 12;

    private BatchConstants() {
    }

    public static final Set<Integer> ASSESSMENT_WEEKS =
            Set.of(3, 5, 7, 9, 11, 12);

    public static final int DAYS_IN_WEEK = 7;

    /**
     * Assessment becomes visible on Day 5 of the milestone week.
     * Day 1 is the first day of that week, therefore Day 5 is +4 days.
     */
    public static final int ASSESSMENT_START_DAY_OFFSET = 4;

    // Kept for compatibility with existing batch scheduling code.
    public static final int MID_WEEK_DAY = 3;
}