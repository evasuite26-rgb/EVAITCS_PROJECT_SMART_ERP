import { useCallback, useEffect, useMemo, useState } from "react";
import {
    getSchedulerCalendar,
    getActiveSchedulerHolds,
} from "../services/salesService";
import {
    BUFFER,
    DAY_END,
    getCompanyName,
    getRoomNow,
    normalizeBooking,
    shiftDateKey,
} from "../utils/roomUtils";
import "../styles/roomSchedule.css";
import { formatUtcDate } from "../../shared/utils/formatDate";
const TOTAL_DAYS = 7;
const PX_PER_MIN = 0.75;

const MODE_LABELS = {
    IN_PERSON: "In person",
    MS_TEAMS: "MS Teams",
    ZOOM: "Zoom",
    PHONE: "Phone"
};
const parseDate = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
};
// Added by Shweta - 2026-11-02
const fmt = (key, options) =>
    formatUtcDate(key, options);

const formatRange = (start, end) =>
    `${fmt(start, {
        day: "numeric",
        month: "short",
    })} – ${fmt(end, {
        day: "numeric",
        month: "short",
        year: "numeric",
    })}`;


const formatTime24 = (value) => {
    if (value == null || Number.isNaN(Number(value))) {
        return "—";
    }

    const minutes = Math.max(0, Math.min(DAY_END, Number(value)));

    // DAY_END represents midnight at the end of the day.
    if (minutes === DAY_END) {
        return "12 AM";
    }

    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const period = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;

    return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
};




const getList = (response) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) {
        return data;
    }

    return (
        data?.interviews ??
        data?.bookings ??
        data?.holds ??
        data?.content ??
        []
    );
};


const isRoomEvent = (event) => {
    if (event.eventType === "HOLD") {
        return true;
    }

    const mode = String(event.interviewMode || "")
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_");

    return mode === "IN_PERSON";
};


const normalizeInterviews = (response) =>
    getList(response)
        .filter(
            (item) =>
                String(item.status || "").toUpperCase() !== "CANCELLED"
        )
        .map((item) => {
            const normalized = normalizeBooking(item);

            if (!normalized) {
                return null;
            }

            return {
                ...item,
                ...normalized,
                eventType: "INTERVIEW",
                interviewMode: String(item.interviewMode || "OTHER")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_"),
                interviewId:
                    item.interviewId ??
                    item.salesInterviewId ??
                    item.id,
            };
        })
        .filter(Boolean);

const normalizeHolds = (response) =>
    getList(response)
        .filter(
            (item) =>
                String(
                    item.holdStatus ?? item.status ?? "ACTIVE"
                ).toUpperCase() === "ACTIVE"
        )
        .map((item) => {
            const normalized = normalizeBooking({
                ...item,
                scheduledStart: item.slotStart ?? item.scheduledStart,
                scheduledEnd: item.slotEnd ?? item.scheduledEnd,
                durationMinutes:
                    item.durationMinutes ??
                    item.slotDurationMinutes,
            });

            if (!normalized) {
                return null;
            }

            return {
                ...item,
                ...normalized,
                eventType: "HOLD",
                holdId:
                    item.holdId ??
                    item.salesInterviewSlotHoldId ??
                    item.id,
                holdStatus:
                    item.holdStatus ?? item.status ?? "ACTIVE",
                interviewMode: "IN_PERSON",
                studentName:
                    item.studentName ??
                    item.candidateName ??
                    item.personName,
                studentPersonId:
                    item.studentPersonId ??
                    item.candidatePersonId,
                companyName:
                    item.companyName ??
                    item.clientName ??
                    item.company,
                salesPersonName:
                    item.salesPersonName ??
                    item.salesEmployeeName ??
                    item.employeeName ??
                    item.createdByName,
            };
        })
        .filter(Boolean);

const dayOf = (event) =>
    String(
        event.scheduledStart ??
        event.slotStart ??
        ""
    ).slice(0, 10);

const eventTitle = (event) => {
    if (event.eventType === "HOLD") {
        return (
            event.studentName ||
            event.candidateName ||
            (event.holdId != null
                ? `Room hold #${event.holdId}`
                : "Room hold")
        );
    }

    return (
        event.studentName ||
        event.candidateName ||
        `Candidate ${event.studentPersonId ?? ""}`.trim()
    );
};

