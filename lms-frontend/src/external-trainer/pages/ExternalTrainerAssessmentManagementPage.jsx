import { useEffect, useMemo, useState } from "react";
import { FiChevronDown, FiChevronRight, FiClock, FiSearch, FiRefreshCw, FiBookOpen } from "react-icons/fi";
import meetingService from "../../shared/services/meetingService";
import studentAssessmentService from "../../student/services/studentAssessmentService";
import { getBatchDetails } from "../../batch/services/batchService";
import { formatUtcDateTime, parseUtcDateTime } from "../../shared/utils/formatDate";
import "../style/external-trainer-assessment-management.css";

const normalize = (value) => String(value ?? "").trim().toLowerCase();
const keyFor = (meeting) => `${meeting.batchId}:${meeting.studentPersonId}:${meeting.assessmentWeek}`;

function getBatchName(batch) {
    return batch?.batchName || batch?.name || batch?.batchCode || batch?.code || `Batch ${batch?.batchId ?? batch?.id ?? ""}`;
}

function getStudentName(meeting) {
    return meeting.studentName || meeting.studentFullName || `Student ${meeting.studentPersonId}`;
}

function getAssessmentState(meeting, results, now) {
    const completedResult = results.some((item) => String(item?.status || "").toUpperCase() === "COMPLETED");
    if (completedResult) return "COMPLETED";
    const scheduled = parseUtcDateTime(meeting.scheduledAt);
    if (scheduled && scheduled.getTime() > now) return "UPCOMING";
    if (scheduled && scheduled.getTime() <= now) return "PENDING_RESULT";
    return "SCHEDULED";
}

