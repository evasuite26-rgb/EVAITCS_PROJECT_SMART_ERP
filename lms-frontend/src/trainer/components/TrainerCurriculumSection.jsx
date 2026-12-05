import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import trainerService from "../services/trainerService";
import { STUDENT_ASSESSMENT_STATUS, normalizeStudentAssessmentStatus } from "../../student/constants/studentAssessmentStatus";
import "../styles/trainer-curriculum.css";
import "../../external-trainer/style/trainer-assessments.css";
import "../../external-trainer/style/assessment-modal.css";


const getMilestoneStartWeek = (curriculum, milestone) => {
    const milestones = [...(curriculum?.milestones || [])].sort(
        (a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0)
    );

    const index = milestones.findIndex(
        (item) => Number(item.milestoneId) === Number(milestone?.milestoneId)
    );

    if (index <= 0) {
        return 1;
    }

    return Number(milestones[index - 1].endWeekNumber) + 1;
};

const buildAssessmentWarning = (curriculum, milestone) => {
    const endWeek = Number(milestone?.endWeekNumber || 0);
    if (endWeek === 11) {
        return [
            "Week 11 is the comprehensive assessment.",
            "",
            "All topics from the batch's assigned curriculum version will be included, regardless of topic progress or earlier assessment results.",
            "",
            "Do you want to continue?"
        ].join("\n");
    }
    if (endWeek === 12) {
        return [
            "Week 12 assessment is scheduled for the Saturday/Sunday assessment window.",
            "",
            "Its assessment content and scoring structure will be applied once configured."
        ].join("\n");
    }

    const currentWeek = Number(curriculum?.currentWeek || 0);
    const startWeek = getMilestoneStartWeek(curriculum, milestone);

    const currentWindowTopics = (curriculum?.weeks || [])
        .filter(
            (week) =>
                Number(week.weekNumber) >= startWeek &&
                Number(week.weekNumber) <= endWeek
        )
        .flatMap((week) => week.topics || []);

    const incompleteCount = currentWindowTopics.filter(
        (topic) => !topic.completed
    ).length;

    const completedBeforeWeekStarted = (curriculum?.weeks || [])
        .filter((week) => Number(week.weekNumber) > currentWeek)
        .flatMap((week) => week.topics || [])
        .filter((topic) => topic.completed).length;

    const lines = [
        `Attention : You are opening the Week ${endWeek} assessment.`,
        "",
        "Only completed topics are included in this assessment.",
    ];

    if (incompleteCount > 0) {
        lines.push(
            `${incompleteCount} topic(s) in the current assessment window are still incomplete and will NOT be shown in this assessment.`
        );
        lines.push(
            "Once those topics are completed later, they will be carried forward to the next assessment."
        );
    }

    if (completedBeforeWeekStarted > 0) {
        lines.push(
            `${completedBeforeWeekStarted} topic(s) were completed before their new week started. Those early-completed topics will not be added to this assessment unless they belong to the current assessment window.`
        );
    }

    lines.push("", "Do you want to continue?");

    return lines.join("\n");
};

