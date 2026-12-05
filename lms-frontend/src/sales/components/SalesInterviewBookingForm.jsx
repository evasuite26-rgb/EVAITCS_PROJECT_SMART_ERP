import { useEffect, useMemo, useState } from "react";

import {
    createSchedulerClient,
    createSchedulerContact,
    createSchedulerInterview,
    createSchedulerJob,
    createSchedulerSlotHoldBatch,
    getSchedulerClients,
    getSchedulerContacts,
    getSchedulerJobs,
    getSchedulerCalendar,
    getActiveSchedulerHolds,
    getSchedulerStudentInterviewHistory
} from "../services/salesService";
import { formatUtcDate } from "../../shared/utils/formatDate";
import {
    BUFFER,
    addMinutesToRoomTime,
    formatMinutes,
    getRoomSlotConflict,
    getRoomDateParts,
    isPastRoomTime,
    normalizeRoomBookings,
    shiftDateKey,
    toMinutes
} from "../utils/roomUtils";


const ROUND_TYPES = [
    ["RECRUITER_CALL", "Recruiter call"], ["ASSESSMENT", "Assessment"],
    ["TECHNICAL", "Technical interview"], ["MANAGERIAL", "Managerial interview"],
    ["HR", "HR interview"], ["FINAL", "Final interview"]
];

// Added by Shweta - Immediate interview round validation
const REQUIRED_PREVIOUS_ROUNDS = {
    RECRUITER_CALL: [],
    ASSESSMENT: ["RECRUITER_CALL"],
    TECHNICAL: ["RECRUITER_CALL", "ASSESSMENT"],
    MANAGERIAL: ["RECRUITER_CALL", "ASSESSMENT", "TECHNICAL"],
    HR: ["RECRUITER_CALL", "ASSESSMENT", "TECHNICAL", "MANAGERIAL"],
    FINAL: ["RECRUITER_CALL", "ASSESSMENT", "TECHNICAL", "MANAGERIAL", "HR"]
};

const ROUND_LABELS = Object.fromEntries(ROUND_TYPES);

const normalizeInterviewHistory = (response) => {
    const data = response?.data;

    if (Array.isArray(data)) return data;

    return data?.interviews
        || data?.history
        || data?.records
        || [];
};


// Added by Shweta - 2026-11-17
// A round is cleared only after completion with an approved next-round outcome.
const CLEARED_ROUND_RESULTS = new Set([
    "NEXT_ROUND_RECOMMENDED",
    "PASSED"
]);

const getMissingPreviousRounds = (
    requestedRound,
    history,
    clientId,
    clientJobId
) => {
    const requiredRounds = REQUIRED_PREVIOUS_ROUNDS[requestedRound] ?? [];

    return requiredRounds.filter(requiredRound => {
        const matchingAttempts = history.filter(interview => {
            const sameClient =
                String(interview.clientId ?? "") === String(clientId);

            const sameJob =
                String(interview.clientJobId ?? "") === String(clientJobId);

            const sameRound =
                String(interview.roundType ?? "").toUpperCase() ===
                requiredRound;

            return sameClient && sameJob && sameRound;
        });

        // The latest attempt of the required round determines its current state.
        const latestAttempt = matchingAttempts.reduce(
            (latest, current) => {
                if (!latest) return current;

                return Number(current.interviewId || 0) >
                    Number(latest.interviewId || 0)
                    ? current
                    : latest;
            },
            null
        );

        if (!latestAttempt) return true;

        const completed =
            String(latestAttempt.status ?? "").toUpperCase() ===
            "COMPLETED";

        const result =
            String(latestAttempt.result ?? "").trim().toUpperCase();

        return !completed || !CLEARED_ROUND_RESULTS.has(result);
    });
};

const MODES = [["IN_PERSON", "In person"], ["MS_TEAMS", "Microsoft Teams"], ["ZOOM", "Zoom"], ["PHONE", "Phone"]];
// Added by Shweta - 2026-11-02
const dayLabel = (dateKey) => {
    if (!dateKey) return "";

    return formatUtcDate(dateKey, {
        weekday: "short",
        month: "short",
        day: "numeric"
    });
};
const roomDateString = (date = new Date()) => {
    const parts = getRoomDateParts(date);
    return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
};

const localDateTime = (date, time) => date && time ? `${date}T${time}:00` : null;
const listOf = (response) => Array.isArray(response?.data) ? response.data : [];

