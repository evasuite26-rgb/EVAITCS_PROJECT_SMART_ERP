package com.lms_erp.common;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

// Added by Shweta - 2026-10-31
public final class UtcDateTime {

    private static final Clock UTC_CLOCK = Clock.systemUTC();

    private UtcDateTime() {
    }

    public static LocalDateTime now() {
        return LocalDateTime.now(UTC_CLOCK);
    }

    public static LocalDateTime fromZone(
            LocalDateTime localDateTime,
            ZoneId sourceZone
    ) {
        if (localDateTime == null) {
            return null;
        }

        return localDateTime
                .atZone(sourceZone)
                .withZoneSameInstant(ZoneOffset.UTC)
                .toLocalDateTime();
    }

    public static LocalDateTime toZone(
            LocalDateTime utcDateTime,
            ZoneId targetZone
    ) {
        if (utcDateTime == null) {
            return null;
        }

        return utcDateTime
                .atZone(ZoneOffset.UTC)
                .withZoneSameInstant(targetZone)
                .toLocalDateTime();
    }
}