const TrainerCurriculumSection = ({ batchId, readOnly = false, assessmentOnly = false }) => {
    const [curriculum, setCurriculum] = useState(null);
    const [loading, setLoading] = useState(false);
    const [savingTopicId, setSavingTopicId] = useState(null);
    const [confirmTopic, setConfirmTopic] = useState(null);
    const [error, setError] = useState("");
    const [expandedWeeks, setExpandedWeeks] = useState({});
    const [expandedMilestones, setExpandedMilestones] = useState({
        1: true,
        2: false,
        3: false,
        4: false,
    });
    const [assessmentMilestone, setAssessmentMilestone] = useState(null);
    const [assessmentStudents, setAssessmentStudents] = useState([]);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [assessmentReadOnly, setAssessmentReadOnly] = useState(false);
    const [assessmentTopics, setAssessmentTopics] = useState([]);
    const [assessmentValues, setAssessmentValues] = useState({});
    const [loadingAssessment, setLoadingAssessment] = useState(false);
    const [submittingAssessment, setSubmittingAssessment] = useState(false);
    const [assessmentError, setAssessmentError] = useState("");
    const [assessmentWarning, setAssessmentWarning] = useState(null);
    const [assessmentViewType, setAssessmentViewType] = useState("CLASS_TRAINER");
    const [assessmentResultSummary, setAssessmentResultSummary] = useState(null);
    const loadCurriculum = async () => {
        if (!batchId) {
            setCurriculum(null);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const data = await trainerService.getBatchCurriculum(batchId);

            setCurriculum(data);
        } catch (err) {
            console.error("Curriculum loading error:", err);

            setCurriculum(null);

            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to load curriculum for this batch."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCurriculum();
    }, [batchId]);

    const overallProgress = useMemo(() => {
        if (!curriculum?.weeks?.length) {
            return 0;
        }

        const totalTopics = curriculum.weeks.reduce(
            (sum, week) => sum + Number(week.totalTopics || 0),
            0
        );

        const completedTopics = curriculum.weeks.reduce(
            (sum, week) => sum + Number(week.completedTopics || 0),
            0
        );

        if (totalTopics === 0) {
            return 0;
        }

        return Math.round(
            (completedTopics / totalTopics) * 100
        );
    }, [curriculum]);

    // Completed batches remain available to their original trainer for
    // the post-training Week 11/12 assessments without reopening teaching.
    const assessmentMilestones = useMemo(() => {
        const allMilestones = curriculum?.milestones || [];
        if (!assessmentOnly) return allMilestones;

        // Completed batches are shown for post-training assessment access only;
        // do not reopen the earlier Week 3/5/7/9 teaching milestones here.
        const existing = allMilestones.filter((item) =>
            [11, 12].includes(Number(item.endWeekNumber))
        );

        const currentWeek = Number(curriculum?.currentWeek || 0);
        const startDateValue = curriculum?.batchStartDate;
        const startDate = startDateValue
            ? new Date(`${String(startDateValue).slice(0, 10)}T00:00:00Z`)
            : null;
        const now = new Date();
        const todayUtc = Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate()
        );
        const elapsedDays = startDate && !Number.isNaN(startDate.getTime())
            ? Math.floor((todayUtc - startDate.getTime()) / 86400000)
            : null;
        const actualWeek = elapsedDays == null || elapsedDays < 0
            ? currentWeek
            : Math.floor(elapsedDays / 7) + 1;
        const dayInWeek = elapsedDays == null || elapsedDays < 0
            ? 7
            : (elapsedDays % 7) + 1;

        const postTraining = [11, 12]
            .filter((week) => !existing.some(
                (item) => Number(item.endWeekNumber) === week
            ))
            .map((week) => ({
                milestoneId: `post-training-${week}`,
                milestoneName: `Week ${week} Assessment`,
                endWeekNumber: week,
                // Assessment becomes available from Day 5 (Friday) so it
                // can be conducted on Saturday/Sunday.
                assessmentAvailable:
                    actualWeek > week ||
                    (actualWeek === week && dayInWeek >= 5),
                topicsCompleted: true,
            }));

        return [...existing, ...postTraining];
    }, [curriculum, assessmentOnly]);

    const toggleWeek = (weekNumber) => {
        setExpandedWeeks((previous) => ({
            ...previous,
            [weekNumber]: !previous[weekNumber],
        }));
    };

    const toggleMilestone = (milestoneId) => {
        setExpandedMilestones((previous) => ({
            ...previous,
            [milestoneId]: !previous[milestoneId],
        }));
    };

    const handleTopicChange = async (topic, checked) => {
        if (readOnly) {
            return;
        }

        if (!curriculum || savingTopicId === topic.topicId) {
            return;
        }

        if (!checked) {
            return;
        }

        if (topic.completed) {
            return;
        }

        const previousCurriculum = curriculum;

        setCurriculum((prev) => {
            if (!prev) {
                return prev;
            }

            return {
                ...prev,
                weeks: prev.weeks.map((week) => {
                    const hasTopic = (week.topics || []).some(
                        (item) => item.topicId === topic.topicId
                    );

                    if (!hasTopic) {
                        return week;
                    }

                    const updatedTopics = (week.topics || []).map((item) =>
                        item.topicId === topic.topicId
                            ? {
                                ...item,
                                completed: true,
                                status: "COMPLETED",
                            }
                            : item
                    );

                    const completedTopics = updatedTopics.filter(
                        (item) => item.completed
                    ).length;

                    return {
                        ...week,
                        topics: updatedTopics,
                        completedTopics,
                        completed:
                            updatedTopics.length > 0 &&
                            completedTopics === updatedTopics.length,
                    };
                }),
            };
        });

        try {
            setSavingTopicId(topic.topicId);
            setError("");

            await trainerService.updateTopicProgress(
                curriculum.batchId,
                topic.topicId,
                true
            );
        } catch (err) {
            console.error("Topic progress update error:", err);

            setCurriculum(previousCurriculum);

            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to update topic progress."
            );
        } finally {
            setSavingTopicId(null);
        }
    };

    const startAssessment = async (milestone) => {
        setAssessmentWarning(null);
        setAssessmentMilestone(milestone);
        setAssessmentStudents([]);
        setSelectedStudent(null);
        setAssessmentReadOnly(false);
        setAssessmentTopics([]);
        setAssessmentValues({});
        setAssessmentResultSummary(null);
        setAssessmentError("");
        setAssessmentViewType("CLASS_TRAINER");

        try {
            setLoadingStudents(true);

            const students = await trainerService.getAssessmentStudents(
                curriculum.batchId,
                milestone.endWeekNumber
            );

            const loadedStudents = Array.isArray(students) ? students : [];
            const persistedStudents = loadedStudents.map((student) => {
                const storageKey =
                    `trainer-assessment:${curriculum.batchId}:${milestone.endWeekNumber}:${student.personId}:CLASS_TRAINER`;
                const locallyCompleted =
                    localStorage.getItem(storageKey) === "COMPLETED";
                return locallyCompleted && !student.assessmentCompleted
                    ? { ...student, assessmentCompleted: true }
                    : student;
            });

            setAssessmentStudents(persistedStudents);
        } catch (err) {
            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to load assessment students."
            );
        } finally {
            setLoadingStudents(false);
        }
    };

    const openAssessment = async (milestone) => {
        if (readOnly) {
            return;
        }

        setAssessmentWarning({ milestone });
        return;

        setAssessmentMilestone(milestone);
        setAssessmentStudents([]);
        setSelectedStudent(null);
        setAssessmentReadOnly(false);
        setAssessmentTopics([]);
        setAssessmentValues({});
        setAssessmentError("");

        try {
            setLoadingStudents(true);

            const students = await trainerService.getAssessmentStudents(
                curriculum.batchId,
                milestone.endWeekNumber
            );

            const loadedStudents = Array.isArray(students) ? students : [];

            const persistedStudents = loadedStudents.map((student) => {
                const storageKey =
                    `trainer-assessment:${curriculum.batchId}:${milestone.endWeekNumber}:${student.personId}:CLASS_TRAINER`;

                const locallyCompleted =
                    localStorage.getItem(storageKey) === "COMPLETED";

                return {
                    ...student,
                    assessmentCompleted:
                        Boolean(student.assessmentCompleted) ||
                        locallyCompleted,
                };
            });

            setAssessmentStudents(persistedStudents);
        } catch (err) {
            console.error("Assessment students loading error:", err);

            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to load students for this assessment."
            );
        } finally {
            setLoadingStudents(false);
        }
    };

    const closeAssessment = () => {
        if (submittingAssessment) {
            return;
        }

        setAssessmentMilestone(null);
        setAssessmentStudents([]);
        setSelectedStudent(null);
        setAssessmentReadOnly(false);
        setAssessmentTopics([]);
        setAssessmentValues({});
        setAssessmentError("");
        setAssessmentViewType("CLASS_TRAINER");
    };

    const getEvaluatorPersonId = () => {
        const personId = Number(localStorage.getItem("personId"));

        if (!personId) {
            throw new Error("Trainer personId not found in localStorage.");
        }

        return personId;
    };

    const openStudentAssessment = async (student) => {
        if (!student || !assessmentMilestone) {
            return;
        }

        const persistenceKey =
            `trainer-assessment:${curriculum.batchId}:${assessmentMilestone.endWeekNumber}:${student.personId}:CLASS_TRAINER`;

        const locallyCompleted =
            localStorage.getItem(persistenceKey) === "COMPLETED";

        setAssessmentViewType("CLASS_TRAINER");
        setAssessmentReadOnly(
            Boolean(student.assessmentCompleted) || locallyCompleted
        );

        try {
            setSelectedStudent(student);
            setLoadingAssessment(true);
            setAssessmentError("");

            const evaluatorPersonId = getEvaluatorPersonId();

            const assessmentResponse =
                await trainerService.getOrCreateAssessment(
                    student.personId,
                    curriculum.batchId,
                    assessmentMilestone.endWeekNumber,
                    "CLASS_TRAINER",
                    evaluatorPersonId
                );
            setAssessmentResultSummary(
                normalizeStudentAssessmentStatus(assessmentResponse?.status) === STUDENT_ASSESSMENT_STATUS.COMPLETED
                    ? {
                        average: assessmentResponse.assessmentAverage,
                        level: assessmentResponse.assessmentPerformanceLevel,
                    }
                    : null
            );

            const endWeek =
                Number(assessmentMilestone.endWeekNumber);

            const orderedMilestones = [
                ...(curriculum?.milestones || []),
            ].sort(
                (a, b) =>
                    Number(a.displayOrder || 0) -
                    Number(b.displayOrder || 0)
            );

            const milestoneIndex = orderedMilestones.findIndex(
                (item) =>
                    Number(item.milestoneId) ===
                    Number(assessmentMilestone.milestoneId)
            );

            const previousMilestone =
                milestoneIndex > 0
                    ? orderedMilestones[milestoneIndex - 1]
                    : null;

            const startWeek = previousMilestone
                ? Number(previousMilestone.endWeekNumber) + 1
                : 1;

            const curriculumTopics = (curriculum?.weeks || [])
                .flatMap((week) =>
                    (week.topics || []).map((topic) => ({
                        ...topic,
                        weekNumber: week.weekNumber,
                    }))
                );

            let topics;

            if (
                normalizeStudentAssessmentStatus(assessmentResponse?.status) === STUDENT_ASSESSMENT_STATUS.COMPLETED &&
                Array.isArray(assessmentResponse?.topics)
            ) {
                const resultIds = new Set(
                    assessmentResponse.topics.map(
                        (result) => Number(result.curriculumTopicId)
                    )
                );

                topics = curriculumTopics.filter((topic) =>
                    resultIds.has(Number(topic.topicId))
                );
            } else if (Array.isArray(assessmentResponse?.eligibleTopicIds)) {
                const eligibleIds = new Set(
                    assessmentResponse.eligibleTopicIds.map(Number)
                );

                topics = curriculumTopics.filter((topic) =>
                    eligibleIds.has(Number(topic.topicId))
                );
            } else {
                topics = curriculumTopics
                    .filter(
                        (topic) =>
                            Number(topic.weekNumber) >= startWeek &&
                            Number(topic.weekNumber) <= endWeek &&
                            topic.completed
                    );
            }

            const values = {};

            (assessmentResponse?.topics || []).forEach((result) => {
                values[result.curriculumTopicId] = {
                    performanceLevel:
                        result.performanceLevel || "",
                    comment: result.comment || "",
                };
            });

            topics.forEach((topic) => {
                if (!values[topic.topicId]) {
                    values[topic.topicId] = {
                        performanceLevel: "",
                        comment: "",
                    };
                }
            });

            setAssessmentTopics(topics);
            setAssessmentValues(values);
        } catch (err) {
            console.error("Open trainer assessment error:", err);

            setSelectedStudent(null);

            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message ||
                "Unable to open assessment."
            );
        } finally {
            setLoadingAssessment(false);
        }
    };

    const openExternalAssessment = async (student) => {
        if (!student || !assessmentMilestone) {
            return;
        }

        try {
            setSelectedStudent(student);
            setAssessmentViewType("EXTERNAL_TRAINER");
            setAssessmentReadOnly(true);
            setLoadingAssessment(true);
            setAssessmentError("");

            const results =
                await trainerService.getVisibleAssessmentResults(
                    student.personId,
                    curriculum.batchId,
                    assessmentMilestone.endWeekNumber
                );

            const externalAssessment =
                (Array.isArray(results) ? results : []).find(
                    (result) =>
                        String(result?.evaluatorType || "").toUpperCase() ===
                        "EXTERNAL_TRAINER"
                );

            if (!externalAssessment) {
                throw new Error(
                    "External Trainer result is not available yet."
                );
            }
            setAssessmentResultSummary({
                average: externalAssessment.assessmentAverage,
                level: externalAssessment.assessmentPerformanceLevel,
            });

            const topics = (externalAssessment.topics || []).map(
                (result) => ({
                    topicId: result.curriculumTopicId,
                    topicName: result.topicName || "Unknown Topic",
                    weekNumber: result.weekNumber,
                })
            );

            const values = {};
            topics.forEach((topic) => {
                const result = (externalAssessment.topics || []).find(
                    (item) =>
                        Number(item.curriculumTopicId) ===
                        Number(topic.topicId)
                );

                values[topic.topicId] = {
                    performanceLevel: result?.performanceLevel || "",
                    comment: result?.comment || "",
                };
            });

            setAssessmentTopics(topics);
            setAssessmentValues(values);
        } catch (err) {
            console.error("Open external assessment error:", err);
            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message ||
                "Unable to open External Trainer result."
            );
        } finally {
            setLoadingAssessment(false);
        }
    };

    const updateAssessmentValue = (
        topicId,
        field,
        value
    ) => {
        setAssessmentValues((previous) => ({
            ...previous,
            [topicId]: {
                ...(previous[topicId] || {}),
                [field]: value,
            },
        }));
    };

    const handleSubmitAssessment = async () => {
        if (!assessmentMilestone || !selectedStudent) {
            return;
        }

        const missingTopic = assessmentTopics.find((topic) => {
            const value = assessmentValues[topic.topicId] || {};

            return (
                !value.performanceLevel ||
                !value.comment ||
                !value.comment.trim()
            );
        });

        if (missingTopic) {
            setAssessmentError(
                `Please select a performance level and enter a comment for "${missingTopic.topicName}".`
            );
            return;
        }

        try {
            setSubmittingAssessment(true);
            setAssessmentError("");

            const request = {
                batchId: curriculum.batchId,
                studentPersonId: selectedStudent.personId,
                assessmentWeek:
                assessmentMilestone.endWeekNumber,
                evaluatorType: "CLASS_TRAINER",
                topics: assessmentTopics.map((topic) => ({
                    curriculumTopicId: topic.topicId,
                    performanceLevel:
                    assessmentValues[topic.topicId]
                        .performanceLevel,
                    comment:
                        assessmentValues[topic.topicId]
                            .comment
                            .trim(),
                })),
            };

            const savedAssessment = await trainerService.saveAssessment(request);

            const persistenceKey =
                `trainer-assessment:${curriculum.batchId}:${assessmentMilestone.endWeekNumber}:${selectedStudent.personId}:CLASS_TRAINER`;

            localStorage.setItem(persistenceKey, "COMPLETED");

            setAssessmentStudents((previous) =>
                previous.map((student) =>
                    student.personId === selectedStudent.personId
                        ? {
                            ...student,
                            assessmentCompleted: true,
                            assessmentAverage: savedAssessment?.assessmentAverage ?? null,
                            assessmentPerformanceLevel: savedAssessment?.assessmentPerformanceLevel ?? null,
                        }
                        : student
                )
            );

            setAssessmentResultSummary({
                average: savedAssessment?.assessmentAverage ?? null,
                level: savedAssessment?.assessmentPerformanceLevel ?? null,
            });
            setSelectedStudent(null);
            setAssessmentReadOnly(false);
            setAssessmentTopics([]);
            setAssessmentValues({});
            setAssessmentError("");
        } catch (err) {
            console.error("Trainer assessment submission error:", err);

            setAssessmentError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to submit assessment."
            );
        } finally {
            setSubmittingAssessment(false);
        }
    };

    if (!batchId) {
        return null;
    }

    const studentMilestones = [
        {
            id: 1,
            name: "Milestone 1",
            startWeek: 1,
            endWeek: 3,
        },
        {
            id: 2,
            name: "Milestone 2",
            startWeek: 4,
            endWeek: 5,
        },
        {
            id: 3,
            name: "Milestone 3",
            startWeek: 6,
            endWeek: 7,
        },
        {
            id: 4,
            name: "Milestone 4",
            startWeek: 8,
            endWeek: 9,
        },
    ];

    return (
        <section className="trainer-curriculum-section dashboard-card-section card-bule">

            <div className="trainer-curriculum-header">

                <div>
                    <div className="trainer-curriculum-title-row">

                        <h3>Curriculum</h3>

                        {curriculum?.versionName && (
                            <span className="curriculum-version-pill">
                                {curriculum.versionName}
                            </span>
                        )}

                    </div>

                    <p>
                        {readOnly
                            ? `View topic completion for ${
                                curriculum?.batchName || "this batch"
                            }.`
                            : `Track week-wise topic completion for ${
                                curriculum?.batchName || "this batch"
                            }.`}
                    </p>
                </div>

                {curriculum && (
                    <div className="trainer-curriculum-summary">

                        {/*<div className="curriculum-summary-value">*/}
                        {/*    {overallProgress}%*/}
                        {/*</div>*/}

                        <div className="curriculum-summary-label">
                            Current Phase Progress
                        </div>

                    </div>
                )}

            </div>

            {loading && (
                <div className="curriculum-inline-state">
                    Loading curriculum...
                </div>
            )}

            {!loading && error && (
                <div className="curriculum-inline-error">

                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={loadCurriculum}
                    >
                        Retry
                    </button>

                </div>
            )}

            {!loading && !error && curriculum && (
                <>

                    <div className="trainer-curriculum-progress-block">

                        <div className="trainer-curriculum-progress-track">

                            <div
                                className="trainer-curriculum-progress-fill"
                                style={{
                                    width: `${overallProgress}%`,
                                }}
                            />

                        </div>

                        <div className="trainer-curriculum-progress-meta">

                            <span className="curriculum-current-week-count">
                                Week {curriculum.currentWeek || 1} of {curriculum.totalWeeks || curriculum.weeks?.length || 0}
                            </span>

                            <span>
                                Current Week:{" "}
                                {curriculum.currentWeek || 1}
                            </span>

                        </div>

                    </div>

                    {/* Added by Srishti Nigam - 25 Nov 2026 - Completed-batch Week 11/12 assessment cards
                        (assessmentOnly) must show only the assessment. The whole curriculum topic list
                        is not shown again here because Week 11 already covers every topic. */}
                    {readOnly ? (

                        <div className="student-curriculum-milestones">

                            {studentMilestones.map((milestone) => {

                                const milestoneWeeks =
                                    (curriculum.weeks || []).filter(
                                        (week) =>
                                            week.weekNumber >=
                                            milestone.startWeek &&
                                            week.weekNumber <=
                                            milestone.endWeek
                                    );

                                if (!milestoneWeeks.length) {
                                    return null;
                                }

                                const allTopics =
                                    milestoneWeeks.flatMap(
                                        (week) =>
                                            (week.topics || []).map(
                                                (topic) => ({
                                                    ...topic,
                                                    weekNumber:
                                                    week.weekNumber,
                                                })
                                            )
                                    );

                                const completedTopics =
                                    allTopics.filter(
                                        (topic) =>
                                            Boolean(topic.completed)
                                    );

                                const incompleteTopics =
                                    allTopics.filter(
                                        (topic) =>
                                            !topic.completed
                                    );

                                const expanded =
                                    expandedMilestones[
                                        milestone.id
                                        ] ?? false;

                                return (
                                    <div
                                        className="student-curriculum-milestone"
                                        key={milestone.id}
                                    >

                                        <button
                                            type="button"
                                            className="student-curriculum-milestone-header"
                                            onClick={() =>
                                                toggleMilestone(
                                                    milestone.id
                                                )
                                            }
                                        >

                                            <span className="student-milestone-chevron">
                                                {expanded
                                                    ? "▼"
                                                    : "▶"}
                                            </span>

                                            <span className="student-milestone-main">

                                                <span className="student-milestone-title">
                                                    {
                                                        milestone.name
                                                    }
                                                </span>

                                                <span className="student-milestone-weeks">
                                                    Weeks{" "}
                                                    {
                                                        milestone.startWeek
                                                    }
                                                    –
                                                    {
                                                        milestone.endWeek
                                                    }
                                                </span>

                                            </span>

                                            <span className="student-milestone-progress">
                                                {
                                                    completedTopics.length
                                                }
                                                /
                                                {
                                                    allTopics.length
                                                }
                                            </span>

                                        </button>

                                        {expanded && (
                                            <div className="student-curriculum-milestone-body">

                                                <div className="student-topic-group">
                                                    <div className="student-topic-list">
                                                        <div className="student-topics-section-heading">COMPLETED TOPICS</div>
                                                        {completedTopics.length > 0 ? (
                                                            completedTopics.map((topic) => (
                                                                <div
                                                                    className="student-curriculum-topic completed"
                                                                    key={topic.topicId}
                                                                >
                                                                    <span className="student-topic-content">
                                                                        <span className="student-topic-name-box">
                                                                            <span className="student-topic-name">
                                                                                {topic.topicName}
                                                                            </span>
                                                                        </span>
                                                                        <span className="student-topic-week">
                                                                            Week {topic.weekNumber}
                                                                        </span>
                                                                    </span>
                                                                    <div className="student-topic-actions">
                                                                        <button
                                                                            type="button"
                                                                            className="student-topic-action-btn"
                                                                            style={{ color: "#2563eb", border: "1px solid #2563eb", backgroundColor: "#eff6ff" }}
                                                                        >
                                                                            Question
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            className="student-topic-action-btn"
                                                                            style={{ color: "#2563eb", border: "1px solid #2563eb", backgroundColor: "#eff6ff" }}
                                                                        >
                                                                            Revision
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            className="student-topic-action-btn"
                                                                            style={{ color: "#2563eb", border: "1px solid #2563eb", backgroundColor: "#eff6ff" }}
                                                                        >
                                                                            Deep Learning
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <div className="student-topic-empty">No topics completed yet.</div>
                                                        )}

                                                        {incompleteTopics.length > 0 ? (
                                                            incompleteTopics.map((topic) => (
                                                                <div
                                                                    className="student-curriculum-topic incomplete"
                                                                    key={topic.topicId}
                                                                >
                                                                    <span className="student-topic-content">

                                                                        <span className="student-topic-name-box">
                                                                            <span className="student-topic-name">
                                                                                {topic.topicName}
                                                                            </span>
                                                                        </span>
                                                                        <span className="student-topic-week">
                                                                            Week {topic.weekNumber}
                                                                        </span>

                                                                        <div className="student-topic-actions">
    <button
        type="button"
        className="student-topic-action-btn"
        style={{
            color: "#2563eb",
            border: "1px solid #2563eb",
            backgroundColor: "#eff6ff"
        }}
    >
        Deep Learning
    </button>
</div>
                                                                    </span>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <div className="student-topic-empty">All topics completed.</div>
                                                        )}
                                                    </div>
                                                </div>

                                            </div>
                                        )}

                                    </div>
                                );
                            })}

                        </div>

                    ) : assessmentOnly ? null : (

                        <div className="trainer-curriculum-weeks">

                            {(curriculum.weeks || []).map((week) => {

                                const expanded =
                                    expandedWeeks[
                                        week.weekNumber
                                        ] ?? true;

                                return (
                                    <div
                                        className={`trainer-curriculum-week ${
                                            week.completed
                                                ? "is-completed"
                                                : ""
                                        }`}
                                        key={week.weekId}
                                    >

                                        <button
                                            type="button"
                                            className="trainer-curriculum-week-header"
                                            onClick={() =>
                                                toggleWeek(
                                                    week.weekNumber
                                                )
                                            }
                                        >

                                            <span className="curriculum-week-chevron">
                                                {expanded
                                                    ? "▼"
                                                    : "▶"}
                                            </span>

                                            <span className="curriculum-week-main">

                                               <span className="curriculum-week-number">
    Week {week.weekNumber}
</span>

                                                {week.weekTitle &&
                                                    week.weekTitle.trim() !==
                                                    `Week ${week.weekNumber}` && (
                                                        <span className="curriculum-week-title">
            {week.weekTitle}
        </span>
                                                    )}

                                                {week.weekFocus && (
                                                    <span className="curriculum-week-focus">
                                                        {
                                                            week.weekFocus
                                                        }
                                                    </span>
                                                )}

                                            </span>

                                            <span className="curriculum-week-progress">
                                                <strong className="curriculum-week-topic-count">
                                                    {week.completedTopics || 0}/{week.totalTopics || 0}
                                                </strong>
                                            </span>

                                        </button>

                                        {expanded && (
                                            <div className="trainer-curriculum-week-body">

                                                {(week.topics || []).map(
                                                    (topic) => {

                                                        const completed =
                                                            Boolean(
                                                                topic.completed
                                                            );

                                                        const saving =
                                                            savingTopicId ===
                                                            topic.topicId;

                                                        return (
                                                            <label
                                                                className={`trainer-curriculum-topic ${
                                                                    completed
                                                                        ? "is-completed"
                                                                        : ""
                                                                }`}
                                                                key={
                                                                    topic.topicId
                                                                }
                                                            >

                                                                {!readOnly && (
                                                                    <>
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={completed}
                                                                            disabled={completed || saving}
                                                                            onChange={(event) => {
                                                                                if (event.target.checked) {
                                                                                    setConfirmTopic(topic);
                                                                                }
                                                                            }}
                                                                        />

                                                                        <span className="topic-checkmark" />
                                                                    </>
                                                                )}

                                                                <span className="topic-content">

                                                                    <span className="topic-name">
                                                                        {
                                                                            topic.topicName
                                                                        }
                                                                    </span>

                                                                    {topic.topicDescription && (
                                                                        <span className="topic-description">
                                                                            {
                                                                                topic.topicDescription
                                                                            }
                                                                        </span>
                                                                    )}

                                                                </span>

                                                                {completed && (
                                                                    <span className="topic-completed-label">
                                                                        Completed
                                                                    </span>
                                                                )}

                                                                {saving && (
                                                                    <span className="topic-saving">
                                                                        Saving...
                                                                    </span>
                                                                )}

                                                            </label>
                                                        );
                                                    }
                                                )}

                                                {!week.topics?.length && (
                                                    <div className="curriculum-empty-topics">
                                                        No topics configured
                                                        for this week.
                                                    </div>
                                                )}

                                            </div>
                                        )}

                                    </div>
                                );
                            })}

                        </div>

                    )}

                    {!readOnly && (
                        <div className="trainer-curriculum-milestones">

                            {assessmentMilestones.map(
                                (milestone) => {

                                    const ready = Boolean(
                                        milestone.assessmentAvailable
                                    );

                                    const completed = Boolean(
                                        milestone.topicsCompleted
                                    );

                                    return (
                                        <div
                                            className="curriculum-milestone-card"
                                            key={
                                                milestone.milestoneId
                                            }
                                        >

                                            <div className="milestone-info">

                                                <span className="milestone-eyebrow">
                                                    Assessment
                                                </span>

                                                <strong>
                                                    {
                                                        milestone.milestoneName
                                                    }
                                                </strong>

                                                <span>
                                                    Required through Week{" "}
                                                    {
                                                        milestone.endWeekNumber
                                                    }
                                                </span>

                                            </div>

                                            <div className="milestone-status-block">

                                                <span
                                                    className={`milestone-status ${
                                                        ready
                                                            ? "ready"
                                                            : completed
                                                                ? "waiting"
                                                                : "locked"
                                                    }`}
                                                >
                                                    {ready
                                                        ? "Assessment available"
                                                        : completed
                                                            ? "Waiting for assessment window"
                                                            : "Complete required topics first"}
                                                </span>

                                                <button
                                                    type="button"
                                                    className="milestone-schedule-btn"
                                                    disabled={!ready}
                                                    onClick={() =>
                                                        openAssessment(
                                                            milestone
                                                        )
                                                    }
                                                >
                                                    Assessment
                                                </button>

                                            </div>

                                        </div>
                                    );
                                }
                            )}

                        </div>
                    )}

                </>
            )}

            {assessmentWarning && (
                <div className="assessment-warning-toast" role="alert">
                    <div className="assessment-warning-toast-icon">*</div>
                    <div className="assessment-warning-toast-content">
                        <strong>Assessment Information</strong>
                        <span>{buildAssessmentWarning(curriculum, assessmentWarning.milestone)}</span>
                        <div className="assessment-warning-toast-actions">
                            <button type="button" onClick={() => setAssessmentWarning(null)}>Cancel</button>
                            <button type="button" onClick={() => startAssessment(assessmentWarning.milestone)}>Continue</button>
                        </div>
                    </div>
                </div>
            )}

            {!readOnly &&
                assessmentMilestone &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        className="trainer-student-assessment-modal-overlay"
                        onMouseDown={closeAssessment}
                    >
                        <div
                            className="trainer-student-assessment-panel"
                            onMouseDown={(event) =>
                                event.stopPropagation()
                            }
                        >
                            <div className="trainer-student-assessment-header">
                                <div>
                                    <span className="assessment-panel-eyebrow">
                                        Student Assessment
                                    </span>

                                    <h2>
                                        {selectedStudent?.studentName || "Student"}
                                    </h2>

                                    <p>
                                        Week {assessmentMilestone.endWeekNumber} Assessment
                                    </p>
                                    {assessmentReadOnly && assessmentResultSummary && (
                                        <div className="assessment-result-summary">
                                            <strong>
                                                Assessment average: {assessmentResultSummary.average == null
                                                    ? "—"
                                                    : `${Number(assessmentResultSummary.average).toFixed(2)} / 10`}
                                            </strong>
                                            <span data-level={String(assessmentResultSummary.level || "").toLowerCase()}>
                                                Student performance: {assessmentResultSummary.level || "—"}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    className="assessment-close-btn"
                                    disabled={submittingAssessment}
                                    onClick={closeAssessment}
                                >
                                    Close
                                </button>
                            </div>

                            {assessmentError && (
                                <div className="trainer-assessment-error">
                                    {assessmentError}
                                </div>
                            )}

                            {!selectedStudent ? (
                                <div className="trainer-assessment-student-picker">
                                    <div className="trainer-assessment-picker-title">
                                        Select Student
                                    </div>

                                    {loadingStudents ? (
                                        <div className="trainer-assessment-loading">
                                            Loading students...
                                        </div>
                                    ) : assessmentStudents.length === 0 ? (
                                        <div className="trainer-assessment-empty">
                                            No students found for this assessment.
                                        </div>
                                    ) : (
                                        <div className="trainer-assessment-student-list">
                                            {assessmentStudents.map(
                                                (student) => (
                                                    <div
                                                        className="trainer-assessment-student-row"
                                                        key={student.personId}
                                                    >
                                                        <div>
                                                            <strong>
                                                                {student.studentName}
                                                            </strong>

                                                            {student.email && (
                                                                <span>
                                                                    {student.email}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="trainer-assessment-result-actions">
                                                            {student.assessmentCompleted ? (
                                                                <div className="trainer-assessment-result-item">
                                                                    <span className="trainer-assessment-completed">Trainer Completed</span>
                                                                    <strong data-level={String(student.assessmentPerformanceLevel || "").toLowerCase()}>
                                                                        {student.assessmentPerformanceLevel || "—"}
                                                                        {student.assessmentAverage != null
                                                                            ? ` · ${Number(student.assessmentAverage).toFixed(2)}/10`
                                                                            : ""}
                                                                    </strong>
                                                                    <button
                                                                        type="button"
                                                                        className="trainer-assessment-assess-btn"
                                                                        onClick={() => openStudentAssessment(student)}
                                                                    >
                                                                        View Trainer Result
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    className="trainer-assessment-assess-btn"
                                                                    onClick={() => openStudentAssessment(student)}
                                                                >
                                                                    Assess
                                                                </button>
                                                            )}

                                                            {student.externalAssessmentCompleted && (
                                                                <div className="trainer-assessment-result-item is-external">
                                                                    <span className="trainer-assessment-completed">External Trainer Completed</span>
                                                                    <strong data-level={String(student.externalAssessmentPerformanceLevel || "").toLowerCase()}>
                                                                        {student.externalAssessmentPerformanceLevel || "—"}
                                                                        {student.externalAssessmentAverage != null
                                                                            ? ` · ${Number(student.externalAssessmentAverage).toFixed(2)}/10`
                                                                            : ""}
                                                                    </strong>
                                                                    <button
                                                                        type="button"
                                                                        className="trainer-assessment-assess-btn"
                                                                        onClick={() => openExternalAssessment(student)}
                                                                    >
                                                                        View External Result
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    )}
                                </div>
                            ) : loadingAssessment ? (
                                <div className="trainer-assessment-loading">
                                    Loading assessment...
                                </div>
                            ) : (
                                <>
                                    <div className="student-assessment-topic-table-wrapper">
                                        <div className="student-assessment-topic-table">
                                            <div className="student-assessment-topic-row student-assessment-topic-header">
                                                <span>Topic</span>
                                                <span>Performance</span>
                                                <span>Comment</span>
                                            </div>

                                            {assessmentTopics.map((topic) => {
                                                const value =
                                                    assessmentValues[topic.topicId] || {};

                                                return (
                                                    <div
                                                        className="student-assessment-topic-row"
                                                        key={topic.topicId}
                                                    >
                                                        <div className="student-assessment-topic-name">
                                                            <strong>{topic.topicName}</strong>
                                                            <small>
                                                                Week {topic.weekNumber}
                                                            </small>
                                                        </div>

                                                        <div className="student-assessment-performance">
                                                            {[
                                                                ["FAIL", "Poor"],
                                                                ["BEGINNER", "Beginner"],
                                                                ["INTERMEDIATE", "Intermediate"],
                                                                ["ADVANCED", "Advanced"],
                                                            ].map(([level, label]) => (
                                                                <label
                                                                    key={level}
                                                                    className={`performance-${level.toLowerCase()}`}
                                                                >
                                                                    <input
                                                                        type="radio"
                                                                        name={`performance-${topic.topicId}`}
                                                                        value={level}
                                                                        checked={value.performanceLevel === level}
                                                                        disabled={
                                                                            submittingAssessment ||
                                                                            assessmentReadOnly
                                                                        }
                                                                        onChange={(event) =>
                                                                            updateAssessmentValue(
                                                                                topic.topicId,
                                                                                "performanceLevel",
                                                                                event.target.value
                                                                            )
                                                                        }
                                                                    />
                                                                    <span>{label}</span>
                                                                </label>
                                                            ))}
                                                        </div>

                                                        <label className="student-assessment-comment student-assessment-comment-field">
                                                            <span>Comment <b>*</b></span>
                                                            <textarea
                                                                value={value.comment || ""}
                                                                onChange={(event) =>
                                                                    updateAssessmentValue(
                                                                        topic.topicId,
                                                                        "comment",
                                                                        event.target.value
                                                                    )
                                                                }
                                                                placeholder="Enter trainer comment"
                                                                rows={3}
                                                                disabled={
                                                                    submittingAssessment ||
                                                                    assessmentReadOnly
                                                                }
                                                                required
                                                            />
                                                        </label>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="student-assessment-submit-row">
                                        {!assessmentReadOnly && (
                                            <button
                                                type="button"
                                                className="student-assessment-submit"
                                                disabled={
                                                    submittingAssessment ||
                                                    !assessmentTopics.length
                                                }
                                                onClick={handleSubmitAssessment}
                                            >
                                                {submittingAssessment
                                                    ? "Submitting..."
                                                    : "Submit Assessment"}
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>,
                    document.body
                )}

            {!readOnly && confirmTopic && (
                <div
                    className="topic-confirm-overlay"
                    onMouseDown={() => setConfirmTopic(null)}
                >
                    <div
                        className="topic-confirm-modal"
                        onMouseDown={(event) => event.stopPropagation()}
                    >
                        <div className="topic-confirm-modal-content">
                            <h4>Mark Topic as Completed?</h4>

                            <p>
                                Are you sure you want to mark{" "}
                                <strong>{confirmTopic.topicName}</strong>{" "}
                                as completed?
                            </p>

                            <span>
                                Once completed, this topic cannot be unchecked.
                            </span>
                        </div>

                        <div className="topic-confirm-actions">
                            <button
                                type="button"
                                className="topic-confirm-cancel-btn"
                                onClick={() => setConfirmTopic(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="topic-confirm-save-btn"
                                onClick={async () => {
                                    const topic = confirmTopic;
                                    setConfirmTopic(null);
                                    await handleTopicChange(topic, true);
                                }}
                            >
                                Confirm & Save
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </section>
    );
};

export default TrainerCurriculumSection;

