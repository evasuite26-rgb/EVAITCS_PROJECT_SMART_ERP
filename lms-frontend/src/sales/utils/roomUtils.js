// Shared helpers for room availability (used by RoomSchedule + booking modal)

export const ROOM_TIME_ZONE = "UTC";

export const DAY_START = 0;
export const DAY_END = 24 * 60;

export const STEP = 15;
export const BUFFER = 15;        // minutes before and after an interview


// API response -> array (supports [..], {bookings}, {interviews}, {availability})
export const extractBookings = (response) => {
    const data = response?.data;
    const list = Array.isArray(data)
        ? data
        : data?.bookings || data?.interviews || data?.availability || data?.slots || [];

    return Array.isArray(list) ? list : [];
};
// Added by Shweta - 2026-11-06
// All scheduler API LocalDateTime values are UTC wall-clock values.
export const toMinutes = (value) => {
    if (!value) return null;

    const text = String(value).trim();

    // Time-only values are already UTC clock values.
    const timeMatch = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

    if (timeMatch) {
        const hour = Number(timeMatch[1]);
        const minute = Number(timeMatch[2]);

        if (hour > 23 || minute > 59) return null;
        return hour * 60 + minute;
    }

    // LocalDateTime from MySQL DATETIME: interpret as UTC, not browser local.
    const dateTimeMatch = text.match(
        /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/
    );

    if (dateTimeMatch) {
        const hour = Number(dateTimeMatch[2]);
        const minute = Number(dateTimeMatch[3]);

        if (hour > 23 || minute > 59) return null;
        return hour * 60 + minute;
    }

    // Explicit-offset timestamps are converted to UTC before extracting time.
    if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(text)) {
        const date = new Date(text);
        if (Number.isNaN(date.getTime())) return null;

        return date.getUTCHours() * 60 + date.getUTCMinutes();
    }

    return null;
};
// minutes -> "2:30 PM"
export const formatMinutes = (minutes) => {
    // 1440 is the end of the day: show it as 12:00 AM instead of 12:00 PM
    const h24 = Math.floor((minutes % DAY_END) / 60);
    const m = minutes % 60;
    const suffix = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

    return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
};


export const formatDuration = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;

    if (!h) return `${m} min`;
    if (!m) return `${h} hr`;
    return `${h} hr ${m} min`;
};


export const normalizeBooking = (booking) => {
    const start = toMinutes(
        booking.scheduledStart ?? booking.slotStart
    );

    if (start === null) return null;

    let end = toMinutes(
        booking.scheduledEnd ?? booking.slotEnd
    );

    if (end === null || end <= start) {
        end = start + (Number(booking.durationMinutes) || 60);
    }

    const reservedFrom =
        toMinutes(booking.roomReservedFrom) ?? start - BUFFER;

    const reservedUntil =
        toMinutes(booking.roomReservedUntil) ?? end + BUFFER;

    return {
        ...booking,
        start,
        end,
        reservedFrom,
        reservedUntil
    };
};


// Only in-person interviews occupy the shared room
export const normalizeRoomBookings = (response) =>
    extractBookings(response)
        .filter((b) => !b.interviewMode || b.interviewMode === "IN_PERSON")
        .filter((b) => !b.status || !["CANCELLED"].includes(String(b.status).toUpperCase()))
        .map(normalizeBooking)
        .filter(Boolean)
        .sort((a, b) => a.start - b.start);

        // Added by Shweta - Immediate room slot conflict validation
export const getRoomSlotConflict = (
    responseOrBookings,
    scheduledDate,
    scheduledTime,
    durationMinutes
) => {
    if (!scheduledDate || !scheduledTime || !durationMinutes) {
        return "";
    }

    const [hour, minute] = scheduledTime.split(":").map(Number);

    if (
        !Number.isInteger(hour) ||
        !Number.isInteger(minute) ||
        hour < 0 ||
        hour > 23 ||
        minute < 0 ||
        minute > 59
    ) {
        return "Select a valid interview start time.";
    }

    const start = hour * 60 + minute;
    const duration = Number(durationMinutes);

    if (!Number.isFinite(duration) || duration < 15) {
        return "Interview duration must be at least 15 minutes.";
    }

    const end = start + duration;

    if (end > DAY_END) {
        return "The interview cannot end after midnight. Select an earlier start time or shorter duration.";
    }

    const bookings = Array.isArray(responseOrBookings)
        ? responseOrBookings
        : normalizeRoomBookings(responseOrBookings);

    const requestedFrom = start - BUFFER;
    const requestedUntil = end + BUFFER;

    // The room must also be available during the 15-minute buffers.
    if (requestedFrom < DAY_START || requestedUntil > DAY_END) {
        return "The room is unavailable for the required 15-minute preparation/cleanup buffer at this time.";
    }

    const conflict = bookings.find((booking) => {
        const bookingDate = String(
            booking.scheduledStart || booking.slotStart || ""
        ).slice(0, 10);

        if (bookingDate && bookingDate !== scheduledDate) {
            return false;
        }

        return (
            requestedFrom < booking.reservedUntil &&
            requestedUntil > booking.reservedFrom
        );
    });

    if (conflict) {
        const name =
            conflict.clientCompanyName ||
            conflict.clientName ||
            conflict.clientCompany ||
            "another interview";

        return `This room slot conflicts with ${name}. Choose another time.`;
    }

    return "";
};

