import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "../../shared/components/ToastContext";
import {
    getTeamLeadActiveSchedulerHolds,
    releaseSchedulerHold
} from "../services/salesService";
import SalesHoldList, { ReasonDialog, groupHolds, slotDate, slotTime } from "../components/SalesHoldList";
import "../styles/interviewScheduler.css";
import "../styles/schedulerPage.css";


function SalesInterviewHoldManagementPage({ dashboardMode = false }) {
    const { showToast } = useToast();
    const [holds, setHolds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [target, setTarget] = useState(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await getTeamLeadActiveSchedulerHolds();
            setHolds(Array.isArray(response.data) ? response.data : []);
        } catch (e) {
            setError(e?.response?.data?.message || "Unable to load active holds.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Added by Shweta - Keep Team Lead hold list current
useEffect(() => {
    const timerId = window.setInterval(async () => {
        try {
            const response = await getTeamLeadActiveSchedulerHolds();
            setHolds(Array.isArray(response.data) ? response.data : []);
        } catch (e) {
            console.error("Unable to refresh Team Lead slot holds", e);
        }
    }, 30000);

    return () => window.clearInterval(timerId);
}, []);

    const groups = useMemo(() => groupHolds(holds), [holds]);
    // Added by Shweta - Sales Team Lead release request count
const requests = useMemo(
    () =>
        groups.filter(group =>
            group.slots.some(slot => {
                const reason = slot.releaseRequestReason?.trim();

                return reason &&
                    reason !== "Alternate slot awaiting recruiter confirmation";
            })
        ).length,
    [groups]
);
    const submitRelease = async reason => {
        try {
            setBusy(true);
            await releaseSchedulerHold(target.holdId, reason);
            showToast("Slot hold released successfully.", "success");
            setTarget(null);
            await load();
        } catch (e) {
            showToast(e?.response?.data?.message || "Unable to release this hold.", "error");
        } finally {
            setBusy(false);
        }
    };

    // Added by Shweta - Hide Slot Hold section on Team Lead dashboard
// when there are no active holds.
if (dashboardMode && !loading && !error && groups.length === 0) {
    return null;
}

    return (
       <div className={`sales-page ssx-page ssx-compact ${
    dashboardMode ? "ssx-slot-holds-dashboard" : ""
}`}>
         

            {error && <div className="ssx-alert">{error} <button type="button" onClick={load}>Retry</button></div>}

            <section className="ssx-panel">
                <div className="ssx-panel-head">
                    <div>
                        <h2>Active holds <span className="hl-count">{groups.length}</span></h2>
                        <p>{requests ? `${requests} waiting for your review. ` : ""}</p>
                    </div>
                </div>
                {loading ? (
                    <div className="ssx-empty">Loading holds…</div>
                ) : !groups.length ? (
                    <div className="ssx-empty">No active slot holds need review.</div>
                ) : (
                    <SalesHoldList groups={groups} mode="lead" onRelease={setTarget} />
                )}
            </section>

            {target && (
                <ReasonDialog
                    title="Release this slot hold"
                    subtitle={`${target.studentName || "Candidate"} · ${target.clientName || "Client"} · ${slotDate(target.slotStart)}, ${slotTime(target.slotStart)} – ${slotTime(target.slotEnd)}`}
                    label="Reason for releasing"
                    placeholder="e.g. Recruiter confirmed another slot"
                    confirmText="Release hold"
                    danger
                    busy={busy}
                    onCancel={() => setTarget(null)}
                    onSubmit={submitRelease}
                />
            )}
      </div>
    );
}

export default SalesInterviewHoldManagementPage;