import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
    getSalesEmployeeDashboard,
    getStudentInterviewHistory,
    getSchedulerStudentInterviewHistory,
    getAdminSalesEmployees,
    getAdminAssignedCandidates,
    getAdminInactiveCandidates,
    getAdminAssignmentInterviewHistory,
    getAdminStudentInterviewHistory,
    getAdminSchedulerStudentInterviewHistory,
    // Added by Shweta - 2026-10-24
    getSalesConfirmedOffers,
    getAdminSalesConfirmedOffers
} from "../services/salesService";
import StudentLayout from "../../student/layouts/StudentLayout";
import studentService from "../../student/services/studentService";
import { formatUtcDateTime } from "../../shared/utils/formatDate";
import "../styles/schedulerPage.css";

/* -------------------------------------------------------------------------
   Formatting & data helpers
   ---------------------------------------------------------------------- */

const formatLabel = (value) =>
    value
        ? String(value)
              .replaceAll("_", " ")
              .toLowerCase()
              .replace(/\b\w/g, (c) => c.toUpperCase())
        : "—";

// Added by Shweta - 2026-10-31
// Backend LocalDateTime values are UTC, so parse and display explicitly in UTC.
const parseUtcDateTime = (value) => {
    if (!value) return null;

    const text = String(value).trim();

    const normalized = text.includes("T")
        ? text
        : text.replace(" ", "T");

    const hasTimezone =
        /[zZ]$|[+-]\d{2}:\d{2}$/.test(normalized);

    const date = new Date(
        hasTimezone ? normalized : `${normalized}Z`
    );

    return Number.isNaN(date.getTime()) ? null : date;
};

// Added by Shweta - 2026-11-02
const formatDateTime = (value) => {
    if (!value) return "—";
    return formatUtcDateTime(value);
};
const getResponseList = (response) => {
    const data = response?.data;

    if (Array.isArray(data)) return data;

    if (Array.isArray(data?.interviews)) return data.interviews;
    if (Array.isArray(data?.bookings)) return data.bookings;
    if (Array.isArray(data?.myStudents)) return data.myStudents;
    if (Array.isArray(data?.students)) return data.students;
    if (Array.isArray(data?.content)) return data.content;

    return [];
};

const getInterviewId = (interview) =>
    interview?.interviewId ??
    interview?.schedulerInterviewId ??
    interview?.id;

const getStudentId = (student) =>
    student?.studentPersonId ??
    student?.personId ??
    student?.person?.personId;

const getStudentName = (student) =>
    student?.studentName ??
    student?.fullName ??
    student?.name ??
    student?.personName ??
    `Candidate ${getStudentId(student) ?? ""}`;

const getInitial = (student) =>
    getStudentName(student).trim().charAt(0).toUpperCase() || "C";

const getClientName = (interview) =>
    interview?.clientCompanyName ??
    interview?.clientName ??
    interview?.companyName ??
    interview?.client?.companyName ??
    "—";

const getRound = (interview) => {
    const roundNumber =
        interview?.roundNumber ?? interview?.interviewRoundNumber;

    if (roundNumber !== undefined && roundNumber !== null) {
        return `Round ${roundNumber}`;
    }

    return formatLabel(interview?.roundType ?? interview?.interviewType);
};

const getInterviewType = (interview) =>
    interview?.interviewType ?? interview?.roundType ?? interview?.type;

const getInterviewMode = (interview) =>
    interview?.interviewMode ?? interview?.mode;

const getInterviewFeedback = (interview) =>
    interview?.interviewFeedback ??
    interview?.feedback ??
    interview?.feedbackText ??
    interview?.salesFeedback ??
    interview?.interviewerFeedback ??
    interview?.notesFeedback ??
    "";

// Added by Shweta - 2026-11-28
const getInterviewCoordinatorFeedback = (interview) => {
    const feedback = interview?.interviewCoordinatorFeedback;

    return typeof feedback === "string"
        ? feedback.trim()
        : "";
};
const getInterviewNotes = (interview) =>
    interview?.notes ??
    interview?.interviewNotes ??
    interview?.description ??
    "";

const getStart = (interview) =>
    interview?.scheduledStart ?? interview?.scheduledAt;

const mergeInterviewRecords = (schedulerRecords, historyRecords) => {
    const merged = new Map();

    // General history API records may contain saved feedback.
    historyRecords.forEach((interview) => {
        const id = getInterviewId(interview);

        if (id !== undefined && id !== null) {
            merged.set(String(id), { ...interview });
        }
    });

    // Scheduler API records provide the scheduling/client details.
    schedulerRecords.forEach((interview) => {
        const id = getInterviewId(interview);

        if (id === undefined || id === null) {
            merged.set(`scheduler-${merged.size}`, { ...interview });
            return;
        }

        const key = String(id);
        const existing = merged.get(key) || {};

        merged.set(key, {
            ...existing,
            ...interview,

            // Preserve saved feedback when the scheduler response
            // does not include it.
            offerReceivedDate:
                interview.offerReceivedDate ?? existing.offerReceivedDate ?? null,

            interviewFeedback:
                interview.interviewFeedback ??
                existing.interviewFeedback ??
                existing.feedback ??
                existing.feedbackText ??
                "",

            // Added by Shweta - 2026-11-28
            // Preserve current Interview Coordinator feedback across APIs.
            interviewCoordinatorFeedback:
                interview.interviewCoordinatorFeedback ??
                existing.interviewCoordinatorFeedback ??
                "",

            feedback:
                interview.feedback ??
                existing.feedback ??
                existing.interviewFeedback ??
                existing.feedbackText ??
                ""
        });
    });

    return Array.from(merged.values()).sort((a, b) => {
      const firstDate =
    parseUtcDateTime(getStart(a))?.getTime() ?? 0;

const secondDate =
    parseUtcDateTime(getStart(b))?.getTime() ?? 0;

        return secondDate - firstDate;
    });
};

