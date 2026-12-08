import { useEffect, useMemo, useState } from "react";

import { getAllBatches } from "../../batch/services/batchService";
import { formatUtcDate } from "../../shared/utils/formatDate";
import {
    getAssessmentStudents,
    getVisibleAssessmentResults,
} from "../services/assessmentResultsService";

import "../styles/AssessmentResultsPage.css";

const WEEKS = [3, 5, 7, 9, 11, 12];

const PERFORMANCE_LEVELS = [
    ["FAIL", "Poor", "performance-fail"],
    ["BEGINNER", "Fair", "performance-beginner"],
    ["INTERMEDIATE", "Good", "performance-intermediate"],
    ["ADVANCED", "Excellent", "performance-advanced"],
];

export default function AssessmentResultsPage() {

    // =========================================================
    // FILTERS
    // =========================================================

    const [batchIdFilter, setBatchIdFilter] = useState("");
    const [trainerFilter, setTrainerFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const [week, setWeek] = useState("");

    // =========================================================
    // BATCHES
    // =========================================================

    const [allBatches, setAllBatches] = useState([]);
    const [batches, setBatches] = useState([]);

    const [loadingBatches, setLoadingBatches] = useState(false);
    const [searched, setSearched] = useState(false);

    // =========================================================
    // SELECTED BATCH
    // =========================================================

    const [selectedBatch, setSelectedBatch] = useState(null);

    // =========================================================
    // STUDENTS
    // =========================================================

    const [students, setStudents] = useState([]);
    const [loadingStudents, setLoadingStudents] = useState(false);

    // =========================================================
    // SELECTED STUDENT
    // =========================================================

    const [selectedStudent, setSelectedStudent] = useState(null);

    // =========================================================
    // SELECTED EVALUATOR
    //
    // CLASS_TRAINER
    // EXTERNAL_TRAINER
    // =========================================================

    const [selectedEvaluatorType, setSelectedEvaluatorType] =
        useState("");

    // =========================================================
    // RESULTS
    // =========================================================

    const [results, setResults] = useState([]);
    const [loadingResults, setLoadingResults] = useState(false);

    // =========================================================
    // ERROR
    // =========================================================

    const [error, setError] = useState("");

    // =========================================================
    // LOAD ALL BATCHES
    //
    // Existing service only.
    // No searchAssessmentBatches.
    // =========================================================

    useEffect(() => {

        const loadBatches = async () => {

            try {

                setLoadingBatches(true);
                setError("");

                const response = await getAllBatches();

                const data =
                    Array.isArray(response)
                        ? response
                        : Array.isArray(response?.data)
                            ? response.data
                            : Array.isArray(response?.content)
                                ? response.content
                                : [];

                setAllBatches(data);

            } catch (err) {

                console.error(
                    "Assessment batches error:",
                    err
                );

                setError(
                    err?.response?.data?.message ||
                    "Unable to load batches."
                );

                setAllBatches([]);

            } finally {

                setLoadingBatches(false);

            }
        };

        loadBatches();

    }, []);

    // =========================================================
    // HELPERS
    // =========================================================

    const getTrainerName = (batch) => {

        return (
            batch?.trainerName ||
            batch?.trainer?.name ||
            batch?.trainer?.fullName ||
            batch?.trainer?.personName ||
            batch?.trainer?.employeeName ||
            "N/A"
        );
    };

    const getBatchCode = (batch) => {

        return (
            batch?.batchCode ||
            `Batch ${batch?.batchId ?? ""}`
        );
    };

    const getBatchStartDate = (batch) => {

        return (
            batch?.startDate ||
            batch?.batchStartDate ||
            batch?.start_date ||
            ""
        );
    };

    const getBatchEndDate = (batch) => {

        return (
            batch?.endDate ||
            batch?.batchEndDate ||
            batch?.end_date ||
            ""
        );
    };
// Added by Shweta - 2026-11-02
const getDateOnly = (value) => {
    if (!value) return "";

    const text = String(value).trim();

    // DATE field: preserve the original calendar date.
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        return text;
    }

    return "";
};

// Added by Shweta - 2026-11-02
const formatDate = (value) => {
    if (!value) return "N/A";

    return formatUtcDate(value);
};
    // =========================================================
    // TRAINER DROPDOWN OPTIONS
    // =========================================================

    const trainerOptions = useMemo(() => {

        const names = allBatches
            .map((batch) => getTrainerName(batch))
            .filter(
                (name) =>
                    name &&
                    name !== "N/A"
            );

        return [...new Set(names)].sort(
            (a, b) =>
                a.localeCompare(b)
        );

    }, [allBatches]);

    // =========================================================
    // BATCH DROPDOWN OPTIONS
    // =========================================================

    const batchOptions = useMemo(() => {

        return [...allBatches].sort(
            (a, b) =>
                String(
                    getBatchCode(a)
                ).localeCompare(
                    String(
                        getBatchCode(b)
                    )
                )
        );

    }, [allBatches]);

    // =========================================================
    // SEARCH
    //
    // Batch + Trainer + Date work together.
    //
    // Week is NOT falsely applied to batch metadata because
    // current getAllBatches() does not contain assessmentWeek.
    //
    // Week IS passed to getAssessmentStudents() after batch
    // selection.
    // =========================================================

    const handleSearch = () => {

        setError("");

        setSelectedBatch(null);
        setStudents([]);

        setSelectedStudent(null);
        setSelectedEvaluatorType("");

        setResults([]);

        const filtered = allBatches.filter(
            (batch) => {

                // =================================================
                // BATCH
                // =================================================

                if (batchIdFilter) {

                    const selectedId =
                        String(
                            batchIdFilter
                        );

                    const currentId =
                        String(
                            batch?.batchId ?? ""
                        );

                    if (
                        currentId !==
                        selectedId
                    ) {
                        return false;
                    }
                }

                // =================================================
                // TRAINER
                // =================================================

                if (trainerFilter) {

                    const trainerName =
                        getTrainerName(
                            batch
                        );

                    if (
                        trainerName !==
                        trainerFilter
                    ) {
                        return false;
                    }
                }

                // =================================================
                // DATE
                //
                // Date matches either:
                // Start Date OR End Date
                // =================================================

                if (dateFilter) {

                    const startDate =
                        getDateOnly(
                            getBatchStartDate(
                                batch
                            )
                        );

                    const endDate =
                        getDateOnly(
                            getBatchEndDate(
                                batch
                            )
                        );

                    const dateMatches =
                        startDate ===
                        dateFilter ||
                        endDate ===
                        dateFilter;

                    if (!dateMatches) {
                        return false;
                    }
                }

                return true;
            }
        );

        setBatches(filtered);

        setSearched(true);
    };

    // =========================================================
    // CLEAR
    // =========================================================

    const handleClear = () => {

        setBatchIdFilter("");
        setTrainerFilter("");
        setDateFilter("");
        setWeek("");

        setBatches([]);

        setSelectedBatch(null);

        setStudents([]);

        setSelectedStudent(null);

        setSelectedEvaluatorType("");

        setResults([]);

        setError("");

        setSearched(false);
    };

    // =========================================================
    // SELECT BATCH
    // =========================================================

    const handleSelectBatch = async (
        batch
    ) => {

        try {

            setSelectedBatch(batch);

            setStudents([]);

            setSelectedStudent(null);

            setSelectedEvaluatorType("");

            setResults([]);

            setError("");

            setLoadingStudents(true);

            /*
             * Week must be selected before viewing
             * assessment students.
             *
             * If no week is selected, default to Week 3.
             */

            const assessmentWeek =
                Number(
                    week || 3
                );

            const data =
                await getAssessmentStudents(
                    batch.batchId,
                    assessmentWeek
                );

            setStudents(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (err) {

            console.error(
                "Assessment students error:",
                err
            );

            setStudents([]);

            setError(
                err?.response?.data?.message ||
                "Unable to load students for this assessment."
            );

        } finally {

            setLoadingStudents(false);

        }
    };

    // =========================================================
    // OPEN RESULT
    // =========================================================

    const handleOpenResult = async (
        student,
        evaluatorType
    ) => {

        try {

            setSelectedStudent(
                student
            );

            setSelectedEvaluatorType(
                evaluatorType
            );

            setResults([]);

            setError("");

            setLoadingResults(true);

            const assessmentWeek =
                Number(
                    week || 3
                );

            const data =
                await getVisibleAssessmentResults(
                    student.personId,
                    selectedBatch.batchId,
                    assessmentWeek
                );

            const visibleResults =
                Array.isArray(data)
                    ? data
                    : [];

            const filtered =
                visibleResults.filter(
                    (assessment) =>
                        assessment?.evaluatorType ===
                        evaluatorType
                );

            setResults(
                filtered
            );

        } catch (err) {

            console.error(
                "Assessment result error:",
                err
            );

            setResults([]);

            setError(
                err?.response?.data?.message ||
                "Unable to load assessment result."
            );

        } finally {

            setLoadingResults(false);

        }
    };

    // =========================================================
    // CLOSE RESULT
    // =========================================================

    const handleCloseResult = () => {

        setSelectedStudent(null);

        setSelectedEvaluatorType("");

        setResults([]);

        setError("");

    };

    // =========================================================
    // PERFORMANCE HELPERS
    // =========================================================

    const getPerformanceLabel = (
        performanceLevel
    ) => {

        const item =
            PERFORMANCE_LEVELS.find(
                ([level]) =>
                    level ===
                    performanceLevel
            );

        return item
            ? item[1]
            : performanceLevel ||
            "N/A";
    };

    const getPerformanceClass = (
        performanceLevel
    ) => {

        const item =
            PERFORMANCE_LEVELS.find(
                ([level]) =>
                    level ===
                    performanceLevel
            );

        return item
            ? item[2]
            : "";
    };

    // =========================================================
    // RENDER
    // =========================================================

    return (

        <div className="admin-assessment-results-page">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="admin-assessment-results-header">

                <div>

                    <h1>
                        Assessment Results
                    </h1>

                    <p>
                        View Trainer and External Trainer
                        assessment results.
                    </p>

                </div>

            </div>


            {/* =================================================
                FILTER CARD
            ================================================= */}

            <section className="admin-assessment-filter-card">

                <div className="admin-assessment-filter-grid">

                    {/* =================================================
                        BATCH DROPDOWN
                    ================================================= */}

                    <div className="admin-assessment-filter-field">

                        <label>
                            Batch
                        </label>

                        <select
                            value={
                                batchIdFilter
                            }
                            onChange={(event) =>
                                setBatchIdFilter(
                                    event.target.value
                                )
                            }
                            disabled={
                                loadingBatches
                            }
                        >

                            <option value="">
                                {loadingBatches
                                    ? "Loading batches..."
                                    : "All Batches"}
                            </option>

                            {batchOptions.map(
                                (batch) => (

                                    <option
                                        key={
                                            batch.batchId
                                        }
                                        value={
                                            batch.batchId
                                        }
                                    >

                                        {getBatchCode(
                                            batch
                                        )}

                                    </option>

                                )
                            )}

                        </select>

                    </div>


                    {/* =================================================
                        TRAINER DROPDOWN
                    ================================================= */}

                    <div className="admin-assessment-filter-field">

                        <label>
                            Trainer
                        </label>

                        <select
                            value={
                                trainerFilter
                            }
                            onChange={(event) =>
                                setTrainerFilter(
                                    event.target.value
                                )
                            }
                            disabled={
                                loadingBatches
                            }
                        >

                            <option value="">
                                All Trainers
                            </option>

                            {trainerOptions.map(
                                (trainer) => (

                                    <option
                                        key={
                                            trainer
                                        }
                                        value={
                                            trainer
                                        }
                                    >
                                        {trainer}
                                    </option>

                                )
                            )}

                        </select>

                    </div>


                    {/* =================================================
                        DATE
                    ================================================= */}

                    <div className="admin-assessment-filter-field">

                        <label>
                            Date
                        </label>

                        <input
                            type="date"
                            value={
                                dateFilter
                            }
                            onChange={(event) =>
                                setDateFilter(
                                    event.target.value
                                )
                            }
                        />

                    </div>


                    {/* =================================================
                        ASSESSMENT WEEK
                    ================================================= */}

                    <div className="admin-assessment-filter-field">

                        <label>
                            Assessment Week
                        </label>

                        <select
                            value={
                                week
                            }
                            onChange={(event) =>
                                setWeek(
                                    event.target.value
                                )
                            }
                        >

                            <option value="">
                                Select Week
                            </option>

                            {WEEKS.map(
                                (item) => (

                                    <option
                                        key={
                                            item
                                        }
                                        value={
                                            item
                                        }
                                    >
                                        Week {item}
                                    </option>

                                )
                            )}

                        </select>

                    </div>

                </div>


                {/* =================================================
                    ACTIONS
                ================================================= */}

                <div className="admin-assessment-filter-actions">

                    <button
                        type="button"
                        className="admin-assessment-search-btn"
                        onClick={
                            handleSearch
                        }
                        disabled={
                            loadingBatches
                        }
                    >
                        Search
                    </button>

                    <button
                        type="button"
                        className="admin-assessment-clear-btn"
                        onClick={
                            handleClear
                        }
                    >
                        Clear
                    </button>

                </div>

            </section>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div className="admin-assessment-error">
                    {error}
                </div>

            )}


            {/* =================================================
                BATCH RESULTS
            ================================================= */}

            {searched && (

                <section className="admin-assessment-batch-section">

                    <div className="admin-assessment-section-header">

                        <div>

                            <h2>
                                Batches
                            </h2>

                            <p>
                                {batches.length} batch
                                {batches.length === 1
                                    ? ""
                                    : "es"} found
                            </p>

                            {week && (

                                <p>
                                    Assessment Week:{" "}
                                    <strong>
                                        Week {week}
                                    </strong>
                                </p>

                            )}

                        </div>

                    </div>


                    {batches.length === 0 ? (

                        <div className="admin-assessment-empty">
                            No batches found for the
                            selected filters.
                        </div>

                    ) : (

                        <div className="admin-assessment-batch-table-wrapper">

                            <table className="admin-assessment-batch-table">

                                <thead>

                                <tr>

                                    <th>
                                        Batch ID / Code
                                    </th>

                                    <th>
                                        Trainer
                                    </th>

                                    <th>
                                        Start Date
                                    </th>

                                    <th>
                                        End Date
                                    </th>

                                    <th>
                                        Action
                                    </th>

                                </tr>

                                </thead>


                                <tbody>

                                {batches.map(
                                    (batch) => (

                                        <tr
                                            key={
                                                batch.batchId
                                            }
                                            className={
                                                selectedBatch?.batchId ===
                                                batch.batchId
                                                    ? "selected"
                                                    : ""
                                            }
                                        >

                                            <td>

                                                <div className="admin-assessment-batch-identity">

                                                    <strong>
                                                        {getBatchCode(
                                                            batch
                                                        )}
                                                    </strong>

                                                    <small>
                                                        ID:{" "}
                                                        {
                                                            batch.batchId
                                                        }
                                                    </small>

                                                </div>

                                            </td>


                                            <td>
                                                {getTrainerName(
                                                    batch
                                                )}
                                            </td>


                                            <td>
                                                {formatDate(
                                                    getBatchStartDate(
                                                        batch
                                                    )
                                                )}
                                            </td>


                                            <td>
                                                {formatDate(
                                                    getBatchEndDate(
                                                        batch
                                                    )
                                                )}
                                            </td>


                                            <td>

                                                <button
                                                    type="button"
                                                    className="admin-assessment-view-btn"
                                                    onClick={() =>
                                                        handleSelectBatch(
                                                            batch
                                                        )
                                                    }
                                                >
                                                    View Results
                                                </button>

                                            </td>

                                        </tr>

                                    )
                                )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>

            )}


            {/* =================================================
                STUDENT SCREEN
            ================================================= */}

            {selectedBatch && (

                <section className="admin-assessment-students-section">

                    <div className="admin-assessment-section-header">

                        <div>

                            <h2>
                                Students
                            </h2>

                            <p>

                                Batch{" "}

                                <strong>
                                    {getBatchCode(
                                        selectedBatch
                                    )}
                                </strong>

                                {" · "}

                                Week{" "}

                                <strong>
                                    {week || 3}
                                </strong>

                            </p>

                        </div>

                    </div>


                    {loadingStudents ? (

                        <div className="admin-assessment-state">
                            Loading students...
                        </div>

                    ) : students.length === 0 ? (

                        <div className="admin-assessment-empty">

                            No students found for Week{" "}
                            {week || 3} assessment.

                        </div>

                    ) : (

                        <div className="admin-assessment-student-list">

                            {students.map(
                                (student) => (

                                    <div
                                        key={
                                            student.personId
                                        }
                                        className={`admin-assessment-student-row ${
                                            selectedStudent?.personId ===
                                            student.personId
                                                ? "selected"
                                                : ""
                                        }`}
                                    >

                                        {/* =================================================
                                            STUDENT
                                        ================================================= */}

                                        <div className="admin-assessment-student-info">

                                            <strong>
                                                {student.studentName ||
                                                    "Unnamed Student"}
                                            </strong>

                                            {student.email && (

                                                <small>
                                                    {
                                                        student.email
                                                    }
                                                </small>

                                            )}

                                        </div>


                                        {/* =================================================
                                            BOTH BUTTONS SAME ROW
                                        ================================================= */}

                                        <div className="admin-assessment-evaluator-actions">

                                            {/* EXTERNAL TRAINER */}

                                            <button
                                                type="button"
                                                className={`admin-assessment-evaluator-btn external ${
                                                    selectedStudent?.personId ===
                                                    student.personId &&
                                                    selectedEvaluatorType ===
                                                    "EXTERNAL_TRAINER"
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    handleOpenResult(
                                                        student,
                                                        "EXTERNAL_TRAINER"
                                                    )
                                                }
                                            >
                                                External Trainer
                                            </button>


                                            {/* CLASS TRAINER */}

                                            <button
                                                type="button"
                                                className={`admin-assessment-evaluator-btn trainer ${
                                                    selectedStudent?.personId ===
                                                    student.personId &&
                                                    selectedEvaluatorType ===
                                                    "CLASS_TRAINER"
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    handleOpenResult(
                                                        student,
                                                        "CLASS_TRAINER"
                                                    )
                                                }
                                            >
                                                Trainer
                                            </button>

                                        </div>

                                    </div>

                                )
                            )}

                        </div>

                    )}

                </section>

            )}


            {/* =================================================
                RESULT SCREEN
            ================================================= */}

            {/* =================================================
    RESULT MODAL
================================================= */}

            {selectedStudent && (

                <div
                    className="admin-assessment-result-modal-overlay"
                    onClick={handleCloseResult}
                >

                    <div
                        className="admin-assessment-result-modal"
                        onClick={(event) => event.stopPropagation()}
                    >

                        {/* =================================================
                RESULT HEADER
            ================================================= */}

                        <div className="admin-assessment-result-header">

                            <div>

                    <span>
                        {selectedEvaluatorType ===
                        "EXTERNAL_TRAINER"
                            ? "External Trainer Assessment"
                            : "Trainer Assessment"}
                    </span>

                                <h2>
                                    {selectedStudent.studentName}
                                </h2>

                                <p>
                                    Week{" "}
                                    {week || 3}
                                    {" Assessment"}
                                </p>

                            </div>


                            <button
                                type="button"
                                className="admin-assessment-result-close"
                                onClick={handleCloseResult}
                            >
                                Close
                            </button>

                        </div>


                        {/* =================================================
                RESULT LOADING
            ================================================= */}

                        {loadingResults ? (

                            <div className="admin-assessment-state">

                                Loading assessment result...

                            </div>

                        ) : results.length === 0 ? (

                            <div className="admin-assessment-empty">

                                No{" "}

                                {selectedEvaluatorType ===
                                "EXTERNAL_TRAINER"
                                    ? "External Trainer"
                                    : "Trainer"}

                                {" "}
                                assessment result is available
                                for this student.

                            </div>

                        ) : (

                            <div className="student-assessment-topic-table-wrapper">

                                <div className="student-assessment-topic-table">


                                    {/* =================================================
                            HEADER
                        ================================================= */}

                                    <div className="student-assessment-topic-row student-assessment-topic-header">

                            <span>
                                Topic
                            </span>

                                        <span>
                                Performance
                            </span>

                                        <span>
                                Comment
                            </span>

                                    </div>


                                    {/* =================================================
                            RESULTS
                        ================================================= */}

                                    {results.map(
                                        (assessment) => (

                                            <div
                                                key={
                                                    assessment.studentAssessmentId ||
                                                    assessment.assessmentId ||
                                                    assessment.evaluatorType
                                                }
                                                className="admin-assessment-result-block"
                                            >

                                                {(assessment.topics || [])
                                                    .map(
                                                        (topic) => {

                                                            const level =
                                                                topic.performanceLevel;

                                                            return (

                                                                <div
                                                                    key={
                                                                        topic.curriculumTopicId ||
                                                                        topic.topicId
                                                                    }
                                                                    className="student-assessment-topic-row"
                                                                >


                                                                    {/* TOPIC */}

                                                                    <div className="student-assessment-topic-name">

                                                                        <strong>
                                                                            {
                                                                                topic.topicName ||
                                                                                topic.curriculumTopicName ||
                                                                                "Topic"
                                                                            }
                                                                        </strong>

                                                                        {topic.weekNumber && (

                                                                            <small>
                                                                                Week{" "}
                                                                                {
                                                                                    topic.weekNumber
                                                                                }
                                                                            </small>

                                                                        )}

                                                                    </div>


                                                                    {/* PERFORMANCE */}

                                                                    <div className="student-assessment-performance">

                                                                        {PERFORMANCE_LEVELS.map(
                                                                            ([
                                                                                 value,
                                                                                 label,
                                                                                 className,
                                                                             ]) => (

                                                                                <label
                                                                                    key={
                                                                                        value
                                                                                    }
                                                                                    className={
                                                                                        className
                                                                                    }
                                                                                >

                                                                                    <input
                                                                                        type="radio"
                                                                                        name={`admin-performance-${selectedStudent.personId}-${topic.curriculumTopicId || topic.topicId}`}
                                                                                        value={
                                                                                            value
                                                                                        }
                                                                                        checked={
                                                                                            level ===
                                                                                            value
                                                                                        }
                                                                                        readOnly
                                                                                    />

                                                                                    <span>
                                                                            {
                                                                                label
                                                                            }
                                                                        </span>

                                                                                </label>

                                                                            )
                                                                        )}

                                                                    </div>


                                                                    {/* COMMENT */}

                                                                    <input
                                                                        type="text"
                                                                        className="student-assessment-comment"
                                                                        value={
                                                                            topic.comment ||
                                                                            ""
                                                                        }
                                                                        readOnly
                                                                        aria-label="Assessment comment"
                                                                    />

                                                                </div>

                                                            );

                                                        }
                                                    )}

                                            </div>

                                        )
                                    )}

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            )}

        </div>

    );
}