// Added by Shweta - Full-day room availability calculations
export const getFreeGaps = (bookings, minLength = 1) => {
    const gaps = [];
    let cursor = DAY_START;

    [...bookings]
        .sort((a, b) => a.reservedFrom - b.reservedFrom)
        .forEach((booking) => {
            const from = Math.max(
                DAY_START,
                Math.min(DAY_END, booking.reservedFrom)
            );

            const until = Math.max(
                DAY_START,
                Math.min(DAY_END, booking.reservedUntil)
            );

            if (from > cursor && from - cursor >= minLength) {
                gaps.push({ from: cursor, to: from });
            }

            cursor = Math.max(cursor, until);
        });

    if (DAY_END - cursor >= minLength) {
        gaps.push({ from: cursor, to: DAY_END });
    }

    return gaps;
};

export const getReservedMinutes = (bookings) => {
    const ranges = [...bookings]
        .map((booking) => ({
            from: Math.max(DAY_START, booking.reservedFrom),
            to: Math.min(DAY_END, booking.reservedUntil)
        }))
        .filter((range) => range.to > range.from)
        .sort((a, b) => a.from - b.from);

    let total = 0;
    let cursor = DAY_START;

    ranges.forEach(({ from, to }) => {
        const effectiveFrom = Math.max(from, cursor);

        if (to > effectiveFrom) {
            total += to - effectiveFrom;
            cursor = to;
        }
    });

    return total;
};

// All valid interview start times (every 15 min) for a given duration
export const getValidStarts = (bookings, duration, { minStart = 0 } = {}) => {
    const starts = [];

    for (let t = DAY_START + BUFFER; t <= DAY_END; t += STEP) {
        if (t < minStart) continue;

        const roomFrom = t - BUFFER;
        const roomUntil = t + duration + BUFFER;

        if (roomFrom < DAY_START || roomUntil > DAY_END) continue;

        const clash = bookings.some(
            (b) => roomFrom < b.reservedUntil && roomUntil > b.reservedFrom
        );

        if (!clash) starts.push(t);
    }

    return starts;
};
// Added by Shweta - 2026-10-31
// Backend DATETIME values represent UTC wall-clock time.
export const formatInRoomTimeZone = (value) => {
    if (!value) return "";

    const text = String(value).trim();
    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const date = new Date(
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized)
            ? normalized
            : `${normalized}Z`
    );

    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZoneName: "short"
    }).format(date);
};

export const getRoomDateParts = (value = new Date()) => {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: ROOM_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(value);

    const result = Object.fromEntries(
        parts.map(({ type, value: partValue }) => [type, partValue])
    );

    return {
        year: Number(result.year),
        month: Number(result.month),
        day: Number(result.day)
    };
};



// ---------------------------------------------------------------------------
// Room-time helpers (the room is in US Eastern time, the user may not be)
// ---------------------------------------------------------------------------
const pad2 = (n) => String(n).padStart(2, "0");
// Added by Shweta - 2026-11-06
// Scheduler "today" and current time are always UTC.
export const getRoomNow = (value = new Date()) => {
    return {
        dateKey: [
            value.getUTCFullYear(),
            pad2(value.getUTCMonth() + 1),
            pad2(value.getUTCDate())
        ].join("-"),
        minutes: value.getUTCHours() * 60 + value.getUTCMinutes()
    };
};
// "2026-10-12" + 1 -> "2026-10-13" (pure calendar maths, no timezone involved)
export const shiftDateKey = (dateKey, days) => {
    const [y, m, d] = dateKey.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + days));
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
};

// Add minutes to a room wall-clock date/time. Returns { date, time, minutes }.
export const addMinutesToRoomTime = (dateKey, time, minutesToAdd) => {
    const [h, m] = time.split(":").map(Number);
    const total = h * 60 + m + Number(minutesToAdd);
    const dayOffset = Math.floor(total / DAY_END);
    const inDay = ((total % DAY_END) + DAY_END) % DAY_END;

    return {
        date: shiftDateKey(dateKey, dayOffset),
        time: `${pad2(Math.floor(inDay / 60))}:${pad2(inDay % 60)}`,
        minutes: inDay
    };
};

// true when the room wall-clock date/time has already passed
export const isPastRoomTime = (dateKey, time) => {
    const now = getRoomNow();
    const [h, m] = time.split(":").map(Number);
    if (dateKey < now.dateKey) return true;
    if (dateKey > now.dateKey) return false;
    return h * 60 + m <= now.minutes;
};

// The backend sends `clientName`; older payloads used `clientCompanyName`.
export const getCompanyName = (item) =>
    item?.clientName || item?.clientCompanyName || item?.clientCompany || "";