/* -------------------------------------------------------------------------
   Small presentational components
   ---------------------------------------------------------------------- */

function SearchIcon() {
    return (
        <svg
            className="sch-search-icon"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.5 13.5 17 17" />
        </svg>
    );
}

function ChevronIcon() {
    return (
        <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="m5 8 5 5 5-5" />
        </svg>
    );
}

function Badge({ kind, value }) {
    const key = String(value ?? "").toLowerCase();

    return (
        <span className={`sched-badge ${kind}-${key}`}>
            {formatLabel(value)}
        </span>
    );
}

function DetailItem({ label, children }) {
    return (
        <div className="sch-detail-item">
            <span>{label}</span>
            <strong>{children}</strong>
        </div>
    );
}

function Metric({ label, value, tone }) {
    return (
        <div className="sch-metric">
            <span className="sch-metric-label">{label}</span>
            <span
                className={`sch-metric-value${tone ? ` is-${tone}` : ""}`}
            >
                {value}
            </span>
        </div>
    );
}

/* -------------------------------------------------------------------------
   Main component
   ---------------------------------------------------------------------- */

function SalesInterviewHistoryContent({
    studentPersonId,
    refreshKey = 0,
    onComplete,
    studentMode = false,
    studentData = null,
    adminMode = false
}) {
    const navigate = useNavigate();
const location = useLocation();
    const [students, setStudents] = useState([]);
    // Added by Shweta - 2026-10-26: Admin historical assignments.
    const [inactiveStudents, setInactiveStudents] = useState([]);
    const [salesEmployees, setSalesEmployees] = useState([]);
    const [selectedSalesEmployeeId, setSelectedSalesEmployeeId] = useState("");
    const [expandedStudentId, setExpandedStudentId] = useState(null);
    const [activeAdminSection, setActiveAdminSection] = useState("ACTIVE");
    const [interviewsByStudent, setInterviewsByStudent] = useState({});
    const [loadingStudents, setLoadingStudents] = useState(true);
    const [loadingStudentHistory, setLoadingStudentHistory] = useState({});
    const [studentErrors, setStudentErrors] = useState({});
    const [pageError, setPageError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedInterview, setSelectedInterview] = useState(null);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    // Added by Shweta - 2026-10-24: confirmed offers, independent of ACTIVE candidates.
    const [confirmedOffers, setConfirmedOffers] = useState([]);
    const [loadingConfirmedOffers, setLoadingConfirmedOffers] = useState(false);
    const [confirmedOffersError, setConfirmedOffersError] = useState("");
    const [offerSearch, setOfferSearch] = useState("");
    const [offersRefreshKey, setOffersRefreshKey] = useState(0);

    // When studentPersonId is supplied, retain support for the
    // existing single-student usage of this component.
    const singleStudentMode =
        studentPersonId !== undefined &&
        studentPersonId !== null &&
        String(studentPersonId).trim() !== "";

    useEffect(() => {
        let cancelled = false;

        const loadCandidates = async () => {
            try {
                setLoadingStudents(true);
                setPageError("");

                if (adminMode) {
                    const response = await getAdminSalesEmployees();

                    if (!cancelled) {
                        setSalesEmployees(getResponseList(response));
                        setStudents([]);
                        setExpandedStudentId(null);
                    }

                    return;
                }

                if (studentMode) {
                    const response = await studentService.getInterviews();
                    const interviews = getResponseList(response);

                    const personId =
                        studentData?.personId ??
                        studentData?.studentPersonId;

                    const student = {
                        studentPersonId: personId,
                        studentName:
                            studentData?.name ??
                            studentData?.fullName ??
                            "My Interviews"
                    };

                    if (!cancelled) {
                        setStudents([student]);
                        setInterviewsByStudent({
                            [personId ?? "self"]: interviews
                        });
                        setExpandedStudentId(personId ?? "self");
                    }

                    return;
                }

                if (singleStudentMode) {
                    setStudents([
                        {
                            studentPersonId: Number(studentPersonId),
                            studentName: `Candidate ${studentPersonId}`
                        }
                    ]);
                    return;
                }

                const response = await getSalesEmployeeDashboard();
                const dashboard = response?.data;

                const candidates = Array.isArray(dashboard?.myStudents)
                    ? dashboard.myStudents
                    : Array.isArray(dashboard?.students)
                      ? dashboard.students
                      : [];

                if (!cancelled) {
                    setStudents(candidates);
                }
            } catch (error) {
                console.error("Interview history loading failed:", error);

                if (!cancelled) {
                    setPageError(
                        studentMode
                            ? "Unable to load your interviews. Please try again."
                            : adminMode
                              ? "Unable to load Sales employees. Please try again."
                              : "Unable to load assigned candidates. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingStudents(false);
                }
            }
        };

        loadCandidates();

        return () => {
            cancelled = true;
        };
    }, [
        studentPersonId,
        singleStudentMode,
        refreshKey,
        studentMode,
        studentData,
        adminMode
    ]);

    // Added by Shweta - 2026-10-26
    // Admin sees current assignments and ended assignment history separately.
    useEffect(() => {
        if (!adminMode) return undefined;
        let cancelled = false;
        setStudents([]);
        setInactiveStudents([]);
        setInterviewsByStudent({});
        setExpandedStudentId(null);
        setStudentErrors({});
        setPageError("");
        if (!selectedSalesEmployeeId) {
            setLoadingStudents(false);
            return undefined;
        }
        const loadAdminCandidates = async () => {
            setLoadingStudents(true);
            try {
                const [activeResponse, inactiveResponse] = await Promise.all([
                    getAdminAssignedCandidates(selectedSalesEmployeeId),
                    getAdminInactiveCandidates(selectedSalesEmployeeId)
                ]);
                if (!cancelled) {
                    setStudents(getResponseList(activeResponse));
                    setInactiveStudents(getResponseList(inactiveResponse));
                }
            } catch (error) {
                console.error("Admin Sales candidate loading failed:", error);
                if (!cancelled) {
                    setPageError(error?.response?.data?.message ||
                        "Unable to load active and inactive candidates for the selected Sales employee.");
                }
            } finally {
                if (!cancelled) setLoadingStudents(false);
            }
        };
        loadAdminCandidates();
        return () => { cancelled = true; };
    }, [adminMode, selectedSalesEmployeeId, refreshKey]);

    // Added by Shweta - 2026-10-24
    // Query confirmed offers separately: dashboard/admin assigned candidates are ACTIVE-only.
    useEffect(() => {
        if (studentMode || singleStudentMode) return undefined;
        if (adminMode && !selectedSalesEmployeeId) {
            setConfirmedOffers([]);
            setConfirmedOffersError("");
            return undefined;
        }

        let cancelled = false;
        const loadConfirmedOffers = async () => {
            setLoadingConfirmedOffers(true);
            setConfirmedOffersError("");
            setConfirmedOffers([]);
            try {
                const response = adminMode
                    ? await getAdminSalesConfirmedOffers(selectedSalesEmployeeId)
                    : await getSalesConfirmedOffers();
                if (!cancelled) {
                    setConfirmedOffers(getResponseList(response));
                }
            } catch (error) {
                if (!cancelled) {
                    setConfirmedOffersError(
                        error?.response?.data?.message ||
                        "Unable to load confirmed offer history."
                    );
                }
            } finally {
                if (!cancelled) setLoadingConfirmedOffers(false);
            }
        };
        loadConfirmedOffers();
        return () => { cancelled = true; };
    }, [adminMode, studentMode, singleStudentMode,
        selectedSalesEmployeeId, refreshKey, offersRefreshKey]);

    const filteredConfirmedOffers = useMemo(() => {
        const query = offerSearch.trim().toLowerCase();
        if (!query) return confirmedOffers;
        return confirmedOffers.filter((offer) =>
            [offer.studentName, offer.studentPersonId, getClientName(offer),
             offer.jobTitle, offer.externalJobId]
                .some((value) => String(value ?? "").toLowerCase().includes(query))
        );
    }, [confirmedOffers, offerSearch]);

    const visibleStudents = adminMode && activeAdminSection === "INACTIVE"
        ? inactiveStudents : students;

    const filteredStudents = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();

        if (!query) return visibleStudents;

        return visibleStudents.filter((student) => {
            const name = getStudentName(student).toLowerCase();
            const id = String(getStudentId(student) ?? "");

            return name.includes(query) || id.includes(query);
        });
    }, [visibleStudents, searchTerm]);

    const getHistoryKey = (student) => {
        if (adminMode) {
            const assignmentId = student?.salesStudentAssignmentId;
            return assignmentId == null ? null : `assignment-${assignmentId}`;
        }
        return String(getStudentId(student) ?? "");
    };

    const loadStudentInterviews = async (student) => {
        const studentId = getStudentId(student);
        const historyKey = getHistoryKey(student);
        if (!studentId || !historyKey) return;

        setLoadingStudentHistory((previous) => ({
            ...previous,
            [historyKey]: true
        }));

        setStudentErrors((previous) => ({
            ...previous,
            [historyKey]: ""
        }));

        try {
            if (studentMode) {
                try {
                    const response = await studentService.getInterviews();
                    const interviews = getResponseList(response);

                    setInterviewsByStudent((previous) => ({
                        ...previous,
                        [historyKey]: interviews
                    }));
                } catch (error) {
                    console.error("Student interview history loading failed:", error);

                    setStudentErrors((previous) => ({
                        ...previous,
                        [historyKey]: "Unable to load your interview history."
                    }));
                } finally {
                    setLoadingStudentHistory((previous) => ({
                        ...previous,
                        [historyKey]: false
                    }));
                }

                return;
            }

            if (adminMode) {
                const response = await getAdminAssignmentInterviewHistory(
                    selectedSalesEmployeeId,
                    student.salesStudentAssignmentId
                );
                setInterviewsByStudent((previous) => ({
                    ...previous,
                    [historyKey]: getResponseList(response)
                }));
                return;
            }

            const historyRequest = getStudentInterviewHistory(studentId);

            const schedulerRequest = getSchedulerStudentInterviewHistory(studentId);

            const [historyResult, schedulerResult] = await Promise.allSettled([
                historyRequest,
                schedulerRequest
            ]);

            const historyRecords =
                historyResult.status === "fulfilled"
                    ? getResponseList(historyResult.value)
                    : [];

            const schedulerRecords =
                schedulerResult.status === "fulfilled"
                    ? getResponseList(schedulerResult.value)
                    : [];

            if (
                historyResult.status === "rejected" &&
                schedulerResult.status === "rejected"
            ) {
                throw historyResult.reason;
            }

            const interviews = mergeInterviewRecords(
                schedulerRecords,
                historyRecords
            );

            setInterviewsByStudent((previous) => ({
                ...previous,
                [historyKey]: interviews
            }));
        } catch (error) {
            console.error("Interview history loading failed:", error);

            setStudentErrors((previous) => ({
                ...previous,
                [historyKey]: "Unable to load interview history."
            }));
        } finally {
            setLoadingStudentHistory((previous) => ({
                ...previous,
                [historyKey]: false
            }));
        }
    };

    const toggleCandidate = async (student) => {
        const historyKey = getHistoryKey(student);
        if (!historyKey) return;
        if (String(expandedStudentId) === String(historyKey)) {
            setExpandedStudentId(null);
            return;
        }
        setExpandedStudentId(historyKey);
        if (!Object.prototype.hasOwnProperty.call(interviewsByStudent, historyKey)) {
            await loadStudentInterviews(student);
        }
    };

    const openInterviewDetails = async (student, interview) => {
        setSelectedStudent(student);
        setSelectedInterview(interview);
        setLoadingDetails(true);

        try {
            if (studentMode) {
                setLoadingDetails(false);
                return;
            }

            const id = getStudentId(student);
            if (adminMode && student?.salesStudentAssignmentId != null) {
                const response = await getAdminAssignmentInterviewHistory(
                    selectedSalesEmployeeId, student.salesStudentAssignmentId
                );
                const records = getResponseList(response);
                const fresh = records.find((item) =>
                    String(getInterviewId(item)) === String(getInterviewId(interview))
                );
                if (fresh) setSelectedInterview({ ...interview, ...fresh });
                setInterviewsByStudent((previous) => ({
                    ...previous, [getHistoryKey(student)]: records
                }));
                return;
            }
            // Confirmed offers may not have an assignment ID; keep their
            // original Admin detail behavior for backward compatibility.

            const historyRequest = adminMode
                ? getAdminStudentInterviewHistory(selectedSalesEmployeeId, id)
                : getStudentInterviewHistory(id);

            const schedulerRequest = adminMode
                ? getAdminSchedulerStudentInterviewHistory(selectedSalesEmployeeId, id)
                : getSchedulerStudentInterviewHistory(id);

            const [historyResult, schedulerResult] = await Promise.allSettled([
                historyRequest,
                schedulerRequest
            ]);

            const historyRecords =
                historyResult.status === "fulfilled"
                    ? getResponseList(historyResult.value)
                    : [];

            const schedulerRecords =
                schedulerResult.status === "fulfilled"
                    ? getResponseList(schedulerResult.value)
                    : [];

            const allInterviews = mergeInterviewRecords(
                schedulerRecords,
                historyRecords
            );

            const targetId = getInterviewId(interview);

            const freshInterview = allInterviews.find(
                (item) => String(getInterviewId(item)) === String(targetId)
            );

            if (freshInterview) {
                setSelectedInterview(freshInterview);

                setInterviewsByStudent((previous) => ({
                    ...previous,
                    [id]: allInterviews
                }));
            }
        } catch (error) {
            console.error("Refreshing interview details failed:", error);
        } finally {
            setLoadingDetails(false);
        }
    };