const eventKey = (event, day, index) =>
    `${event.eventType}-${
        event.interviewId ??
        event.salesInterviewId ??
        event.holdId ??
        `${day}-${event.studentPersonId}-${index}`
    }`;

function layoutDay(events) {
    const items = events
        .map((event) => {
            const room = isRoomEvent(event);

            return {
                ev: event,
                room,
                from: room ? event.reservedFrom : event.start,
                until: room ? event.reservedUntil : event.end,
            };
        })
        .sort((a, b) => a.from - b.from);

    let cluster = [];
    let clusterEnd = -1;

    const flush = () => {
        const lanes = [];

        cluster.forEach((item) => {
            let lane = lanes.findIndex(
                (end) => end <= item.from
            );

            if (lane < 0) {
                lane = lanes.length;
                lanes.push(0);
            }

            lanes[lane] = item.until;
            item.lane = lane;
        });

        cluster.forEach((item) => {
            item.lanes = lanes.length;
        });
    };

    items.forEach((item) => {
        if (item.from >= clusterEnd && cluster.length) {
            flush();
            cluster = [];
        }

        cluster.push(item);

        clusterEnd =
            cluster.length === 1
                ? item.until
                : Math.max(clusterEnd, item.until);
    });

    if (cluster.length) {
        flush();
    }

    return items;
}

function TimeBlock({ item, mine, hourFrom, onClick }) {
    const { ev, room, from, until, lane, lanes } = item;
    const hold = ev.eventType === "HOLD";
    const company = getCompanyName(ev);

    const visibleFrom = Math.max(from, hourFrom);
    const top = (visibleFrom - hourFrom) * PX_PER_MIN;
    const height = Math.max(
        22,
        (until - visibleFrom) * PX_PER_MIN
    );

    const coreTop = (ev.start - visibleFrom) * PX_PER_MIN;
    const coreHeight = Math.max(
        20,
        (ev.end - ev.start) * PX_PER_MIN
    );

    const mode = hold
        ? "Room hold"
        : MODE_LABELS[ev.interviewMode] || ev.interviewMode;

    return (
        <button
            type="button"
            className={`rsc-event${
                hold
                    ? " is-hold"
                    : mine
                      ? " is-mine"
                      : " is-team"
            }${room ? " has-room" : ""}`}
            style={{
                top,
                height,
                left: `calc(${(lane / lanes) * 100}% + 2px)`,
                width: `calc(${100 / lanes}% - 4px)`,
            }}
            onClick={onClick}
            title={[
                mode,
                eventTitle(ev),
                company,
                `${formatTime24(ev.start)} – ${formatTime24(ev.end)}`,
                hold ? `Status: ${ev.holdStatus || "ACTIVE"}` : "",
                ev.salesPersonName || ev.salesEmployeeName || "",
                room
                    ? `Room reserved ${formatTime24(
                          ev.reservedFrom
                      )} – ${formatTime24(
                          ev.reservedUntil
                      )}, including ${BUFFER}-minute buffers`
                    : "No room needed",
            ]
                .filter(Boolean)
                .join(" · ")}
            aria-label={`${eventTitle(ev)}, ${formatTime24(
                ev.start
            )} to ${formatTime24(ev.end)}, ${mode}`}
        >
            {room && <span className="rsc-event-buffer" />}

            <span
                className="rsc-event-core"
                style={
                    room
                        ? {
                              top: coreTop,
                              height: coreHeight,
                          }
                        : undefined
                }
            >
                <strong>{eventTitle(ev)}</strong>
                <small>
                    {formatTime24(ev.start)}–{formatTime24(ev.end)}
                </small>
                {company && <span>{company}</span>}
            </span>
        </button>
    );
}

