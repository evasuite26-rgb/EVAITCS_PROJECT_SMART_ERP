import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BatchCurriculumMigrationSection
    from "../components/BatchCurriculumMigrationSection";
import {
    getBatchDetails,
    getTransferOptions,
    transferStudentBatch,
    getBatchTransferHistory
} from "../services/batchService";

import {
    getVisibleAssessmentResults,
} from "../../lead/services/assessmentResultsService";

import "../styles/batchDetails.css";
import "../../lead/styles/AssessmentResultsPage.css";

const ASSESSMENT_WEEKS = [3, 5, 7, 9, 11, 12];

const PERFORMANCE_LEVELS = [
    ["FAIL", "Poor", "performance-fail"],
    ["BEGINNER", "Fair", "performance-beginner"],
    ["INTERMEDIATE", "Good", "performance-intermediate"],
    ["ADVANCED", "Excellent", "performance-advanced"],
];

export default function BatchDetailsPage() {

    const { batchId } = useParams();
    const navigate = useNavigate();

    const [batch, setBatch] = useState(null);
    const [loading, setLoading] = useState(true);

    // =========================================================
    // ASSESSMENT
    // =========================================================

    const [assessmentWeek, setAssessmentWeek] = useState(3);

    const [selectedStudent, setSelectedStudent] =
        useState(null);

    const [selectedEvaluatorType, setSelectedEvaluatorType] =
        useState("");

    const [results, setResults] = useState([]);

    const [loadingResults, setLoadingResults] =
        useState(false);

    const [resultError, setResultError] =
        useState("");

    // =========================================================
    // CHANGE BATCH (STUDENT TRANSFER)
    // =========================================================

    const [transferStudent, setTransferStudent] = useState(null);
    const [transferOptions, setTransferOptions] = useState(null);
    const [transferLoading, setTransferLoading] = useState(false);
    const [targetBatchId, setTargetBatchId] = useState("");
    const [transferReason, setTransferReason] = useState("");
    const [transferStep, setTransferStep] = useState("select"); // select | confirm
    const [transferSubmitting, setTransferSubmitting] = useState(false);
    const [transferError, setTransferError] = useState("");
    const [transferSuccess, setTransferSuccess] = useState("");
    const [transferHistory, setTransferHistory] = useState([]);
    const [batchDropdownOpen, setBatchDropdownOpen] = useState(false);
    const [batchSearchQuery, setBatchSearchQuery] = useState("");

    const getErrorMessage = (error, fallback) =>
        error?.response?.data?.message ||
        error?.response?.data?.detail ||
        fallback;


    // =========================================================
    // LOAD BATCH
    // =========================================================

    const loadBatchDetails = async () => {

        try {

            setLoading(true);

            const response =
                await getBatchDetails(batchId);

            setBatch(response.data);

        } catch (error) {

            console.error(
                "Batch Details Error:",
                error
            );

        } finally {

            setLoading(false);

        }

    };


    const loadTransferHistory = async () => {

        try {

            setTransferHistory(
                await getBatchTransferHistory(batchId)
            );

        } catch (error) {

            console.error(
                "Transfer History Error:",
                error
            );

        }
    };

    useEffect(() => {

        loadBatchDetails();
        loadTransferHistory();

    }, [batchId]);

    // =========================================================
    // CHANGE BATCH ACTIONS
    // =========================================================

    const isTransferableStudent = (student) =>
        ["ENROLLED", "IN_CLASS"].includes(
            String(student?.applicationStage || "").toUpperCase()
        );

    const openChangeBatch = async (student) => {

        setTransferStudent(student);
        setTransferOptions(null);
        setTargetBatchId("");
        setTransferReason("");
        setTransferStep("select");
        setTransferError("");
        setTransferSuccess("");
        setBatchDropdownOpen(false);
        setBatchSearchQuery("");
        setTransferLoading(true);

        try {

            setTransferOptions(
                await getTransferOptions(batchId, student.personId)
            );

        } catch (error) {

            setTransferError(
                getErrorMessage(error, "Unable to load transfer options.")
            );

        } finally {

            setTransferLoading(false);

        }
    };

    const closeChangeBatch = () => {

        if (transferSubmitting) {
            return;
        }

        setTransferStudent(null);
        setTransferOptions(null);
        setTransferError("");
        setBatchDropdownOpen(false);
        setBatchSearchQuery("");
    };

    const selectedTargetBatch =
        transferOptions?.eligibleBatches?.find(
            (item) => String(item.batchId) === String(targetBatchId)
        ) || null;

    const confirmTransfer = async () => {

        if (transferSubmitting || !selectedTargetBatch) {
            return;
        }

        try {

            setTransferSubmitting(true);
            setTransferError("");

            const result = await transferStudentBatch(
                batchId,
                transferStudent.personId,
                {
                    targetBatchId: selectedTargetBatch.batchId,
                    reason: transferReason.trim() || null
                }
            );

            setTransferSuccess(result.message);
            setTransferStudent(null);
            setTransferOptions(null);

            // refresh this (old) batch's students, counts and history
            await loadBatchDetails();
            await loadTransferHistory();

        } catch (error) {

            setTransferError(
                getErrorMessage(error, "Unable to transfer the student.")
            );
            setTransferStep("select");

        } finally {

            setTransferSubmitting(false);

        }
    };

    const formatTransferDate = (value) => {

        if (!value) {
            return "-";
        }

        const text = String(value);
        const date = new Date(
            /[zZ]$|[+-]\d{2}:\d{2}$/.test(text) ? text : `${text}Z`
        );

        return Number.isNaN(date.getTime())
            ? "-"
            : date.toLocaleString("en-IN", { timeZone: "UTC" }) + " UTC";
    };


    // =========================================================
    // OPEN ASSESSMENT RESULT
    // =========================================================

    const handleOpenAssessmentResult = async (
        student,
        evaluatorType
    ) => {

        try {

            setSelectedStudent(student);

            setSelectedEvaluatorType(
                evaluatorType
            );

            setResults([]);

            setResultError("");

            setLoadingResults(true);


            const personId =
                student.personId;


            if (!personId) {

                setResultError(
                    "Student person ID is not available."
                );

                return;
            }


            const data =
                await getVisibleAssessmentResults(
                    personId,
                    Number(batchId),
                    assessmentWeek
                );


            const visibleResults =
                Array.isArray(data)
                    ? data
                    : [];


            const filteredResults =
                visibleResults.filter(
                    (assessment) =>
                        assessment?.evaluatorType ===
                        evaluatorType
                );


            setResults(
                filteredResults
            );

        } catch (error) {

            console.error(
                "Assessment Result Error:",
                error
            );

            setResults([]);

            setResultError(
                error?.response?.data?.message ||
                "Unable to load assessment result."
            );

        } finally {

            setLoadingResults(false);

        }

    };


    // =========================================================
    // CLOSE ASSESSMENT RESULT
    // =========================================================

    const handleCloseAssessmentResult = () => {

        setSelectedStudent(null);

        setSelectedEvaluatorType("");

        setResults([]);

        setResultError("");

    };


    // =========================================================
    // LOADING
    // =========================================================

    if (loading) {

        return (

            <div className="batch-details-page">

                <div className="loading-box">

                    <div className="skeleton-spinner"></div>

                    <h2>
                        Loading Batch Details...
                    </h2>

                </div>

            </div>

        );

    }


    // =========================================================
    // NOT FOUND
    // =========================================================

    if (!batch) {

        return (

            <div className="batch-details-page">

                <div className="loading-box">

                    <h2>
                        Batch Not Found
                    </h2>

                </div>

            </div>

        );

    }


    const currentStrength =
        batch.currentStrength || 0;

    const maxStudents =
        batch.maxStudents || 0;

    const remainingSeats =
        Math.max(
            0,
            maxStudents - currentStrength
        );


    // =========================================================
    // RENDER
    // =========================================================

    return (

        <div className="batch-details-page">


            {/* =================================================
                TOP HEADER
            ================================================= */}

            <div className="details-header">

                <div>

                    <h1>
                        Batch Details
                    </h1>

                </div>


                <div className="header-action-hub">

                    <button
                        className="back-btn"
                        onClick={() => navigate(-1)}
                    >
                        ← Back
                    </button>


                    <button
                        className="edit-prime-btn"
                        onClick={() =>
                            navigate(
                                `/admin/batches/edit/${batch.batchId}`
                            )
                        }
                    >
                        Edit Batch
                    </button>

                </div>

            </div>


            {/* =================================================
                BATCH SPECIFICATION
            ================================================= */}

            <div className="details-card">

                <div className="card-title-row">

                    <h2>
                        Batch Specification
                    </h2>

                    <span
                        className={`status-chip ${batch.batchStatusName?.toLowerCase()}`}
                    >
                        {batch.batchStatusName || "N/A"}
                    </span>

                </div>


                <div className="details-grid">

                    <div className="detail-box">

                        <span>
                            Batch Code
                        </span>

                        <h3>
                            {batch.batchCode || "N/A"}
                        </h3>

                    </div>


                    <div className="detail-box">

                        <span>
                            Batch Name
                        </span>

                        <h3>
                            {batch.batchName || "N/A"}
                        </h3>

                    </div>


                    <div className="detail-box">

                        <span>
                            Program
                        </span>

                        <h3>
                            {batch.programName || "N/A"}
                        </h3>

                    </div>


                    <div className="detail-box">

                        <span>
                            Trainer
                        </span>

                        <h3>
                            {batch.trainerName || "Not Assigned"}
                        </h3>

                    </div>


                    <div className="detail-box">

                        <span>
                            Start Date
                        </span>

                        <h3>
                            {batch.startDate || "N/A"}
                        </h3>

                    </div>


                    <div className="detail-box">

                        <span>
                            End Date
                        </span>

                        <h3>
                            {batch.endDate || "N/A"}
                        </h3>

                    </div>


                    <div className="detail-box">

                        <span>
                            Duration
                        </span>

                        <h3>

                            {batch.startDate &&
                            batch.endDate

                                ? `${Math.floor(
                                    (
                                        (
                                            new Date(batch.endDate) -
                                            new Date(batch.startDate)
                                        ) /
                                        (1000 * 60 * 60 * 24) +
                                        1
                                    ) / 7
                                )} Weeks`

                                : "N/A"}

                        </h3>

                    </div>


                    <div className="detail-box">

                        <span>
                            Created At
                        </span>

                        <h3>
                            {
                                batch.createdAt?.replace(
                                    "T",
                                    " "
                                ) || "N/A"
                            }
                        </h3>

                    </div>

                </div>

            </div>


            {/* =================================================
                CAPACITY
            ================================================= */}

            <div className="details-card">

                <h2>
                    Capacity Metrics
                </h2>


                <div className="analytics-grid">

                    <div className="analytics-box metric-current">

                        <span>
                            Enrolled Students
                        </span>

                        <h2>
                            {currentStrength}
                        </h2>

                    </div>


                    <div className="analytics-box metric-max">

                        <span>
                            Maximum Capacity
                        </span>

                        <h2>
                            {maxStudents}
                        </h2>

                    </div>


                    <div className="analytics-box metric-rem">

                        <span>
                            Remaining Available Seats
                        </span>

                        <h2>
                            {remainingSeats}
                        </h2>

                    </div>

                </div>

            </div>
            <BatchCurriculumMigrationSection
                batchId={Number(batchId)}
                programId={batch.programId}
            />

            {/* =================================================
                ASSIGNED STUDENTS
            ================================================= */}

            <div className="details-card">


                <div className="card-title-row">

                    <div>

                        <h2>
                            Assigned Candidates
                        </h2>

                    </div>


                    <span className="student-count-chip">

                        {batch.students?.length || 0}
                        {" "}
                        Students

                    </span>

                </div>


                {/* =================================================
                    ASSESSMENT WEEK
                ================================================= */}

                <div className="batch-assessment-toolbar">

                    <label htmlFor="assessment-week">

                        Assessment Week

                    </label>


                    <select
                        id="assessment-week"
                        value={assessmentWeek}
                        onChange={(event) => {

                            setAssessmentWeek(
                                Number(event.target.value)
                            );

                            handleCloseAssessmentResult();

                        }}
                    >

                        {ASSESSMENT_WEEKS.map(
                            (week) => (

                                <option
                                    key={week}
                                    value={week}
                                >
                                    Week {week}
                                </option>

                            )
                        )}

                    </select>

                </div>


                {batch.students &&
                batch.students.length > 0 ? (

                    <div className="student-table-wrapper">

                        <table className="student-table">

                            <thead>

                            <tr>

                                <th>
                                    Student Name
                                </th>

                                <th>
                                    Email
                                </th>

                                <th>
                                    Allocation Status
                                </th>

                                <th>
                                    External Trainer
                                </th>

                                <th>
                                    Class Trainer
                                </th>

                                <th>
                                    Actions
                                </th>

                            </tr>

                            </thead>


                            <tbody>

                            {batch.students.map(
                                (student) => (

                                    <tr
                                        key={
                                            student.personId ||
                                            student.studentId
                                        }
                                    >

                                        <td className="student-name-cell">

                                            {student.studentName}

                                        </td>


                                        <td>

                                            {student.email ||
                                                "N/A"}

                                        </td>


                                        <td>

                                                <span className="active-status">

                                                    {student.status ||
                                                        "Active"}

                                                </span>

                                        </td>


                                        {/* =================================
                                                EXTERNAL TRAINER RESULT
                                            ================================= */}

                                        <td>

                                            <button
                                                type="button"
                                                className="batch-assessment-result-btn external"
                                                onClick={() =>
                                                    handleOpenAssessmentResult(
                                                        student,
                                                        "EXTERNAL_TRAINER"
                                                    )
                                                }
                                            >
                                                View Result
                                            </button>

                                        </td>


                                        {/* =================================
                                                CLASS TRAINER RESULT
                                            ================================= */}

                                        <td>

                                            <button
                                                type="button"
                                                className="batch-assessment-result-btn trainer"
                                                onClick={() =>
                                                    handleOpenAssessmentResult(
                                                        student,
                                                        "CLASS_TRAINER"
                                                    )
                                                }
                                            >
                                                View Result
                                            </button>

                                        </td>


                                        {/* =================================
                                                CHANGE BATCH
                                            ================================= */}

                                        <td>

                                            {isTransferableStudent(student) ? (
                                                <button
                                                    type="button"
                                                    className="batch-assessment-result-btn trainer"
                                                    onClick={() =>
                                                        openChangeBatch(student)
                                                    }
                                                >
                                                    Change Batch
                                                </button>
                                            ) : (
                                                "-"
                                            )}

                                        </td>

                                    </tr>

                                )
                            )}

                            </tbody>

                        </table>

                    </div>

                ) : (

                    <div className="empty-student-box">

                        No candidates assigned yet.

                    </div>

                )}

            </div>


            {/* =================================================
                TRANSFER SUCCESS MESSAGE
            ================================================= */}

            {transferSuccess && (
                <div role="status" className="batch-transfer-success">
                    <span>{transferSuccess}</span>
                    <button
                        type="button"
                        aria-label="Dismiss message"
                        onClick={() => setTransferSuccess("")}
                    >
                        ×
                    </button>
                </div>
            )}


            {/* =================================================
                BATCH TRANSFER HISTORY
            ================================================= */}

            {transferHistory.length > 0 && (
                <div className="details-card">
                    <div className="card-title-row">
                        <h2>Batch Transfer History</h2>
                        <span className="student-count-chip">
                            {transferHistory.length} Transfers
                        </span>
                    </div>

                    <div className="student-table-wrapper">
                        <table className="student-table batch-transfer-history-table">
                            <thead>
                            <tr>
                                <th>Student</th>
                                <th>From Batch</th>
                                <th>To Batch</th>
                                <th>Date &amp; Time</th>
                                <th>Transferred By</th>
                                <th>Reason</th>
                            </tr>
                            </thead>

                            <tbody>
                            {transferHistory.map((item) => (
                                <tr key={item.transferId}>
                                    <td className="student-name-cell">
                                        {item.studentName}
                                        <span className="batch-transfer-muted">
                                            ID: {item.studentPersonId}
                                        </span>
                                    </td>
                                    <td>{item.previousBatchName}</td>
                                    <td>{item.newBatchName}</td>
                                    <td>{formatTransferDate(item.transferredAt)}</td>
                                    <td>{item.transferredByName}</td>
                                    <td>{item.reason || "-"}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}


            {/* =================================================
                CHANGE BATCH MODAL
            ================================================= */}

            {transferStudent && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="batch-assessment-modal-overlay"
                    onClick={closeChangeBatch}
                >
                    <div
                        className="batch-transfer-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="batch-transfer-header">
                            <h3>
                                {transferStep === "confirm"
                                    ? "Confirm Batch Transfer"
                                    : "Change Batch"}
                            </h3>
                            <button
                                type="button"
                                className="batch-transfer-close"
                                onClick={closeChangeBatch}
                                disabled={transferSubmitting}
                                aria-label="Close modal"
                            >
                                ×
                            </button>
                        </div>

                        {transferLoading && (
                            <div className="batch-transfer-state">Loading...</div>
                        )}

                        {transferError && (
                            <div className="batch-transfer-error">{transferError}</div>
                        )}

                        {transferOptions && transferStep === "select" && (
                            <>
                                <div className="batch-transfer-info-grid">
                                    <div className="detail-box">
                                        <span>Student</span>
                                        <h3>{transferOptions.studentName}</h3>
                                    </div>
                                    <div className="detail-box">
                                        <span>Student ID</span>
                                        <h3>{transferOptions.studentPersonId}</h3>
                                    </div>
                                    <div className="detail-box">
                                        <span>Program</span>
                                        <h3>{transferOptions.programName}</h3>
                                    </div>
                                    <div className="detail-box">
                                        <span>Current Batch</span>
                                        <h3>{transferOptions.currentBatch.batchName}</h3>
                                    </div>
                                </div>

                                <div className="batch-transfer-field">
                                    <label>New Batch</label>

                                    {transferOptions.eligibleBatches.length === 0 ? (
                                        <div className="empty-student-box">
                                            No other available batch found for this program.
                                        </div>
                                    ) : (
                                        <div className="custom-batch-picker">
                                            <button
                                                type="button"
                                                className={`batch-picker-trigger ${batchDropdownOpen ? "open" : ""} ${selectedTargetBatch ? "has-value" : ""}`}
                                                onClick={() => setBatchDropdownOpen((prev) => !prev)}
                                            >
                                                {selectedTargetBatch ? (
                                                    <div className="batch-picker-selected">
                                                        <div className="batch-picker-selected-main">
                                                            <strong>{selectedTargetBatch.batchName}</strong>
                                                        </div>
                                                        <span className="batch-seat-pill available">
                                                            {selectedTargetBatch.availableSeats} seats left
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="batch-picker-placeholder">
                                                        Choose target batch...
                                                    </span>
                                                )}
                                                <span className="batch-picker-caret">▾</span>
                                            </button>

                                            {batchDropdownOpen && (
                                                <div className="batch-picker-menu">
                                                    <div className="batch-picker-search-box">
                                                        <input
                                                            type="text"
                                                            placeholder="Search batch by name..."
                                                            value={batchSearchQuery}
                                                            onChange={(e) => setBatchSearchQuery(e.target.value)}
                                                        />
                                                    </div>

                                                    <div className="batch-picker-list">
                                                        {transferOptions.eligibleBatches
                                                            .filter((item) => {
                                                                const q = batchSearchQuery.trim().toLowerCase();
                                                                if (!q) return true;
                                                                return item.batchName?.toLowerCase().includes(q);
                                                            })
                                                            .map((item) => {
                                                                const isSelected =
                                                                    String(item.batchId) === String(targetBatchId);
                                                                const isLowSeats =
                                                                    !item.full && item.availableSeats <= 3;

                                                                return (
                                                                    <button
                                                                        type="button"
                                                                        key={item.batchId}
                                                                        disabled={item.full}
                                                                        className={`batch-picker-option ${isSelected ? "selected" : ""} ${item.full ? "full" : ""}`}
                                                                        onClick={() => {
                                                                            setTargetBatchId(String(item.batchId));
                                                                            setBatchDropdownOpen(false);
                                                                            setBatchSearchQuery("");
                                                                        }}
                                                                    >
                                                                        <div className="batch-picker-option-info">
                                                                            <div className="batch-picker-option-title">
                                                                                {item.batchName}
                                                                            </div>
                                                                        </div>

                                                                        <span
                                                                            className={`batch-seat-pill ${
                                                                                item.full
                                                                                    ? "full"
                                                                                    : isLowSeats
                                                                                        ? "low"
                                                                                        : "available"
                                                                            }`}
                                                                        >
                                                                            {item.full
                                                                                ? "Full"
                                                                                : `${item.availableSeats} seats left`}
                                                                        </span>
                                                                    </button>
                                                                );
                                                            })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="batch-transfer-field">
                                    <label htmlFor="transfer-reason">Reason (optional)</label>
                                    <textarea
                                        id="transfer-reason"
                                        rows={2}
                                        maxLength={500}
                                        value={transferReason}
                                        onChange={(e) => setTransferReason(e.target.value)}
                                        placeholder="Why is the student being transferred?"
                                    />
                                </div>
                            </>
                        )}

                        {transferOptions && transferStep === "confirm" && selectedTargetBatch && (
                            <>
                                <p className="batch-transfer-confirm-text">
                                    Transfer <strong>{transferOptions.studentName}</strong> (ID:{" "}
                                    {transferOptions.studentPersonId}) to the new batch?
                                </p>

                                <div className="batch-transfer-compare">
                                    <div className="batch-transfer-compare-card">
                                        <span className="batch-transfer-compare-label">From Batch</span>
                                        <h4>{transferOptions.currentBatch.batchName}</h4>
                                    </div>

                                    <div className="batch-transfer-arrow">→</div>

                                    <div className="batch-transfer-compare-card new">
                                        <span className="batch-transfer-compare-label">To Batch</span>
                                        <h4>{selectedTargetBatch.batchName}</h4>
                                    </div>
                                </div>

                                {transferReason.trim() && (
                                    <div className="batch-transfer-reason">
                                        <strong>Reason:</strong> {transferReason.trim()}
                                    </div>
                                )}
                            </>
                        )}

                        <div className="batch-transfer-actions">
                            <button
                                type="button"
                                className="batch-transfer-btn secondary"
                                onClick={
                                    transferStep === "confirm"
                                        ? () => setTransferStep("select")
                                        : closeChangeBatch
                                }
                                disabled={transferSubmitting}
                            >
                                {transferStep === "confirm" ? "Back" : "Cancel"}
                            </button>

                            {transferStep === "select" ? (
                                <button
                                    type="button"
                                    className="batch-transfer-btn primary"
                                    disabled={!selectedTargetBatch}
                                    onClick={() => {
                                        setTransferError("");
                                        setBatchDropdownOpen(false);
                                        setTransferStep("confirm");
                                    }}
                                >
                                    Review Transfer
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="batch-transfer-btn primary"
                                    disabled={transferSubmitting}
                                    onClick={confirmTransfer}
                                >
                                    {transferSubmitting ? "Transferring..." : "Confirm Transfer"}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}


            {/* =================================================
                ASSESSMENT RESULT MODAL
            ================================================= */}

            {selectedStudent && (

                <div
                    className="batch-assessment-modal-overlay"
                    onClick={handleCloseAssessmentResult}
                >

                    <div
                        className="batch-assessment-modal"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >


                        {/* =================================================
                            MODAL HEADER
                        ================================================= */}

                        <div className="admin-assessment-result-header">

                            <div>

                                <span>

                                    {
                                        selectedEvaluatorType ===
                                        "EXTERNAL_TRAINER"

                                            ? "External Trainer Assessment"

                                            : "Trainer Assessment"
                                    }

                                </span>


                                <h2>

                                    {
                                        selectedStudent.studentName
                                    }

                                </h2>


                                <p>

                                    Week{" "}

                                    {assessmentWeek}

                                    {" "}

                                    Assessment

                                </p>

                            </div>


                            <button
                                type="button"
                                className="admin-assessment-result-close"
                                onClick={
                                    handleCloseAssessmentResult
                                }
                            >
                                Close
                            </button>

                        </div>


                        {/* =================================================
                            ERROR
                        ================================================= */}

                        {resultError && (

                            <div className="admin-assessment-error">

                                {resultError}

                            </div>

                        )}


                        {/* =================================================
                            LOADING
                        ================================================= */}

                        {loadingResults ? (

                            <div className="admin-assessment-state">

                                Loading assessment result...

                            </div>

                        ) : results.length === 0 ? (

                            <div className="admin-assessment-empty">

                                No{" "}

                                {
                                    selectedEvaluatorType ===
                                    "EXTERNAL_TRAINER"

                                        ? "External Trainer"

                                        : "Trainer"
                                }

                                {" "}
                                assessment result is available
                                for this student.

                            </div>

                        ) : (

                            <div className="student-assessment-topic-table-wrapper">

                                <div className="student-assessment-topic-table">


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

                                                {(
                                                    assessment.topics ||
                                                    []
                                                ).map(
                                                    (topic) => {

                                                        const level =
                                                            topic.performanceLevel;


                                                        return (

                                                            <div
                                                                className="student-assessment-topic-row"
                                                                key={
                                                                    topic.curriculumTopicId ||
                                                                    topic.topicId
                                                                }
                                                            >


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


                                                                <div className="student-assessment-performance">

                                                                    {PERFORMANCE_LEVELS.map(
                                                                        ([
                                                                             value,
                                                                             label,
                                                                             className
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
                                                                                    name={`batch-admin-performance-${selectedStudent.personId}-${topic.curriculumTopicId || topic.topicId}`}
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