// Added by Shweta - 2026-11-06
// Open the exact interview selected from the student dashboard.
useEffect(() => {

    if (!studentMode || selectedInterview) {
        return;
    }

    const requestedInterviewId =
        location.state?.openInterviewId;

    if (requestedInterviewId == null) {
        return;
    }

    const allInterviews =
        Object.values(interviewsByStudent).flat();

    const interview = allInterviews.find(
        (item) =>
            String(getInterviewId(item)) ===
            String(requestedInterviewId)
    );

    if (!interview || !students.length) {
        return;
    }

    setSelectedStudent(students[0]);
    setSelectedInterview(interview);

    // Prevent reopening the same detail after navigating back.
    navigate(location.pathname, {
        replace: true,
        state: null
    });

}, [
    studentMode,
    selectedInterview,
    location.state,
    location.pathname,
    interviewsByStudent,
    students,
    navigate
]);
    const closeInterviewDetails = () => {
        setSelectedInterview(null);
        setSelectedStudent(null);
        setLoadingDetails(false);
    };

    const details = selectedInterview || {};

    // Added by Shweta - 2026-11-12
    // Only actual saved interview feedback should be displayed.
    const submittedInterviewFeedback = String(
        details.interviewFeedback ??
        details.feedback ??
        details.feedbackText ??
        details.salesFeedback ??
        details.interviewerFeedback ??
        ""
    ).trim();

    const interviewCoordinatorFeedback =
        getInterviewCoordinatorFeedback(details);

    const loadedInterviews = Object.values(interviewsByStudent).flat();
    const totalInterviews = loadedInterviews.length;
    const completedInterviews = loadedInterviews.filter(
        (interview) => interview.status === "COMPLETED"
    ).length;
    const passedInterviews = loadedInterviews.filter(
        (interview) => interview.result === "PASSED"
    ).length;
    const failedInterviews = loadedInterviews.filter(
        (interview) => interview.result === "FAILED"
    ).length;

    /* ------------------------------ Detail view ------------------------ */

    if (selectedInterview) {
        return (
            
            <section className="sched-card sch-history-page">
            <button
    type="button"
    className="sched-btn sched-btn-sm sch-back-btn"
    onClick={closeInterviewDetails}
    style={{ marginBottom: "-20px" , marginTop:"-30px" , background:"#eff2f5", borderColor: "#295aa4", color:"#295aa4"}}
>
    ← Back
</button>
                <div className="sched-card-head sch-history-header">
                   

                    {loadingDetails && (
                        <span
                            className="sch-history-refreshing"
                            role="status"
                        >
                            Refreshing details…
                        </span>
                    )}
                </div>

                <div className="sch-detail-candidate">
                    <div className="sch-detail-avatar" aria-hidden="true">
                        {getInitial(selectedStudent)}
                    </div>

                    <div>
                        <h3 style={{fontSize:"15px"}}>{getStudentName(selectedStudent)}</h3>
                        {!studentMode && (
                            <p>
                                Candidate ID: {getStudentId(selectedStudent) ?? "—"}
                            </p>
                        )}
                    </div>

                    <div className="sch-detail-badges">
                        <Badge kind="status" value={details.status} />
                        <Badge kind="result" value={details.result} />
                    </div>
                </div>

                 <div className="sch-detail-group">
    <h3 className="sch-detail-group-title">
        Client &amp; role
    </h3>

    <div className="sch-detail-grid">

        <DetailItem label="Client">
            {getClientName(details)}
        </DetailItem>

        <DetailItem label="Designation">
            {details.jobTitle ??
                details.clientJobTitle ??
                "—"}
        </DetailItem>

        {/* Added by Shweta - 2026-11-12 */}
        {/* Internal Sales/Recruiter/Job details are not for Candidates. */}

        {!studentMode && (
            <>
                <DetailItem label="Client job ID">
                    {details.externalJobId ??
                        details.clientJobId ??
                        "—"}
                </DetailItem>

                <DetailItem label="Sales Executive">
                    {details.salesPersonName ??
                        details.salesEmployeeName ??
                        "—"}
                </DetailItem>

                <DetailItem label="Recruiter">
                    {details.contactName ??
                        details.recruiterName ??
                        details.interviewerName ??
                        "—"}
                </DetailItem>

                <DetailItem label="Recruiter email">
                    {details.contactEmail ??
                        details.recruiterEmail ??
                        details.contact?.email ??
                        details.recruiter?.email ??
                        "—"}
                </DetailItem>
            </>
        )}

    </div>
</div>
                {/* Added by Shweta - 2026-10-24: confirmed offer in existing detail view. */}
                {details.offerReceivedDate && (
                    <div className="sch-detail-group">
                        <h3 className="sch-detail-group-title">Confirmed offer</h3>
                        <div className="sch-detail-grid">
                            <DetailItem label="Offer client">{getClientName(details)}</DetailItem>
                            <DetailItem label="Offer received date">
                                {String(details.offerReceivedDate).slice(0, 10)}
                            </DetailItem>
                            <DetailItem label="Offer status">Confirmed</DetailItem>
                        </div>
                    </div>
                )}

                <div className="sch-detail-group">
                    <h3 className="sch-detail-group-title">Schedule</h3>

                    <div className="sch-detail-grid">
                        <DetailItem label="Round">{getRound(details)}</DetailItem>

                        <DetailItem label="Interview type">
                            {formatLabel(getInterviewType(details))}
                        </DetailItem>

                        <DetailItem label="Mode">
                            {formatLabel(getInterviewMode(details))}
                        </DetailItem>

                        <DetailItem label="Scheduled start">
                            {formatDateTime(getStart(details))}
                        </DetailItem>

                        <DetailItem label="Scheduled end">
                            {formatDateTime(
                                details.scheduledEnd ?? details.scheduledEndAt
                            )}
                        </DetailItem>

                        <DetailItem label="Duration">
                            {details.durationMinutes
                                ? `${details.durationMinutes} minutes`
                                : "—"}
                        </DetailItem>
                    </div>
                </div>

                <div className="sch-detail-section">
                    <h3>Meeting information</h3>

                    <div className="sch-detail-content">
                        {details.meetingLink ? (
                            <a
                                href={details.meetingLink}
                                target="_blank"
                                rel="noreferrer"
                                className="sch-detail-link"
                            >
                                Open meeting link
                            </a>
                        ) : (
                            <p>No meeting link provided.</p>
                        )}
                    </div>
                </div>

                <div className="sch-detail-section">
                    <h3>Interview notes</h3>
                    <div className="sch-detail-content sch-detail-prewrap">
                        {getInterviewNotes(details) ||
                            "No interview notes available."}
                    </div>
                </div>

              {/* Added by Shweta - 2026-11-12 */}
{/* Render Interview Coordinator feedback only after actual submission. */}

{interviewCoordinatorFeedback && interviewCoordinatorFeedback.trim() && (
    <div
        style={{
            backgroundColor: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            marginBottom: "20px",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
            overflow: "hidden"
        }}
    >
        <div
            style={{
                backgroundColor: "#f8fafc",
                padding: "14px 20px",
                borderBottom: "1px solid #e2e8f0",
                fontWeight: "600",
                fontSize: "0.95rem",
                color: "#1e293b"
            }}
        >
            Interview Coordinator Feedback
        </div>

        <div style={{ padding: "20px" }}>
            <span
                style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "#64748b",
                    fontWeight: "500",
                    marginBottom: "4px",
                    textTransform: "uppercase",
                    letterSpacing: "0.025em"
                }}
            >
                Feedback
            </span>

            <p
                style={{
                    margin: "0",
                    fontSize: "0.9rem",
                    color: "#334155",
                    lineHeight: "1.5",
                    whiteSpace: "pre-wrap"
                }}
            >
                {interviewCoordinatorFeedback}
            </p>
        </div>
    </div>
)}

                {/* Added by Shweta - 2026-11-12 */}
{/* Do not render this section until feedback is submitted. */}