function SalesRoomSchedule({ myStudentIds, refreshKey = 0 }) {
    const roomNow = getRoomNow();
    const today = roomNow.dateKey;

    const [startDate, setStartDate] = useState(today);
    const [selectedDate, setSelectedDate] = useState(today);
    const [interviews, setInterviews] = useState([]);
    const [holds, setHolds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const dates = useMemo(
        () =>
            Array.from(
                { length: TOTAL_DAYS },
                (_, index) => shiftDateKey(startDate, index)
            ),
        [startDate]
    );

    const rangeEnd = dates[TOTAL_DAYS - 1];

    const load = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [calendar, holdResult] = await Promise.allSettled([
                getSchedulerCalendar(startDate, rangeEnd,  "UTC"),
                getActiveSchedulerHolds(),
            ]);

            if (calendar.status === "rejected") {
                throw calendar.reason;
            }

            setInterviews(normalizeInterviews(calendar.value));

            if (holdResult.status === "fulfilled") {
                setHolds(normalizeHolds(holdResult.value));
            } else {
                setHolds([]);
                setError(
                    "Interviews loaded, but room holds could not be loaded. Refresh to check the latest holds."
                );
            }
        } catch (err) {
            console.error("Room schedule loading failed:", err);

            setError(
                err?.response?.data?.message ||
                    "Could not load the interview schedule. Please refresh."
            );

            setInterviews([]);
            setHolds([]);
        } finally {
            setLoading(false);
        }
    }, [startDate, rangeEnd]);

    useEffect(() => {
        load();
    }, [load, refreshKey]);

    useEffect(() => {
        if (!dates.includes(selectedDate)) {
            setSelectedDate(dates[0]);
        }
    }, [dates, selectedDate]);

    const isMine = useCallback(
        (event) =>
            myStudentIds?.has(String(event.studentPersonId)) ?? false,
        [myStudentIds]
    );

    const eventsByDay = useMemo(() => {
        const map = {};

        dates.forEach((date) => {
            map[date] = [];
        });

        [...interviews, ...holds].forEach((event) => {
            const date = dayOf(event);

            if (map[date]) {
                map[date].push(event);
            }
        });

        Object.values(map).forEach((list) => {
            list.sort((a, b) => a.start - b.start);
        });

        return map;
    }, [dates, interviews, holds]);

    const totalEvents = interviews.length + holds.length;
    const dayEvents = eventsByDay[selectedDate] || [];

    const layoutByDay = useMemo(() => {
        const map = {};

        dates.forEach((date) => {
            map[date] = layoutDay(eventsByDay[date] || []);
        });

        return map;
    }, [dates, eventsByDay]);

    const weeks = [dates];
    const weekRanges = useMemo(
        () =>
            weeks.map((week) => {
                let low = 8 * 60;
                let high = 18 * 60;

                week.forEach((date) => {
                    (eventsByDay[date] || []).forEach((event) => {
                        const from = isRoomEvent(event)
                            ? event.reservedFrom
                            : event.start;

                        const until = isRoomEvent(event)
                            ? event.reservedUntil
                            : event.end;

                        low = Math.min(
                            low,
                            Math.floor(from / 60) * 60
                        );

                        high = Math.max(
                            high,
                            Math.ceil(until / 60) * 60
                        );
                    });
                });

                return [
                    Math.max(0, low),
                    Math.min(DAY_END, high),
                ];
            }),
        [weeks, eventsByDay]
    );

    const goRange = (offset) => {
        setStartDate((current) => shiftDateKey(current, offset));
    };

    return (
        <div className="rsc">
         

            <div className="rsc-toolbar">
                <div className="rsc-nav">
                    <button
                        type="button"
                        className="rsc-btn rsc-icon-btn"
                        onClick={() => goRange(-TOTAL_DAYS)}
                        aria-label="Previous 7 days"
                        title="Previous 7 days"
                    >
                        ‹
                    </button>

                    <button
                        type="button"
                        className="rsc-btn rsc-icon-btn"
                        onClick={() => goRange(TOTAL_DAYS)}
                        aria-label="Next 7 days"
                        title="Next 7 days"
                    >
                        ›
                    </button>

                    <strong className="rsc-range">
                        {formatRange(startDate, rangeEnd)}
                    </strong>

                    <input
                        type="date"
                        className="rsc-date"
                        value={startDate}
                        onChange={(event) => {
                            if (event.target.value) {
                                setStartDate(event.target.value);
                            }
                        }}
                        aria-label="First day of schedule"
                    />

                    <button
                        type="button"
                        className="rsc-btn"
                        onClick={() => {
                            setStartDate(today);
                            setSelectedDate(today);
                        }}
                        disabled={startDate === today}
                    >
                        Today
                    </button>

                    <button
                        type="button"
                        className="rsc-btn rsc-btn-primary"
                        onClick={load}
                        disabled={loading}
                    >
                        {loading ? "Refreshing…" : "Refresh"}
                    </button>
                </div>

                <div className="rsc-legend">
                    <span>
                        <i className="mine" />
                        My candidates
                    </span>
                    <span>
                        <i className="team" />
                        Team interviews
                    </span>
                    <span>
                        <i className="hold" />
                        Room holds
                    </span>
                    <span>
                        <i className="buffer" />
                        15-min buffer
                    </span>
                </div>
            </div>

            {error && (
                <div className="rsc-error" role="alert">
                    <strong>Schedule notice</strong>
                    <span>{error}</span>
                </div>
            )}

            <div className={`rsc-calendar${loading ? " is-loading" : ""}`}>
                {weeks.map((week, weekIndex) => {
                    const [hourFrom, hourTo] = weekRanges[weekIndex];
                    const marks = [];

                    for (
                        let minute = hourFrom;
                        minute < hourTo;
                        minute += 60
                    ) {
                        marks.push(minute);
                    }

                    return (
                        <section
                            className="rsc-week"
                            key={weekIndex}
                            aria-label={`Week ${weekIndex + 1}`}
                        >
                            <div className="rsc-week-head">
                                <span className="rsc-axis-spacer">
                                    TIME
                                </span>

                                {week.map((day) => {
                                    const count = (eventsByDay[day] || []).length;

                                    const [year, month, dateNumber] = day.split("-").map(Number);

                                    const utcDate = new Date(
                                        Date.UTC(year, month - 1, dateNumber)
                                    );

                                    const weekday = new Intl.DateTimeFormat("en-US", {
                                        timeZone: "UTC",
                                        weekday: "short"
                                    }).format(utcDate);

                                    const monthName = new Intl.DateTimeFormat("en-US", {
                                        timeZone: "UTC",
                                        month: "short"
                                    }).format(utcDate);

                                    return (
                                        <button
                                            type="button"
                                            key={day}
                                            className={`rsc-day-head${
                                                day === today ? " is-today" : ""
                                            }${
                                                day === selectedDate ? " is-selected" : ""
                                            }${
                                                day < today ? " is-past" : ""
                                            }`}
                                            onClick={() => setSelectedDate(day)}
                                        >
                                            <span className="rsc-day-name">
                                                {weekday}
                                            </span>

                                            <span className="rsc-day-num">
                                                {dateNumber}
                                            </span>

                                            <span className="rsc-day-month">
                                                {monthName} {year}
                                            </span>

                                            {count > 0 && (
                                                <em className="rsc-day-count">
                                                    {count}
                                                </em>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <div
                                className="rsc-week-body"
                                style={{
                                    height: Math.max(
                                        60,
                                        (hourTo - hourFrom) * PX_PER_MIN
                                    ),
                                }}
                            >
                                <div className="rsc-axis">
                                    {marks.map((minute) => (
                                        <span
                                            key={minute}
                                            style={{
                                                top:
                                                    (minute - hourFrom) *
                                                    PX_PER_MIN,
                                            }}
                                        >
                                            {formatTime24(minute)}
                                        </span>
                                    ))}
                                </div>

                                {week.map((day) => (
                                    <div
                                        key={day}
                                        className={`rsc-day-column${
                                            day === today
                                                ? " is-today"
                                                : ""
                                        }${
                                            day === selectedDate
                                                ? " is-selected"
                                                : ""
                                        }${
                                            day < today
                                                ? " is-past"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            setSelectedDate(day)
                                        }
                                    >
                                        {marks.map((minute) => (
                                            <i
                                                key={minute}
                                                className="rsc-hour-line"
                                                style={{
                                                    top:
                                                        (minute - hourFrom) *
                                                        PX_PER_MIN,
                                                }}
                                            />
                                        ))}

                                        {day === today &&
                                            roomNow.minutes >= hourFrom &&
                                            roomNow.minutes <= hourTo && (
                                                <i
                                                    className="rsc-now-line"
                                                    style={{
                                                        top:
                                                            (roomNow.minutes -
                                                                hourFrom) *
                                                            PX_PER_MIN,
                                                    }}
                                                    title={`Now · ${formatTime24(roomNow.minutes)} UTC`}
                                                />
                                            )}

                                        {(layoutByDay[day] || []).map(
                                            (item, index) => (
                                                <TimeBlock
                                                    key={eventKey(
                                                        item.ev,
                                                        day,
                                                        index
                                                    )}
                                                    item={item}
                                                    mine={isMine(item.ev)}
                                                    hourFrom={hourFrom}
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        setSelectedDate(day);
                                                    }}
                                                />
                                            )
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    );
                })}
            </div>

            <div className="rsc-foot">
                <span>
                    <strong>{totalEvents}</strong>{" "}
                   {totalEvents === 1 ? "event" : "events"} in this
{" "}7-day UTC view
                </span>

             
            </div>

            <section className="rsc-detail">
                <header className="rsc-detail-head">
                    <div>
                        <span className="rsc-eyebrow">
                            SELECTED DAY
                        </span>

                        <h3>
                            {fmt(selectedDate, {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                        </h3>

                        <p>
                            {selectedDate === today
                                ? "Today"
                                : selectedDate < today
                                  ? "Past day"
                                  : "Upcoming"}{" "}
                            · {dayEvents.length}{" "}
                            {dayEvents.length === 1
                                ? "booking"
                                : "bookings"}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="rsc-btn"
                        onClick={load}
                        disabled={loading}
                    >
                        {loading ? "Loading…" : "Refresh day"}
                    </button>
                </header>

                <section className="rsc-box">
                    <div className="rsc-section-heading">
                        <div>
                            <h4>Bookings &amp; Interviews</h4>
                            <p>
                                Interview details and active room holds
                                for the selected date.
                            </p>
                        </div>

                        <span className="rsc-count">
                            {dayEvents.length}
                        </span>
                    </div>

                    {loading ? (
                        <p className="rsc-muted">
                            Loading bookings and interviews…
                        </p>
                    ) : dayEvents.length === 0 ? (
                        <div className="rsc-empty">
                            <strong>No bookings for this day</strong>
                            <span>
                                There are no interviews or active room
                                holds on this date.
                            </span>
                        </div>
                    ) : (
                        <ul className="rsc-booking-list">
                            {dayEvents.load ? null : dayEvents.map((event, index) => {
                                const hold =
                                    event.eventType === "HOLD";
                                const needsRoom = isRoomEvent(event);
                                const company = getCompanyName(event);
                                const mine = isMine(event);
                                const bookedBy =
                                    event.salesPersonName ||
                                    event.salesEmployeeName ||
                                    event.employeeName ||
                                    event.createdByName;

                                const mode = hold
                                    ? "In-person room hold"
                                    : MODE_LABELS[event.interviewMode] ||
                                      event.interviewMode ||
                                      "Mode not set";

                                return (
                                    <li
                                        key={eventKey(
                                            event,
                                            selectedDate,
                                            index
                                        )}
                                        className={`rsc-booking${
                                            hold
                                                ? " is-hold"
                                                : mine
                                                  ? " is-mine"
                                                  : " is-team"
                                        }`}
                                    >
                                        <span className="rsc-booking-accent" />

                                        <div className="rsc-booking-content">
                                            <div className="rsc-booking-topline">
                                                <time>
                                                    {formatTime24(
                                                        event.start
                                                    )}{" "}
                                                    –{" "}
                                                    {formatTime24(event.end)}
                                                </time>

                                                <span
                                                    className={`rsc-tag ${
                                                        hold
                                                            ? "rsc-tag-hold"
                                                            : mine
                                                              ? "rsc-tag-mine"
                                                              : "rsc-tag-team"
                                                    }`}
                                                >
                                                    {hold
                                                        ? "Active hold"
                                                        : mine
                                                          ? "My candidate"
                                                          : "Team interview"}
                                                </span>
                                            </div>

                                            <strong className="rsc-booking-name">
                                                {eventTitle(event)}
                                            </strong>

                                            <span className="rsc-booking-company">
                                                {company ||
                                                    (hold
                                                        ? "Company not provided for this hold"
                                                        : "Company not set")}
                                            </span>

                                            <div className="rsc-booking-meta">
                                                <span className="rsc-mode">
                                                    {mode}
                                                </span>

                                                {bookedBy && (
                                                    <span>
                                                        {hold
                                                            ? "Hold created by"
                                                            : "Booked by"}{" "}
                                                        {bookedBy}
                                                    </span>
                                                )}

                                            
                                               
                                            </div>
                                        </div>

                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </section>
        </div>
    );
}

export default SalesRoomSchedule;