import { useCallback, useEffect, useMemo, useState } from "react";
import {
    useSearchParams
} from "react-router-dom";
import { useToast } from "../../shared/components/ToastContext";
import {
    getSalesEmployeeDashboard,
    getActiveSchedulerHolds,
    getSchedulerClients,
    requestSchedulerHoldRelease,
    confirmSchedulerHold,
     releaseOwnSchedulerHold
} from "../services/salesService";
import SalesInterviewBookingForm from "../components/SalesInterviewBookingForm";
import SalesRoomSchedule from "../components/SalesRoomSchedule";
import "../styles/interviewScheduler.css";
import SalesHoldList, { ReasonDialog, groupHolds } from "../components/SalesHoldList";
import "../styles/schedulerPage.css";

const getList = (response, keys = []) => {
    const data = response?.data;
    if (Array.isArray(data)) return data;
    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key];
    }
    return [];
};

function SalesInterviewSchedulerPage() {
    const { showToast } = useToast();
    const [students, setStudents] = useState([]);
    const [holds, setHolds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [selectedHold, setSelectedHold] = useState(null);
    const [tab, setTab] = useState("calendar");
    const [roomScheduleRefresh, setRoomScheduleRefresh] = useState(0);
   const [releaseTarget, setReleaseTarget] = useState(null);
    const [clients, setClients] = useState([]);
    const [releaseBusy, setReleaseBusy] = useState(false);
    const [busyHoldId, setBusyHoldId] = useState(null);
    const [searchParams, setSearchParams] = useSearchParams();
    const requestedStudentId = searchParams.get("studentPersonId");
 const storedPersonId = localStorage.getItem("personId");

const currentPersonId =
    storedPersonId && Number.isFinite(Number(storedPersonId))
        ? Number(storedPersonId)
        : null;
    const myStudentIds = useMemo(
        () => new Set(students.map(s => String(s.studentPersonId))),
        [students]
    );

    useEffect(() => {
        if (!requestedStudentId || loading) return;

        const student = students.find(
            s => String(s.studentPersonId) === String(requestedStudentId)
        );

        if (student) {
            setSelectedStudent(student);
            setSelectedHold(null);
            setShowForm(true);
        } else {
            showToast(
                "This candidate is not assigned to your Sales account.",
                "error"
            );
        }

        setSearchParams({}, { replace: true });
    }, [
        requestedStudentId,
        students,
        loading,
        setSearchParams,
        showToast
    ]);

    const holdGroups = useMemo(() => groupHolds(holds), [holds]);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [dashboard, activeHolds, clientList] = await Promise.all([
                getSalesEmployeeDashboard(),
                getActiveSchedulerHolds(),
                getSchedulerClients().catch(() => ({ data: [] }))
            ]);
            setClients(getList(clientList));
            setStudents(getList(dashboard, ["students", "assignedStudents", "myStudents"]));
            setHolds(getList(activeHolds));
        } catch (e) {
            console.error("Sales scheduler load failed", e);
            setError(e?.response?.data?.message || "Unable to load the scheduler. Please refresh the page.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);
    // Added by Shweta - Refresh active holds without blocking the scheduler UI
useEffect(() => {
    const refreshActiveHolds = async () => {
        try {
            const response = await getActiveSchedulerHolds();
            setHolds(getList(response));
        } catch (e) {
            console.error("Unable to refresh active slot holds", e);
        }
    };

    const timerId = window.setInterval(refreshActiveHolds, 30000);

    return () => window.clearInterval(timerId);
}, []);

    const openNew = (student = null, hold = null) => {
        setSelectedStudent(student);
        setSelectedHold(hold);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setSelectedStudent(null);
        setSelectedHold(null);
    };

    const handleSuccess = async message => {
        closeForm();
        showToast(message, "success");
        setRoomScheduleRefresh(current => current + 1);
        await loadData();
    };

    // Names fall back to the lists we already have if the API only returns ids.
    const lookups = useMemo(() => ({
        student: id => students.find(s => String(s.studentPersonId) === String(id))?.studentName,
        client: id => clients.find(c => String(c.clientId) === String(id))?.name
    }), [students, clients]);

 // Added by Shweta - Handle own-slot release and Team Lead release requests
const submitReleaseRequest = async (reason) => {
    if (!reason?.trim() || !releaseTarget) return;

    try {
        setReleaseBusy(true);

        if (releaseTarget.action === "own-release") {
            await releaseOwnSchedulerHold(
                releaseTarget.holdId,
                reason.trim()
            );

            showToast("Your held slot has been released.", "success");
        } else {
            await requestSchedulerHoldRelease(
                releaseTarget.holdId,
                reason.trim()
            );

            showToast("Release request sent to the Team Lead.", "success");
        }

        setReleaseTarget(null);
        await loadData();
    } catch (e) {
        showToast(
            e?.response?.data?.message ||
                (
                    releaseTarget.action === "own-release"
                        ? "Unable to release this slot."
                        : "Unable to request release for this slot."
                ),
            "error"
        );
    } finally {
        setReleaseBusy(false);
    }
};
    const confirmSlot = async (slot) => {
        if (!slot?.holdId || busyHoldId) return;

        try {
            setBusyHoldId(slot.holdId);

            await confirmSchedulerHold(slot.holdId);

            showToast("Interview scheduled successfully.", "success");
            setRoomScheduleRefresh(current => current + 1);

            // Refresh dashboard and active holds after confirmation.
            await loadData();
        } catch (e) {
            showToast(
                e?.response?.data?.message ||
                    "Unable to confirm this slot. Refresh and try again.",
                "error"
            );

            await loadData();
        } finally {
            setBusyHoldId(null);
        }
    };

    return (
        <main className="sales-page ssx-page ssx-compact">
            <header className="ssx-page-header">
                <div>
                    <h1>Interview scheduler</h1>
                    <p>Plan interviews, coordinate recruiter responses, and hold alternate time slots.</p>
                </div>
                <button className="ssx-btn ssx-btn-primary ssx-new-btn" type="button" onClick={() => openNew()} disabled={!students.length}>
                    ＋ Schedule interview
                </button>
            </header>

            {error && (
                <div className="ssx-alert ssx-page-alert">
                    {error}
                    <button type="button" onClick={loadData}>Retry</button>
                </div>
            )}

            <nav className="ssx-tabs" aria-label="Scheduler sections">
                <button type="button" className={tab === "calendar" ? "active" : ""} onClick={() => setTab("calendar")}>
                    Calendar
                </button>
                <button type="button" className={tab === "holds" ? "active" : ""} onClick={() => setTab("holds")}>
                    Slot holds <span>{holdGroups.length}</span>
                </button>
            </nav>

            {tab === "calendar" && (
                <section className="ssx-panel">
                    <SalesRoomSchedule myStudentIds={myStudentIds} refreshKey={roomScheduleRefresh} />
                </section>
            )}

            {tab === "holds" && (
                <section className="ssx-panel">
                    <div className="ssx-panel-head">
                        <div>
                            <h2>Active slot holds</h2>
                            <p>Held times stay blocked until a slot is confirmed or the Team Lead releases them.</p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="ssx-empty">Loading holds…</div>
                    ) : !holdGroups.length ? (
                        <div className="ssx-empty">There are no active slot holds.</div>
                    ) : (
                     <SalesHoldList
    groups={holdGroups}
    mode="employee"
    lookups={lookups}
    currentPersonId={currentPersonId}
    onConfirm={confirmSlot}
    onRequestRelease={(slot) =>
        setReleaseTarget({
            ...slot,
            action: "request-release"
        })
    }
    onReleaseOwn={(slot) =>
        setReleaseTarget({
            ...slot,
            action: "own-release"
        })
    }
    busyHoldId={busyHoldId}
/>
                    )}
                </section>
            )}
{releaseTarget && (
    <ReasonDialog
        title={
            releaseTarget.action === "own-release"
                ? "Release your held slot"
                : "Request release for this slot"
        }
        subtitle={`${releaseTarget.studentName || "Candidate"} · ${
            releaseTarget.clientName || "Client"
        } · ${releaseTarget.slotStart?.slice(0, 10)} · ${
            releaseTarget.slotStart?.slice(11, 16)
        } – ${releaseTarget.slotEnd?.slice(11, 16)}`}
        label={
            releaseTarget.action === "own-release"
                ? "Reason for releasing this slot"
                : "Why should the Team Lead release this slot?"
        }
        placeholder={
            releaseTarget.action === "own-release"
                ? "Enter the reason for releasing this slot"
                : "e.g. Recruiter confirmed a different time"
        }
        confirmText={
            releaseTarget.action === "own-release"
                ? "Release slot"
                : "Send request"
        }
        initial={
            releaseTarget.action === "own-release"
                ? ""
                : releaseTarget.releaseRequestReason || ""
        }
        busy={releaseBusy}
        onCancel={() => setReleaseTarget(null)}
        onSubmit={submitReleaseRequest}
    />
)}

            {showForm && (
                <SalesInterviewBookingForm
                    students={students}
                    initialStudent={selectedStudent}
                    initialHold={selectedHold}
                    onSuccess={handleSuccess}
                    onClose={closeForm}
                />
            )}
        </main>
    );
}

export default SalesInterviewSchedulerPage;