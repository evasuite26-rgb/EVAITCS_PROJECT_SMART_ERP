import { useMemo, useState } from "react";
import "../styles/holdList.css";
import { formatUtcDate } from "../../shared/utils/formatDate";
// Room wall-clock strings are formatted from the text itself to prevent browser timezone shifts.
// Added by Shweta - 2026-11-02
export const slotDate = (value) => {
    if (!value) return "—";
    return formatUtcDate(String(value).slice(0, 10), {
        weekday: "short",
        month: "short",
        day: "numeric"
    });
};
export const slotTime = (value) => {
    if (!value) return "—";

    const time = String(value).slice(11, 16);
    const [hour, minute] = time.split(":").map(Number);

    if (Number.isNaN(hour) || Number.isNaN(minute)) {
        return "—";
    }

    const hour12 = hour % 12 || 12;
    const period = hour >= 12 ? "PM" : "AM";

    return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
};

// Added by Shweta - Consistent scheduler timezone label
export const SCHEDULER_TIME_ZONE_LABEL = "US Eastern Time";

const pretty = (value) =>
    String(value || "")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());

// One hold request can contain up to 3 alternate slots that share a holdGroupId.
export const groupHolds = (holds) => {
    const map = new Map();

    holds.forEach((hold) => {
        const key = hold.holdGroupId || `single-${hold.holdId}`;

        if (!map.has(key)) {
            map.set(key, []);
        }

        map.get(key).push(hold);
    });

    return [...map.entries()].map(([key, list]) => {
        const slots = [...list].sort((a, b) =>
            String(a.slotStart).localeCompare(String(b.slotStart))
        );

        return {
            key,
            first: slots[0],
            slots,
        };
    });
};