// Returns the first problem found in the chosen time options ("" when everything is fine).
const findSlotProblem = (options, duration, bookings, checkRoom) => {
    if (!options.length) return "";

    for (const o of options) {
        if (isPastRoomTime(o.date, o.time)) {
            return `${o.label}: choose a future time (room time).`;
        }
        if (checkRoom) {
            const conflict = getRoomSlotConflict(bookings, o.date, o.time, duration);
            if (conflict) return options.length > 1 ? `${o.label}: ${conflict}` : conflict;
        }
    }

    // The held options must not overlap each other (buffers included for the room).
    const gap = checkRoom ? BUFFER : 0;
    for (let i = 0; i < options.length; i++) {
        for (let j = i + 1; j < options.length; j++) {
            if (options[i].date !== options[j].date) continue;
            const a = toMinutes(options[i].time);
            const b = toMinutes(options[j].time);
            if (a < b + duration + gap && b < a + duration + gap) {
                return `${options[i].label} and ${options[j].label} overlap${checkRoom ? " (a 15 min room buffer is needed between them)" : ""}. Pick different times.`;
            }
        }
    }
    return "";
};

function SalesInterviewBookingForm({ students = [], initialStudent = null, initialHold = null, onSuccess, onClose }) {
    const [step, setStep] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [clients, setClients] = useState([]);
    const [contacts, setContacts] = useState([]);
    const [jobs, setJobs] = useState([]);
    // Added by Shweta - Immediate interview round validation
const [interviewHistory, setInterviewHistory] = useState([]);
const [historyLoading, setHistoryLoading] = useState(false);
const [roundValidationError, setRoundValidationError] = useState("");
    const [showNewClient, setShowNewClient] = useState(false);
    const [showNewContact, setShowNewContact] = useState(false);
    const [showNewJob, setShowNewJob] = useState(false);
    const [action, setAction] = useState("schedule");
    const [roomBookings, setRoomBookings] = useState([]);
    const [slotError, setSlotError] = useState("");
    // Hold mode: option 1 = date/time above, option 2 = same day, option 3 = next day
    // Added by Shweta - 21 Oct 2026: Independent date/time for each hold option
const [extraSlots, setExtraSlots] = useState({
    secondDate: "",
    secondTime: "",
    thirdDate: "",
    thirdTime: ""
});
    const [checkingSlot, setCheckingSlot] = useState(false);
    const [availabilityLoaded, setAvailabilityLoaded] = useState(false);

    const [form, setForm] = useState({
        studentPersonId: initialStudent?.studentPersonId ? String(initialStudent.studentPersonId) : (initialHold?.studentPersonId ? String(initialHold.studentPersonId) : ""),
        clientId: initialHold?.clientId ? String(initialHold.clientId) : "", 
        contactId: initialHold?.contactId ? String(initialHold.contactId) : "", 
        clientJobId: initialHold?.clientJobId ? String(initialHold.clientJobId) : "", 
        roundType: initialHold?.roundType || "RECRUITER_CALL",
        interviewMode: initialHold?.interviewMode || "IN_PERSON", 
    
        scheduledDate: initialHold?.slotStart?.slice(0, 10) || "",
        scheduledTime: initialHold?.slotStart?.slice(11, 16) || "", 
        durationMinutes: String(
    getRoomDurationMinutes(initialHold?.slotStart, initialHold?.slotEnd)
),
        responseDueAt: "", notes: "", meetingLink: ""
    });

    // Added by Shweta - Calculate duration using scheduler wall-clock values
function getRoomDurationMinutes(start, end) {
    if (!start || !end) return 60;

    const startText = String(start);
    const endText = String(end);

    const startMatch = startText.match(
        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/
    );
    const endMatch = endText.match(
        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/
    );

    if (!startMatch || !endMatch) return 60;

    const toWallClockMinutes = match =>
        Date.UTC(
            Number(match[1]),
            Number(match[2]) - 1,
            Number(match[3]),
            Number(match[4]),
            Number(match[5])
        ) / 60000;

    const duration =
        toWallClockMinutes(endMatch) - toWallClockMinutes(startMatch);

    return duration >= 15 && duration <= 480 ? duration : 60;
}

    const [clientForm, setClientForm] = useState({ name: "", location: "", website: "" });
    const [contactForm, setContactForm] = useState({ name: "", email: "", phone: "" });
    const [jobForm, setJobForm] = useState({ externalJobId: "", title: "", description: "" });
    
    const flexibleRound = ["RECRUITER_CALL", "ASSESSMENT"].includes(form.roundType);
    const selectedStudent = students.find(s => String(s.studentPersonId) === String(form.studentPersonId));
    const selectedClient = clients.find(c => String(c.clientId) === String(form.clientId));
    
    const endDateTime = useMemo(() => {
        if (!form.scheduledDate || !form.scheduledTime) return "";
        const end = addMinutesToRoomTime(form.scheduledDate, form.scheduledTime, Number(form.durationMinutes || 60));
        return formatMinutes(end.minutes);
    }, [form.scheduledDate, form.scheduledTime, form.durationMinutes]);

    useEffect(() => {
        getSchedulerClients().then(r => setClients(listOf(r))).catch(() => setError("Unable to load clients."));
    }, []);

    // Added by Shweta - Load candidate interview history for round eligibility
useEffect(() => {
    let cancelled = false;

    const loadInterviewHistory = async () => {
        setInterviewHistory([]);
        setRoundValidationError("");

        if (
            !form.studentPersonId ||
            !form.clientId ||
            !form.clientJobId
        ) {
            setHistoryLoading(false);
            return;
        }

        setHistoryLoading(true);

        try {
            const response = await getSchedulerStudentInterviewHistory(
                form.studentPersonId
            );

            if (cancelled) return;

            setInterviewHistory(normalizeInterviewHistory(response));
        } catch (e) {
            if (cancelled) return;

            setInterviewHistory([]);
            setRoundValidationError(
                "Interview history could not be verified. Please try again before selecting a round."
            );
        } finally {
            if (!cancelled) {
                setHistoryLoading(false);
            }
        }
    };

    loadInterviewHistory();

    return () => {
        cancelled = true;
    };
}, [form.studentPersonId, form.clientId, form.clientJobId]);

    useEffect(() => {
        if (!form.clientId) { setContacts([]); setJobs([]); return; }
        getSchedulerContacts(form.clientId).then(r => setContacts(listOf(r))).catch(() => setError("Unable to load client contacts."));
        getSchedulerJobs(form.clientId).then(r => setJobs(listOf(r))).catch(() => setError("Unable to load client jobs."));
    }, [form.clientId]);


    // Every time option that must be checked against the shared room
   // Added by Shweta - 21 Oct 2026: Allow any date/time for held alternatives
const slotOptions = useMemo(() => {
    if (!form.scheduledDate || !form.scheduledTime) {
        return [];
    }

    const options = [
        {
            label: "Option 1",
            date: form.scheduledDate,
            time: form.scheduledTime
        }
    ];

    if (
        action === "hold" &&
        extraSlots.secondDate &&
        extraSlots.secondTime
    ) {
        options.push({
            label: "Option 2",
            date: extraSlots.secondDate,
            time: extraSlots.secondTime
        });
    }

    if (
        action === "hold" &&
        extraSlots.thirdDate &&
        extraSlots.thirdTime
    ) {
        options.push({
            label: "Option 3",
            date: extraSlots.thirdDate,
            time: extraSlots.thirdTime
        });
    }

    // Stable chronological order for availability checks and submission.
    return options.sort((a, b) =>
        `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
    );
}, [
    action,
    form.scheduledDate,
    form.scheduledTime,
    extraSlots.secondDate,
    extraSlots.secondTime,
    extraSlots.thirdDate,
    extraSlots.thirdTime
]);

const slotOptionsKey = slotOptions
    .map(option => `${option.date}T${option.time}`)
    .join("|");

    useEffect(() => {
        let cancelled = false;

        const checkAvailability = async () => {
            setSlotError("");
            setAvailabilityLoaded(false);

            if (form.interviewMode !== "IN_PERSON" || !slotOptions.length) {
                setCheckingSlot(false);
                setRoomBookings([]);
                setAvailabilityLoaded(true);
                // Virtual interviews do not use the room, but holds must still not overlap each other.
                setSlotError(findSlotProblem(slotOptions, Number(form.durationMinutes), [], false));
                return;
            }

            setCheckingSlot(true);

            try {
                const firstDay = slotOptions[0].date;
                const lastDay = slotOptions[slotOptions.length - 1].date;
                const [interviewResponse, holdResponse] = await Promise.all([
                    getSchedulerCalendar(firstDay, lastDay, "UTC"),
                    getActiveSchedulerHolds()
                ]);
                if (cancelled) return;

                const interviewData = interviewResponse?.data;
                const interviews = Array.isArray(interviewData)
                    ? interviewData
                    : interviewData?.interviews || interviewData?.bookings || [];

                const holdData = holdResponse?.data;
                const holds = Array.isArray(holdData)
                    ? holdData
                    : holdData?.holds || holdData?.bookings || [];

                const days = new Set(slotOptions.map(o => o.date));

                const activeHolds = holds
                    .filter(hold => {
                        const status = String(hold.holdStatus ?? hold.status ?? "").toUpperCase();
                        const holdId = hold.holdId ?? hold.salesInterviewSlotHoldId ?? hold.id;
                        const sameHold = initialHold?.holdId != null && String(holdId) === String(initialHold.holdId);
                        // Alternates of the hold being confirmed must not block each other.
                        const sameGroup = initialHold?.holdGroupId && hold.holdGroupId === initialHold.holdGroupId;
                        return status === "ACTIVE" && days.has(String(hold.slotStart || "").slice(0, 10)) && !sameHold && !sameGroup;
                    })
                    .map(hold => ({
                        ...hold,
                        scheduledStart: hold.slotStart,
                        scheduledEnd: hold.slotEnd,
                        status: "SCHEDULED",
                        interviewMode: "IN_PERSON"
                    }));

                const bookings = normalizeRoomBookings({ data: [...interviews, ...activeHolds] });
                if (cancelled) return;

                setRoomBookings(bookings);
                setSlotError(findSlotProblem(slotOptions, Number(form.durationMinutes), bookings, true));
                setAvailabilityLoaded(true);
            } catch (e) {
                if (cancelled) return;
                console.error("Unable to verify room availability:", e);
                setRoomBookings([]);
                setSlotError("Room availability could not be verified. Please refresh and try again.");
                setAvailabilityLoaded(false);
            } finally {
                if (!cancelled) setCheckingSlot(false);
            }
        };

        checkAvailability();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.interviewMode, form.durationMinutes, slotOptionsKey, initialHold?.holdId]);

    const update = (name, value) => {
        setForm(current => ({ ...current, [name]: value }));
        setError("");
    };

    // Added by Shweta - Validate interview round immediately on dropdown change
const handleRoundTypeChange = (event) => {
    const requestedRound = event.target.value;

    if (historyLoading) {
        setRoundValidationError(
            "Please wait while interview history is being verified."
        );
        return;
    }

    const missingRounds = getMissingPreviousRounds(
        requestedRound,
        interviewHistory,
        form.clientId,
        form.clientJobId
    );

    if (missingRounds.length > 0) {
        const firstMissingRound = missingRounds[0];
        const roundLabel = ROUND_LABELS[firstMissingRound] || firstMissingRound;

        setRoundValidationError(
            `Cannot select ${ROUND_LABELS[requestedRound] || requestedRound}. ` +
            `Complete and pass ${roundLabel} first for this client job. ` +
            `Your selected round has not been changed.`
        );

        return;
    }

    setRoundValidationError("");
    update("roundType", requestedRound);
};

    const saveClient = async (event) => {
        event.preventDefault();
        try {
            setBusy(true);
            const response = await createSchedulerClient(clientForm);
            const client = response.data;
            setClients(current => [...current, client].sort((a, b) => a.name.localeCompare(b.name)));
            update("clientId", String(client.clientId));
            setClientForm({ name: "", location: "", website: "" });
            setShowNewClient(false);
        } catch (e) { setError(e?.response?.data?.message || "Could not add this client."); }
        finally { setBusy(false); }
    };

    const saveContact = async (event) => {
        event.preventDefault();
        try {
            setBusy(true);
            const response = await createSchedulerContact({ clientId: Number(form.clientId), ...contactForm });
            setContacts(current => [...current, response.data]);
            update("contactId", String(response.data.contactId));
            setContactForm({ name: "", email: "", phone: "" });
            setShowNewContact(false);
        } catch (e) { setError(e?.response?.data?.message || "Could not add this recruiter contact."); }
        finally { setBusy(false); }
    };

    const saveJob = async (event) => {
        event.preventDefault();
        try {
            setBusy(true);
            const response = await createSchedulerJob({ clientId: Number(form.clientId), ...jobForm });
            setJobs(current => [...current, response.data]);
            update("clientJobId", String(response.data.jobId));
            setJobForm({ externalJobId: "", title: "", description: "" });
            setShowNewJob(false);
        } catch (e) { setError(e?.response?.data?.message || "Could not add this job."); }
        finally { setBusy(false); }
    };

    const validateStep = () => {
        if (step === 0 && !form.studentPersonId) return "Select a candidate first.";
        if (step === 1 && !form.clientId) return "Select a client or add a new client.";
        if (step === 2 && !form.contactId) return "Select a recruiter/POC contact or add one.";
        if (step === 3 && !form.clientJobId) return "Select a job or add a new job.";
        if (step === 4) {
            if ((!flexibleRound || action === "hold") && (!form.scheduledDate || !form.scheduledTime)) return "Select the date and start time.";
            if (flexibleRound && action === "schedule" && Boolean(form.scheduledDate) !== Boolean(form.scheduledTime)) return "Either select both date and start time, or leave both empty.";
            if (form.scheduledDate && form.scheduledTime && isPastRoomTime(form.scheduledDate, form.scheduledTime)) return "Choose a future date and time (room time, US Eastern).";
            if (!form.durationMinutes || Number(form.durationMinutes) < 15) return "Duration must be at least 15 minutes.";
          
            // Added by Shweta - 21 Oct 2026: Validate independent hold options
if (action === "hold") {
    if (slotOptions.length > 3) {
        return "You can hold a maximum of 3 time options.";
    }

    const option2Partial =
        Boolean(extraSlots.secondDate) !==
        Boolean(extraSlots.secondTime);

    if (option2Partial) {
        return "For Option 2, select both date and start time, or clear both.";
    }

    const option3Partial =
        Boolean(extraSlots.thirdDate) !==
        Boolean(extraSlots.thirdTime);

    if (option3Partial) {
        return "For Option 3, select both date and start time, or clear both.";
    }

    const uniqueStarts = new Set(
        slotOptions.map(option => `${option.date}T${option.time}`)
    );

    if (uniqueStarts.size !== slotOptions.length) {
        return "Two hold options cannot use the same start date and time.";
    }

    const pastOption = slotOptions.find(option =>
        isPastRoomTime(option.date, option.time)
    );

    if (pastOption) {
        return `${pastOption.label} must use a future date and time.`;
    }
}
            if (action === "hold" && !form.scheduledDate) return "A slot hold always requires a date and time.";
            if (action === "hold" && slotOptions.length > 3) return "You can hold at most 3 slots.";
        }
        return "";
    };

    const submit = async () => {
        const validation = validateStep();
        if (validation) { setError(validation); return; }
        try {
            setBusy(true); setError("");
            const start = localDateTime(form.scheduledDate, form.scheduledTime);
            const common = {
                studentPersonId: Number(form.studentPersonId), clientId: Number(form.clientId),
                contactId: form.contactId ? Number(form.contactId) : null,
                clientJobId: form.clientJobId ? Number(form.clientJobId) : null,
            
                roundType: form.roundType, interviewMode: form.interviewMode,
               timeZone: "UTC"
            };
            if (action === "hold") {
                if (!start) throw new Error("A hold needs a date and start time.");
                const duration = Number(form.durationMinutes);
                // Max 3 slots: option 1 + option 2 on the same day, option 3 on the next day.
                const slots = slotOptions.slice(0, 3).map(o => {
                    const end = addMinutesToRoomTime(o.date, o.time, duration);
                    return { slotStart: `${o.date}T${o.time}:00`, slotEnd: `${end.date}T${end.time}:00` };
                });
                await createSchedulerSlotHoldBatch({
                    ...common,
                    slots,
                    responseDueAt: form.responseDueAt ? `${form.responseDueAt}:00` : null
                });
            } else {
                await createSchedulerInterview({
                    ...common, scheduledStart: start,
                    durationMinutes: Number(form.durationMinutes), notes: form.notes.trim() || null,
                    meetingLink: form.meetingLink.trim() || null,
                    slotHoldId: initialHold?.holdId || null
                });
            }
            onSuccess?.(action === "hold" ? (slotOptions.length > 1 ? `${slotOptions.length} alternate slots held successfully.` : "Alternate slot held successfully.") : "Interview saved successfully.");
        } catch (e) {
    const message =
        e?.response?.data?.message ||
        e?.response?.data?.detail ||
        e.message ||
        "Unable to save. Check the slot and try again.";

    const status = e?.response?.status;
    const normalized = message.toLowerCase();

    const isSlotConflict =
        status === 409 ||
        normalized.includes("overlap") ||
        normalized.includes("room") ||
        normalized.includes("active hold") ||
        normalized.includes("already have an interview") ||
        normalized.includes("slot is reserved") ||
        normalized.includes("future time");

    if (
        isSlotConflict &&
        form.scheduledDate &&
        form.scheduledTime
    ) {
        setSlotError(message);
        setError("");
    } else {
        setError(message);
    }
} finally {
    setBusy(false);
}
    };

    const steps = ["Candidate", "Client", "Recruiter / POC", "Job details", "Interview"];

    return (
        <div className="ssx-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose?.(); }}>
            <section className="ssx-modal" role="dialog" aria-modal="true" aria-labelledby="ssx-form-title">
                <header className="ssx-modal-head">
                    <div><span className="ssx-eyebrow">SALES · INTERVIEW WORKFLOW</span></div>
                    <button className="ssx-icon-btn" type="button" onClick={onClose} disabled={busy} aria-label="Close">×</button>
                </header>
                <nav className="ssx-stepper" aria-label="Form steps">
                    {steps.map((label, index) => <button type="button" key={label} onClick={() => { if (index < step) { setStep(index); setError(""); } }} className={`ssx-step ${step === index ? "active" : ""} ${step > index ? "done" : ""}`}><span>{step > index ? "✓" : index + 1}</span>{label}</button>)}
                </nav>
                <div className="ssx-modal-content">
                    {error && <div className="ssx-alert" role="alert">{error}</div>}
                    {step === 0 && <div className="ssx-form-section"><h3>Which candidate is this for?</h3><p>Only candidates assigned to your Sales account are listed.</p><label className="ssx-field"><span>Candidate <b>*</b></span><select value={form.studentPersonId} onChange={e => update("studentPersonId", e.target.value)}><option value="">Select assigned candidate</option>{students.map(s => <option key={s.studentPersonId} value={s.studentPersonId}>{s.studentName || `Candidate ${s.studentPersonId}`} {s.email ? `— ${s.email}` : ""}</option>)}</select></label>{selectedStudent && <div className="ssx-selected-card"><span className="ssx-avatar">{(selectedStudent.studentName || "S").charAt(0).toUpperCase()}</span><div><strong>{selectedStudent.studentName}</strong><small>Person ID: {selectedStudent.studentPersonId}</small></div></div>}</div>}
                    {step === 1 && <div className="ssx-form-section"><h3>Select the client</h3><p>Choose an existing client or add a client if it is not in the list.</p><label className="ssx-field"><span>Client<b>*</b></span><select value={form.clientId} onChange={e => { update("clientId", e.target.value); update("contactId", ""); update("clientJobId", ""); }}><option value="">Choose a client</option>{clients.map(c => <option key={c.clientId} value={c.clientId}>{c.name}</option>)}</select></label>{selectedClient && <div className="ssx-info-card"><strong>{selectedClient.name}</strong><span>{selectedClient.location || "Location not provided"}</span>{selectedClient.website && <a href={selectedClient.website} target="_blank" rel="noreferrer">{selectedClient.website}</a>}</div>}<button type="button" className="ssx-btn ssx-btn-secondary" onClick={() => setShowNewClient(v => !v)}>{showNewClient ? "Cancel adding client" : "+ Add new client"}</button>{showNewClient && <form className="ssx-inline-form" onSubmit={saveClient}><label className="ssx-field"><span>Client name <b>*</b></span><input required maxLength="255" value={clientForm.name} onChange={e => setClientForm({ ...clientForm, name: e.target.value })} /></label><label className="ssx-field"><span>Location<b>*</b></span><input maxLength="255" value={clientForm.location} onChange={e => setClientForm({ ...clientForm, location: e.target.value })} placeholder="City, country or remote" /></label><label className="ssx-field"><span>Website<b>*</b></span><input type="url" maxLength="500" value={clientForm.website} onChange={e => setClientForm({ ...clientForm, website: e.target.value })} placeholder="https://example.com" /></label><button className="ssx-btn ssx-btn-primary" disabled={busy}>Save client</button></form>}</div>}
                    {step === 2 && <div className="ssx-form-section"><h3>Who is the POC?</h3><p>Choose the recruiter or add their contact details for this client.</p><label className="ssx-field"><span>Recruiter / POC</span><select value={form.contactId} onChange={e => update("contactId", e.target.value)}><option value="">Select contact</option>{contacts.map(c => <option key={c.contactId} value={c.contactId}>{c.name} · {c.email}</option>)}</select></label><button type="button" className="ssx-btn ssx-btn-secondary" onClick={() => setShowNewContact(v => !v)}>{showNewContact ? "Cancel" : "+ Add recruiter / POC"}</button>{showNewContact && <form className="ssx-inline-form" onSubmit={saveContact}><label className="ssx-field"><span>Full name <b>*</b></span><input required maxLength="200" value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} /></label><label className="ssx-field"><span>Email <b>*</b></span><input required type="email" maxLength="254" value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} /></label>
<label className="ssx-field">
  <span>Phone</span>
  <input
    type="tel"
    inputMode="numeric"
    pattern="[0-9]{10}"
    minLength={10}
    maxLength={10} 
    title="Enter exactly 10 digits"
    value={contactForm.phone}
    onChange={e =>
      setContactForm({
        ...contactForm,
        phone: e.target.value.replace(/\D/g, "").slice(0, 10),
      })
    }
  />
</label>
<button className="ssx-btn ssx-btn-primary" disabled={busy}>Save contact</button></form>}</div>}
                    {step === 3 && <div className="ssx-form-section"><h3>Client job details</h3><p>Keep the client-provided Job ID separate from the ERP's internal job ID.</p><label className="ssx-field"><span>Job opening <b>*</b></span><select value={form.clientJobId} onChange={e => update("clientJobId", e.target.value)}><option value="">Select job opening</option>{jobs.map((job) => (<option key={job.jobId} value={job.jobId}>{job.erpJobCode || `JOB-${job.jobId}`}{" — "}{job.title}{job.externalJobId ? ` (Client: ${job.externalJobId})` : ""}</option>))}</select></label><button type="button" className="ssx-btn ssx-btn-secondary" onClick={() => setShowNewJob(v => !v)}>{showNewJob ? "Cancel" : "+ Add job opening"}</button>{showNewJob && <form className="ssx-inline-form" onSubmit={saveJob}><label className="ssx-field"><span>Client Job ID</span><input maxLength="100" value={jobForm.externalJobId} onChange={e => setJobForm({ ...jobForm, externalJobId: e.target.value })} placeholder="As provided by client" /></label><label className="ssx-field"><span>Job title <b>*</b></span><input required maxLength="255" value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })} /></label><label className="ssx-field"><span>Job description</span><textarea rows="4" value={jobForm.description} onChange={e => setJobForm({ ...jobForm, description: e.target.value })} /></label><button className="ssx-btn ssx-btn-primary" disabled={busy}>Save job</button></form>}</div>}
                    {step === 4 && <div className="ssx-form-section"><h3>Interview details</h3><div className="ssx-fields-grid">{/* Added by Shweta - Immediate interview round validation */}
<label className="ssx-field">
    <span>Round type <b>*</b></span>

    <select
        value={form.roundType}
        onChange={handleRoundTypeChange}
        aria-invalid={Boolean(roundValidationError)}
        aria-describedby="ssx-round-validation"
    >
        {ROUND_TYPES.map(([value, label]) => (
            <option value={value} key={value}>
                {label}
            </option>
        ))}
    </select>

    {historyLoading && (
        <small role="status">
            Verifying previous interview rounds…
        </small>
    )}

    {roundValidationError && (
        <div
            id="ssx-round-validation"
            className="ssx-slot-error ssx-full"
            role="alert"
            style={{ marginTop: "8px" }}
        >
            <strong>Interview round not available</strong>
            <span>{roundValidationError}</span>
        </div>
    )}
</label>
<label className="ssx-field"><span>Interview mode <b>*</b></span><select value={form.interviewMode} onChange={e => update("interviewMode", e.target.value)}>{MODES.map(([v, l]) => <option value={v} key={v}>{l}</option>)}</select></label>
<label className="ssx-field"><span>Date {flexibleRound && action === "schedule" ? "(optional)" : <b>*</b>}</span><input type="date" min={roomDateString()} value={form.scheduledDate} onChange={e => update("scheduledDate", e.target.value)} /></label>
<label className="ssx-field"><span>Start time {flexibleRound && action === "schedule" ? "(optional)" : <b>*</b>}</span><input type="time" value={form.scheduledTime} onChange={e => update("scheduledTime", e.target.value)} /></label>
<label className="ssx-field"><span>Duration</span><select value={form.durationMinutes} onChange={e => update("durationMinutes", e.target.value)}>{[15, 30, 45, 60, 75, 90, 120, 180, 240].map(n => <option value={n} key={n}>{n} minutes</option>)}</select></label>
<label className="ssx-field"><span>End time preview</span><div className="ssx-readonly">{endDateTime || "Choose date and time"}</div></label>


                    {checkingSlot && (
                        <p className="ssx-slot-checking ssx-full" role="status">
                            Checking room availability…
                        </p>
                    )}

                    {slotError && (
                        <div className="ssx-slot-error ssx-full" role="alert">
                            <strong>Time slot unavailable</strong>
                            <span>{slotError}</span>
                        </div>
                    )}

                    <label className="ssx-field "><span>Meeting link</span><input type="url" maxLength="1000" value={form.meetingLink} onChange={e => update("meetingLink", e.target.value)} placeholder="https://..." /></label><label className="ssx-field ssx-full"><span>Interview notes</span><textarea rows="3" maxLength="5000" value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="Preparation notes, recruiter instructions, etc." /></label></div><div className="ssx-action-choice"><label><input type="radio" checked={action === "schedule"} onChange={() => setAction("schedule")} /> Save interview {flexibleRound ? "(date/time optional)" : ""}</label><label><input type="radio" checked={action === "hold"} onChange={() => setAction("hold")} /> Hold this slot while waiting for recruiter confirmation</label></div>{action === "hold" && <>
                       <div className="ssx-hold-options">
    <div className="ssx-hold-options-head">
        <strong>Hold up to 3 time options</strong>
        <span>
            Choose a separate date and start time for each option.
            All selected options are checked for conflicts.
        </span>
    </div>

    <div className="ssx-hold-row is-fixed">
        <b>1</b>
        <div>
            <strong>Option 1 — Required</strong>
            <small>
                Uses the primary date and start time selected above.
            </small>
        </div>
        <div>
            <strong>
                {form.scheduledDate || "Date not selected"}
            </strong>
            <small>
                {form.scheduledTime || "Time not selected"}
            </small>
        </div>
    </div>

    <div className="ssx-hold-row">
        <b>2</b>
        <div>
            <strong>Option 2 — Optional</strong>
            <small>Choose any available date and time.</small>
        </div>

        <input
            type="date"
            aria-label="Option 2 date"
            min={roomDateString()}
            value={extraSlots.secondDate}
            onChange={e =>
                setExtraSlots(current => ({
                    ...current,
                    secondDate: e.target.value
                }))
            }
        />

        <input
            type="time"
            aria-label="Option 2 start time"
            value={extraSlots.secondTime}
            onChange={e =>
                setExtraSlots(current => ({
                    ...current,
                    secondTime: e.target.value
                }))
            }
        />

        {(extraSlots.secondDate || extraSlots.secondTime) && (
            <button
                type="button"
                className="ssx-hold-clear"
                onClick={() =>
                    setExtraSlots(current => ({
                        ...current,
                        secondDate: "",
                        secondTime: ""
                    }))
                }
                aria-label="Remove option 2"
            >
                ×
            </button>
        )}
    </div>

    <div className="ssx-hold-row">
        <b>3</b>
        <div>
            <strong>Option 3 — Optional</strong>
            <small>Choose any available date and time.</small>
        </div>

        <input
            type="date"
            aria-label="Option 3 date"
            min={roomDateString()}
            value={extraSlots.thirdDate}
            onChange={e =>
                setExtraSlots(current => ({
                    ...current,
                    thirdDate: e.target.value
                }))
            }
        />

        <input
            type="time"
            aria-label="Option 3 start time"
            value={extraSlots.thirdTime}
            onChange={e =>
                setExtraSlots(current => ({
                    ...current,
                    thirdTime: e.target.value
                }))
            }
        />

        {(extraSlots.thirdDate || extraSlots.thirdTime) && (
            <button
                type="button"
                className="ssx-hold-clear"
                onClick={() =>
                    setExtraSlots(current => ({
                        ...current,
                        thirdDate: "",
                        thirdTime: ""
                    }))
                }
                aria-label="Remove option 3"
            >
                ×
            </button>
        )}
    </div>
</div>
                      <div className="ssx-hold-note">All selected times are reserved until one is confirmed. The follow-up time is a reminder only; holds are not released automatically. When you confirm one slot, the other options are released.</div></>}
</div>}
                </div>
                <footer className="ssx-modal-footer">
                    <button type="button" className="ssx-btn ssx-btn-secondary" onClick={() => step === 0 ? onClose?.() : setStep(v => v - 1)} disabled={busy}>{step === 0 ? "Cancel" : "Back"}</button>
                    <span>Step {step + 1} of {steps.length}</span>
                    {step < steps.length - 1 ? (
                        <button type="button" className="ssx-btn ssx-btn-primary" onClick={() => { const validation = validateStep(); if (validation) setError(validation); else { setError(""); setStep(v => v + 1); } }}>Continue</button>
                    ) : (
                        <button 
                            type="button" 
                            className="ssx-btn ssx-btn-primary" 
                            onClick={submit} 
                            disabled={
                                busy ||
                                checkingSlot ||
                                Boolean(slotError) ||
                                (
                                    form.interviewMode === "IN_PERSON" &&
                                    Boolean(form.scheduledDate && form.scheduledTime) &&
                                    !availabilityLoaded
                                )
                            }
                        >
                            {busy ? "Saving…" : action === "hold" ? "Hold slot" : "Save interview"}
                        </button>
                    )}
                </footer>
            </section>
        </div>
    );
}

export default SalesInterviewBookingForm;