{submittedInterviewFeedback && (
    <div className="sch-detail-section">
        <h3>Submitted feedback</h3>

        <div className="sch-detail-content sch-detail-prewrap">
            {submittedInterviewFeedback}
        </div>
    </div>
)}
            </section>
        );
    }

    /* ------------------------------ List view -------------------------- */

    return (
        <>
        <section className="sched-card sch-history-page">
            <div className="sched-card-head sch-history-header">
                <div>
                    <h2 className="sch-history-title" style={{ fontSize: "18px" }}>
                        {studentMode
                            ? "My Interviews"
                            : "Candidate interview history"}
                    </h2>
                    <p className="sch-history-subtitle">
                        {studentMode
                            ? "View your scheduled interviews, interview rounds, outcomes and feedback."
                            : adminMode
                              ? "Select a Sales employee to review their assigned candidates and interview feedback."
                              : "Review client interviews for your assigned candidates, including rounds, outcomes and feedback."}
                    </p>
                </div>
            </div>

            {adminMode && (
                <div style={{ margin: "18px 0 22px", maxWidth: "520px" }}>
                    <label
                        htmlFor="admin-sales-employee-select"
                        style={{
                            display: "block",
                            marginBottom: "8px",
                            fontWeight: 600
                        }}
                    >
                        Select Sales Employee
                    </label>

                    <select
                        id="admin-sales-employee-select"
                        value={selectedSalesEmployeeId}
                        onChange={(event) => {
                            setSelectedSalesEmployeeId(event.target.value);
                            setSearchTerm("");
                            setSelectedInterview(null);
                            setSelectedStudent(null);
                        }}
                        className="sch-admin-sales-select"
                        disabled={salesEmployees.length === 0}
                    >
                        <option value="">Choose Sales Employee</option>

                        {salesEmployees.map((employee) => (
                            <option
                                key={employee.employeePersonId}
                                value={employee.employeePersonId}
                            >
                                {employee.employeeName} (ID: {employee.employeePersonId})
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {adminMode &&
                !loadingStudents &&
                !pageError &&
                !selectedSalesEmployeeId && (
                    <div className="sched-empty">
                        <strong>Select a Sales employee</strong>
                        <span>
                            Candidate history will appear after you select an employee.
                        </span>
                    </div>
                )}

            {adminMode && selectedSalesEmployeeId && !loadingStudents && !pageError && (
                <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
                    {[
                        { key: "ACTIVE", label: "Active Candidates", count: students.length },
                        { key: "INACTIVE", label: "Inactive Candidates", count: inactiveStudents.length }
                    ].map((section) => (
                        <button
                            key={section.key}
                            type="button"
                            className="sched-btn sched-btn-sm"
                            onClick={() => {
                                setActiveAdminSection(section.key);
                                setExpandedStudentId(null);
                                setSearchTerm("");
                            }}
                            aria-pressed={activeAdminSection === section.key}
                            style={{
                                background: activeAdminSection === section.key ? "#295aa4" : "#eff2f5",
                                color: activeAdminSection === section.key ? "#fff" : "#295aa4"
                            }}
                        >
                            {section.label} ({section.count})
                        </button>
                    ))}
                </div>
            )}

            {loadingStudents && (
                <div className="sched-empty is-loading" role="status">
                    Loading candidates…
                </div>
            )}

            {!loadingStudents && pageError && (
                <div className="sched-error sched-error-inline" role="alert">
                    {pageError}
                </div>
            )}

            {!loadingStudents &&
                !pageError &&
                (!adminMode || Boolean(selectedSalesEmployeeId)) &&
                filteredStudents.length === 0 && (
                    <div className="sched-empty">
                        <strong>No candidates found</strong>
                        <span>
                            {searchTerm
                                ? "Try another name or candidate ID."
                                : studentMode
                                  ? "Your scheduled interviews will appear here."
                                  : "Candidates assigned to you will appear here."}
                        </span>
                    </div>
                )}

            {!loadingStudents &&
                !pageError &&
                filteredStudents.length > 0 && (
                    <div className="sch-candidate-list">
                        {filteredStudents.map((student) => {
                            const id = getStudentId(student);
                            const historyKey = getHistoryKey(student);
                            const isExpanded =
                                String(expandedStudentId) === String(historyKey);
                            const interviews = interviewsByStudent[historyKey] || [];
                            const isLoading = Boolean(loadingStudentHistory[historyKey]);
                            const error = studentErrors[historyKey];

                            return (
                                <article
                                    className={`sch-candidate-card${
                                        isExpanded ? " is-expanded" : ""
                                    }`}
                                    key={historyKey ?? id ?? getStudentName(student)}
                                >
                                    <button
                                        type="button"
                                        className="sch-candidate-trigger"
                                        onClick={() => toggleCandidate(student)}
                                        aria-expanded={isExpanded}
                                    >
                                        <span
                                            className="sch-detail-avatar"
                                            aria-hidden="true"
                                        >
                                            {getInitial(student)}
                                        </span>

                                        <span className="sch-candidate-identity">
                                            <strong>
                                                {getStudentName(student)}
                                            </strong>
                                            {!studentMode && (
                                                <small>
                                                    Candidate ID: {id ?? "—"}
                                                </small>
                                            )}
                                        </span>

                                        <span className="sch-candidate-summary">
                                            {isExpanded
                                                ? `${interviews.length} interview${
                                                      interviews.length === 1
                                                          ? ""
                                                          : "s"
                                                  }`
                                                : "View interview history"}
                                        </span>

                                        <span
                                            className="sch-candidate-chevron"
                                            aria-hidden="true"
                                        >
                                            <ChevronIcon />
                                        </span>
                                    </button>

                                    {isExpanded && (
                                        <div className="sch-candidate-history">
                                            {isLoading && (
                                                <div
                                                    className="sched-empty is-loading"
                                                    role="status"
                                                >
                                                    Loading interview history…
                                                </div>
                                            )}

                                            {!isLoading && error && (
                                                <div
                                                    className="sched-error sched-error-inline"
                                                    role="alert"
                                                >
                                                    <p>{error}</p>
                                                    <button
                                                        type="button"
                                                        className="sched-btn sched-btn-sm"
                                                        onClick={() =>
                                                            loadStudentInterviews(
                                                                student
                                                            )
                                                        }
                                                    >
                                                        Retry
                                                    </button>
                                                </div>
                                            )}

                                            {!isLoading &&
                                                !error &&
                                                interviews.length === 0 && (
                                                    <div className="sched-empty">
                                                        <strong>
                                                            No interviews yet
                                                        </strong>
                                                        <span>
                                                            {studentMode
                                                                ? "You do not have any interviews to display yet."
                                                                : "Interviews scheduled for this candidate will appear here."}
                                                        </span>
                                                    </div>
                                                )}

                                            {!isLoading &&
                                                !error &&
                                                interviews.length > 0 && (
                                                    <div className="sched-table-wrap">
                                                        <table className="sched-table sch-history-table">
                                                            <thead>
                                                                <tr>
                                                                    <th>Date &amp; time</th>
                                                                    <th>Client</th>
                                                                    <th>Round</th>
                                                                    <th>Type</th>
                                                                    <th>Mode</th>
                                                                    <th>Status</th>
                                                                    <th>Result</th>
                                                                    <th>
                                                                        Action
                                                                    </th>
                                                                </tr>
                                                            </thead>

                                                            <tbody>
                                                                {interviews.map(
                                                                    (
                                                                        interview,
                                                                        index
                                                                    ) => (
                                                                        <tr
                                                                            key={
                                                                                getInterviewId(
                                                                                    interview
                                                                                ) ??
                                                                                `${id}-${index}`
                                                                            }
                                                                        >
                                                                            <td className="is-strong">
                                                                                {formatDateTime(
                                                                                    getStart(
                                                                                        interview
                                                                                    )
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                {getClientName(
                                                                                    interview
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                {getRound(
                                                                                    interview
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                {formatLabel(
                                                                                    getInterviewType(
                                                                                        interview
                                                                                    )
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                {formatLabel(
                                                                                    getInterviewMode(
                                                                                        interview
                                                                                    )
                                                                                )}
                                                                            </td>
                                                                            <td>
                                                                                <Badge
                                                                                    kind="status"
                                                                                    value={
                                                                                        interview.status
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td>
                                                                                <Badge
                                                                                    kind="result"
                                                                                    value={
                                                                                        interview.result
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td >
                                                                                <button
                                                                                    type="button"
                                                                                    className="sched-btn sched-btn-sm sch-view-details-btn"
                                                                                    onClick={() =>
                                                                                        openInterviewDetails(
                                                                                            student,
                                                                                            interview
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    View details
                                                                                </button>
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
        </section>

        {/* Added by Shweta - 2026-10-24: separate offer history below candidate interview history. */}
        {!studentMode && !singleStudentMode && (
            <section className="sched-card sch-history-page sch-offer-history" style={{ marginTop: 24 }}>
                <div className="sched-card-head sch-history-header">
                    <div>
                        <h2 className="sch-history-title" style={{ fontSize: 19 }}>
                           Selected Candidates
                        </h2>
                        <p className="sch-history-subtitle">
                            Candidates whose offers have been confirmed, with client,
                            received date and complete interview details.
                        </p>
                    </div>
                    <span className="sch-offer-count">{confirmedOffers.length} confirmed</span>
                </div>

                {(!adminMode || selectedSalesEmployeeId) && (
                    <>
                      
                        {loadingConfirmedOffers && (
                            <div className="sched-empty is-loading" role="status">
                                Loading confirmed offers…
                            </div>
                        )}
                        {!loadingConfirmedOffers && confirmedOffersError && (
                            <div className="sched-error sched-error-inline" role="alert">
                                {confirmedOffersError}
                                <button type="button" className="sched-btn sched-btn-sm"
                                    onClick={() => setOffersRefreshKey((value) => value + 1)}>
                                    Retry
                                </button>
                            </div>
                        )}
                        {!loadingConfirmedOffers && !confirmedOffersError &&
                            filteredConfirmedOffers.length === 0 && (
                            <div className="sched-empty">
                                <strong>No confirmed offers found</strong>
                                <span>{offerSearch
                                    ? "Try a different search."
                                    : "Confirmed offers will appear here and remain in history."}</span>
                            </div>
                        )}
                        {!loadingConfirmedOffers && !confirmedOffersError &&
                            filteredConfirmedOffers.length > 0 && (
                            <div className="sched-table-wrap">
                                <table className="sched-table sch-history-table sch-offer-table">
                                    <thead>
                                        <tr>
                                            <th>Candidate</th>
                                            <th>Client</th>
                                            <th>Designation</th>
                                            <th>Offer received</th>
                                            <th>Interview round</th>
                                            <th>Result</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredConfirmedOffers.map((offer) => {
                                            const student = {
                                                studentPersonId: offer.studentPersonId,
                                                studentName: offer.studentName ||
                                                    `Candidate ${offer.studentPersonId}`
                                            };
                                            return (
                                                <tr key={getInterviewId(offer)}>
                                                    <td>
                                                        <strong>{getStudentName(student)}</strong>
                                                        <small className="sch-offer-id">
                                                          Candidate  ID: {offer.studentPersonId}
                                                        </small>
                                                    </td>
                                                    <td>{getClientName(offer)}</td>
                                                    <td>{offer.jobTitle || offer.externalJobId || "—"}</td>
                                                    <td className="is-strong">
                                                        {String(offer.offerReceivedDate || "").slice(0, 10) || "—"}
                                                    </td>
                                                    <td>{getRound(offer)}</td>
                                                    <td><Badge kind="result" value={offer.result} /></td>
                                                    <td>
                                                        <button type="button"
                                                            className="sched-btn sched-btn-sm sch-view-details-btn"
                                                            onClick={() => openInterviewDetails(student, offer)}>
                                                            View details
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                )}
                {adminMode && !selectedSalesEmployeeId && (
                    <div className="sched-empty">
                        Select a Sales employee above to view their confirmed offers.
                    </div>
                )}
            </section>
        )}
        </>
    );
}

// Added by Shweta - Reuse Student sidebar and navbar for interview history
function SalesInterviewHistory({
    studentMode = false,
    ...props
}) {
    const [studentData, setStudentData] = useState(null);

    useEffect(() => {
        if (!studentMode) return;

        studentService.getDashboard()
            .then((response) => {
                setStudentData(response.data);
            })
            .catch((error) => {
                console.error(
                    "Student dashboard details loading failed:",
                    error
                );
            });
    }, [studentMode]);

    if (!studentMode) {
        return <SalesInterviewHistoryContent {...props} />;
    }

    if (!studentData) {
        return (
            <div className="sched-empty is-loading" role="status">
                Loading your interviews…
            </div>
        );
    }

    return (
        <StudentLayout student={studentData}>
            <SalesInterviewHistoryContent
                {...props}
                studentMode
                studentData={studentData}
            />
        </StudentLayout>
    );
}

export default SalesInterviewHistory;