export default function ExternalTrainerAssessmentManagementPage() {
    const [meetings, setMeetings] = useState([]);
    const [batchNames, setBatchNames] = useState({});
    const [resultsByKey, setResultsByKey] = useState({});
    const [expandedBatches, setExpandedBatches] = useState({});
    const [expandedStudents, setExpandedStudents] = useState({});
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [now, setNow] = useState(Date.now());
    const [selectedResult, setSelectedResult] = useState(null);

    const loadData = async () => {
        setLoading(true);
        setError("");
        try {
            const response = await meetingService.getAssignedAssessmentRequests();
            const assigned = Array.isArray(response?.data) ? response.data : [];
            const relevant = assigned.filter((item) =>
                item?.meetingType === "BATCH_ASSESSMENT" &&
                !["REJECTED", "CANCELLED"].includes(String(item?.status || "").toUpperCase())
            );
            setMeetings(relevant);

            const batchIds = [...new Set(relevant.map((item) => item.batchId).filter(Boolean))];
            const nameEntries = await Promise.all(batchIds.map(async (batchId) => {
                try {
                    const batchResponse = await getBatchDetails(batchId);
                    const batch = batchResponse?.data;
                    return [String(batchId), getBatchName({ ...batch, batchId })];
                } catch (batchError) {
                    console.warn(`Unable to load batch ${batchId}`, batchError);
                    return [String(batchId), `Batch ${batchId}`];
                }
            }));
            setBatchNames(Object.fromEntries(nameEntries));

            const uniqueAssessments = [...new Map(relevant.map((item) => [keyFor(item), item])).values()];
            const resultEntries = await Promise.all(uniqueAssessments.map(async (item) => {
                try {
                    const resultResponse = await studentAssessmentService.getVisibleAssessmentResults(
                        item.studentPersonId,
                        item.batchId,
                        item.assessmentWeek
                    );
                    const list = Array.isArray(resultResponse) ? resultResponse : (Array.isArray(resultResponse?.data) ? resultResponse.data : []);
                    return [keyFor(item), list];
                } catch (resultError) {
                    // Keep the scheduled assessment visible even if no result exists yet.
                    if (resultError?.response?.status !== 404) console.warn("Unable to load assessment result", resultError);
                    return [keyFor(item), []];
                }
            }));
            setResultsByKey(Object.fromEntries(resultEntries));
        } catch (loadError) {
            console.error("Assessment Management load error", loadError);
            setError(loadError?.response?.data?.message || "Unable to load your assigned assessment records.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 60000);
        return () => window.clearInterval(timer);
    }, []);

    const assessments = useMemo(() => meetings.map((meeting) => {
        const results = resultsByKey[keyFor(meeting)] || [];
        return { ...meeting, results, state: getAssessmentState(meeting, results, now) };
    }), [meetings, resultsByKey, now]);

    const filtered = useMemo(() => assessments.filter((item) => {
        const haystack = [batchNames[String(item.batchId)], getStudentName(item), item.studentPersonId, item.assessmentWeek, `B${item.assessmentWeek}`, `V${item.assessmentWeek}`, item.meetingId].map(normalize).join(" ");
        const matchesSearch = !normalize(query) || haystack.includes(normalize(query));
        let matchesFilter = true;
        if (filter === "UPCOMING") matchesFilter = item.state === "UPCOMING";
        if (filter === "COMPLETED") matchesFilter = item.state === "COMPLETED";
        if (filter === "PAST") matchesFilter = item.state === "PENDING_RESULT" || item.state === "SCHEDULED";
        return matchesSearch && matchesFilter;
    }), [assessments, batchNames, query, filter]);

    const grouped = useMemo(() => {
        const batches = new Map();
        filtered.forEach((item) => {
            const id = String(item.batchId);
            if (!batches.has(id)) batches.set(id, { id, name: batchNames[id] || `Batch ${id}`, students: new Map() });
            const batch = batches.get(id);
            const studentId = String(item.studentPersonId);
            if (!batch.students.has(studentId)) batch.students.set(studentId, { id: studentId, name: getStudentName(item), assessments: [] });
            batch.students.get(studentId).assessments.push(item);
        });
        return [...batches.values()].map((batch) => ({ ...batch, students: [...batch.students.values()] }));
    }, [filtered, batchNames]);

    const counts = useMemo(() => ({
        all: assessments.length,
        upcoming: assessments.filter((item) => item.state === "UPCOMING").length,
        completed: assessments.filter((item) => item.state === "COMPLETED").length,
        past: assessments.filter((item) => item.state === "PENDING_RESULT" || item.state === "SCHEDULED").length,
    }), [assessments]);

    const toggle = (setter, id) => setter((previous) => ({ ...previous, [id]: !previous[id] }));
    const stateLabel = (state) => ({ UPCOMING: "Upcoming", COMPLETED: "Result available", PENDING_RESULT: "Pending result", SCHEDULED: "Scheduled" }[state] || state);

    return (
        <main className="et-assessment-management">
            <header className="et-am-header">
                <div>
                    <h1>Assessment Management</h1>
                    <p>Review assessments and result history for your assigned batches.</p>
                </div>
                <button className="et-am-refresh" type="button" onClick={loadData} disabled={loading}><FiRefreshCw /> Refresh</button>
            </header>

            <section className="et-am-stats">
                {[ ["All assessments", counts.all], ["Upcoming", counts.upcoming], ["Completed", counts.completed], ["Past / pending result", counts.past] ].map(([label, count]) => (
                    <div className="et-am-stat" key={label}><strong>{count}</strong><span>{label}</span></div>
                ))}
            </section>

            <section className="et-am-toolbar">
                <label className="et-am-search"><FiSearch /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search batch, student, ID, B3, V1..." /></label>
                <div className="et-am-filters">
                    {[ ["ALL", "All"], ["UPCOMING", "Upcoming"], ["COMPLETED", "Completed"], ["PAST", "Past / pending result"] ].map(([value, label]) => (
                        <button type="button" key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>
                    ))}
                </div>
            </section>

            {error && <div className="et-am-alert">{error}</div>}
            {loading ? <div className="et-am-empty">Loading your assigned assessment records...</div> : grouped.length === 0 ? <div className="et-am-empty">No assessment records match your search or filter.</div> : (
                <section className="et-am-batches">
                    {grouped.map((batch) => (
                        <article className="et-am-batch" key={batch.id}>
                            <button type="button" className="et-am-batch-heading" onClick={() => toggle(setExpandedBatches, batch.id)}>
                                {expandedBatches[batch.id] ? <FiChevronDown /> : <FiChevronRight />}
                                <span><strong>{batch.name}</strong><small>{batch.students.length} student{batch.students.length === 1 ? "" : "s"} · {batch.students.reduce((total, student) => total + student.assessments.length, 0)} assessment records</small></span>
                            </button>
                            {expandedBatches[batch.id] && <div className="et-am-students">
                                {batch.students.map((student) => {
                                    const studentKey = `${batch.id}:${student.id}`;
                                    return <div className="et-am-student" key={studentKey}>
                                        <button type="button" className="et-am-student-heading" onClick={() => toggle(setExpandedStudents, studentKey)}>
                                            {expandedStudents[studentKey] ? <FiChevronDown /> : <FiChevronRight />}
                                            <span><strong>{student.name}</strong><small>Student ID: {student.id}</small></span>
                                            <span className="et-am-student-count">{student.assessments.length} record(s)</span>
                                        </button>
                                        {expandedStudents[studentKey] && <div className="et-am-records">
                                            {student.assessments.sort((a, b) => (a.assessmentWeek || 0) - (b.assessmentWeek || 0)).map((item) => (
                                                <div className="et-am-record" key={item.meetingId}>
                                                    <div className="et-am-record-main"><FiBookOpen /><span><strong>Week {item.assessmentWeek} Assessment</strong><small><FiClock /> {formatUtcDateTime(item.scheduledAt)} · Meeting #{item.meetingId}</small></span></div>
                                                    <span className={`et-am-status ${item.state.toLowerCase()}`}>{stateLabel(item.state)}</span>
                                                    {item.results.length > 0 && <button type="button" className="et-am-view" onClick={() => setSelectedResult({ item, results: item.results, student, batch })}>View result</button>}
                                                </div>
                                            ))}
                                        </div>}
                                    </div>;
                                })}
                            </div>}
                        </article>
                    ))}
                </section>
            )}

            {selectedResult && <div className="et-am-modal-backdrop" role="presentation" onClick={() => setSelectedResult(null)}>
                <section className="et-am-result-modal" role="dialog" aria-modal="true" aria-label="Assessment result" onClick={(event) => event.stopPropagation()}>
                    <div className="et-am-modal-heading"><div><h2>Assessment Result</h2><p>{selectedResult.batch.name} · {selectedResult.student.name} · Week {selectedResult.item.assessmentWeek}</p></div><button type="button" onClick={() => setSelectedResult(null)} aria-label="Close">×</button></div>
                    {selectedResult.results.map((result, index) => <div className="et-am-result" key={result.studentAssessmentId || index}>
                        {String(result.status || "").toUpperCase() === "COMPLETED" && <section className="et-am-performance-summary" aria-label="Assessment performance summary">
                            <div className="et-am-performance-card">
                                <span className="et-am-performance-label">Overall Average</span>
                                <strong>{Number.isFinite(Number(result.assessmentAverage)) ? `${Number(result.assessmentAverage).toFixed(2)} / 10` : "Not available"}</strong>
                            </div>
                            <div className="et-am-performance-card">
                                <span className="et-am-performance-label">Performance Level</span>
                                <strong className={`et-am-performance-level ${String(result.assessmentPerformanceLevel || "").toLowerCase()}`}>{result.assessmentPerformanceLevel || "Not available"}</strong>
                            </div>
                        </section>}
                        <div className="et-am-result-meta"><span>Attempt {index + 1}</span><span className={`et-am-status ${String(result.status || "").toLowerCase()}`}>{result.status || "Unknown"}</span><span>Completed: {formatUtcDateTime(result.completedAt)}</span></div>
                        {Array.isArray(result.topics) && result.topics.length > 0 ? <div className="et-am-topic-list">{result.topics.map((topic, topicIndex) => <div className="et-am-topic" key={topic.studentAssessmentTopicResultId || topic.curriculumTopicId || topicIndex}><strong>{topic.topicName || `Topic ${topicIndex + 1}`}</strong><span>{topic.performanceLevel || "-"}</span>{topic.comment && <p>{topic.comment}</p>}</div>)}</div> : <p className="et-am-no-topics">No topic-level result details were returned for this attempt.</p>}
                    </div>)}
                </section>
            </div>}
        </main>
    );
}