function SalesHoldList({
    groups,
    mode = "employee",
    lookups = {},
    currentPersonId = null,
    onConfirm,
    onRequestRelease,
    onReleaseOwn,
    onRelease,
    busyHoldId = null
}) {
    const rows = useMemo(
        () =>
            groups.map((group) => {
                const hold = group.first;
                const employeeRequest = group.slots.find(
                    (slot) =>
                        slot.releaseRequestReason &&
                        slot.releaseRequestReason !==
                            "Alternate slot awaiting recruiter confirmation"
                )?.releaseRequestReason;

                return {
                    ...group,
                    candidate:
                        hold.studentName ||
                        lookups.student?.(hold.studentPersonId) ||
                        "",
                    client:
                        hold.clientName ||
                        lookups.client?.(hold.clientId) ||
                        "",
                    heldBy:
                        hold.salesPersonName ||
                        lookups.sales?.(hold.salesPersonId) ||
                        "",
                    request: employeeRequest,
                };
            }),
        [groups, lookups]
    );

    return (
        <div className="hl-wrap">
            <table className="hl-table">
                <thead>
                    <tr>
                        <th>Candidate</th>
                        <th>Client</th>
                        <th>Held By</th>
                        <th>Interview Round</th>
                        <th>Held Slots</th>
                        {mode === "lead" && (
                            <>
                                <th className="hl-reason-column">Reason</th>
                                <th className="hl-action-column">Action</th>
                            </>
                        )}
                    </tr>
                </thead>

                <tbody>
                    {rows.length === 0 ? (
                        <tr>
                            <td colSpan={mode === "lead" ? 7 : 6}>
                                <div className="hl-empty">
                                    <strong>No active slot holds</strong>
                                    <span>
                                        There are no slot holds to display right now.
                                    </span>
                                </div>
                            </td>
                        </tr>
                    ) : (
                        rows.map((row) => {
                            const hold = row.first;
                            const isEmployee = mode === "employee";

                            return (
                                <tr key={row.key}>
                                    <td>
                                        <div className="hl-person">
                                            <strong className="hl-candidate-name">
                                                {row.candidate ||
                                                    `Candidate #${hold.studentPersonId}`}
                                            </strong>
                                        </div>
                                    </td>

                                    <td className="hl-strong">
                                        {row.client || `Client #${hold.clientId}`}
                                    </td>

                                    <td>
                                        {row.heldBy || `Sales #${hold.salesPersonId}`}
                                    </td>

                                    <td>
                                        <span className="hl-round">
                                            {pretty(hold.roundType)}
                                        </span>

                                        <span className="hl-sub">
                                            {pretty(hold.interviewMode)}
                                        </span>
                                    </td>

                                    <td>
                                        <ul className="hl-slots">
                                            {row.slots.map((s) => (
                                                <li key={s.holdId}>
                                                    <span
                                                        className="hl-slot-dot"
                                                        aria-hidden="true"
                                                    />

                                                    <div className="hl-slot-text">
                                                        <strong className="hl-slot-date">
                                                            {slotDate(s.slotStart)}
                                                        </strong>

                                                        <span className="hl-slot-time">
                                                            {slotTime(s.slotStart)}
                                                            {" – "}
                                                            {slotTime(s.slotEnd)}
                                                        </span>

                                                        {s.holdStatus && (
                                                            <span className="hl-slot-status">
                                                                {pretty(s.holdStatus)}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {isEmployee && (
                                                        <>
                                                            {Number(s.salesPersonId) === Number(currentPersonId) &&
                                                            currentPersonId != null ? (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        className="hl-link"
                                                                        disabled={busyHoldId === s.holdId}
                                                                        onClick={() => onConfirm?.(s)}
                                                                    >
                                                                        {busyHoldId === s.holdId
                                                                            ? "Confirming…"
                                                                            : "Confirm"}
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="hl-link"
                                                                        disabled={busyHoldId === s.holdId}
                                                                        onClick={() => onReleaseOwn?.(s)}
                                                                    >
                                                                        {busyHoldId === s.holdId
                                                                            ? "Releasing…"
                                                                            : "Release slot"}
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    className="hl-link"
                                                                    disabled={
                                                                        busyHoldId === s.holdId ||
                                                                        currentPersonId == null
                                                                    }
                                                                    onClick={() => onRequestRelease?.(s)}
                                                                >
                                                                    {busyHoldId === s.holdId
                                                                        ? "Requesting…"
                                                                        : "Request release"}
                                                                </button>
                                                            )}
                                                        </>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </td>

                                    {mode === "lead" && (
                                        <>
                                            <td className="hl-reason-cell">
                                                {row.request ? (
                                                    <span className="hl-requested">{row.request}</span>
                                                ) : (
                                                    <span className="hl-none">No reason provided</span>
                                                )}
                                            </td>

                                            <td className="hl-action-cell">
                                                <div className="hl-slot-actions">
                                                    {row.slots.map((s) => (
                                                        <button
                                                            key={s.holdId}
                                                            type="button"
                                                            className="hl-btn hl-btn-danger"
                                                            disabled={busyHoldId === s.holdId}
                                                            onClick={() => onRelease?.(s)}
                                                        >
                                                            {busyHoldId === s.holdId
                                                                ? "Releasing…"
                                                                : "Release slot"}
                                                        </button>
                                                    ))}
                                                </div>
                                            </td>
                                        </>
                                    )}
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}

/* Reusable reason dialog */
export function ReasonDialog({
    title,
    subtitle,
    label,
    placeholder,
    confirmText,
    danger,
    busy,
    initial = "",
    onCancel,
    onSubmit,
}) {
    const [reason, setReason] = useState(initial);

    return (
        <div
            className="ssx-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !busy) {
                    onCancel();
                }
            }}
        >
            <section
                className="ssx-modal hl-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="hl-dialog-title"
            >
                <header className="ssx-modal-head">
                    <div>
                        <h2 id="hl-dialog-title">{title}</h2>
                        {subtitle && <p>{subtitle}</p>}
                    </div>

                    <button
                        className="ssx-icon-btn"
                        type="button"
                        onClick={onCancel}
                        disabled={busy}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </header>

                <div className="ssx-modal-content">
                    <label className="ssx-field">
                        <span>
                            {label} <b>*</b>
                        </span>

                        <textarea
                            rows={4}
                            maxLength={500}
                            autoFocus
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            placeholder={placeholder}
                        />
                    </label>
                </div>

                <footer className="ssx-modal-footer">
                    <button
                        type="button"
                        className="ssx-btn ssx-btn-secondary"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        Cancel
                    </button>

                    <span />

                    <button
                        type="button"
                        className={`ssx-btn ${
                            danger ? "ssx-btn-danger" : "ssx-btn-primary"
                        }`}
                        onClick={() => onSubmit(reason.trim())}
                        disabled={busy || !reason.trim()}
                    >
                        {busy ? "Please wait…" : confirmText}
                    </button>
                </footer>
            </section>
        </div>
    );
}

export default SalesHoldList;