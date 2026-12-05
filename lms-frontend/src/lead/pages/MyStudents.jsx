import React, {
    useState,
    useEffect,
    useRef
} from "react";
import { useNavigate } from "react-router-dom";
import counselorStudentService from "../../services/counselorStudentService";
import ConvertToEmployeeModal from "../components/ConvertToEmployeeModal";
import { useToast } from "../../shared/components/ToastContext";
import "../styles/MyStudents.css";
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../../shared/utils/constants";

const MyStudents = () => {
    const { showToast } = useToast();

    const [students, setStudents] = useState([]);
    const [search, setSearch] = useState("");

    const [openMenuPersonId, setOpenMenuPersonId] = useState(null);
    const menuRef = useRef(null);

    // Edit Batch
    const [batchStudent, setBatchStudent] = useState(null);
    const [availableBatches, setAvailableBatches] = useState([]);
    const [selectedBatchId, setSelectedBatchId] = useState("");
    const [batchLoading, setBatchLoading] = useState(false);
    const [batchSaving, setBatchSaving] = useState(false);
    const [batchDropdownOpen, setBatchDropdownOpen] = useState(false);

    // Drop Candidate
    const [dropStudent, setDropStudent] = useState(null);
    const [dropReason, setDropReason] = useState("");
    const [dropSaving, setDropSaving] = useState(false);

    // Added by Shweta - 2026-11-04
    // __NONE__ means no filter has been selected.
    const [status, setStatus] = useState("__NONE__");

    const [searched, setSearched] = useState(false);
    const [loading, setLoading] = useState(false);

    // "Convert to Employee": student whose request modal is open.
    const [convertStudent, setConvertStudent] = useState(null);

    const navigate = useNavigate();
    const role = localStorage.getItem("role");

    const STATUS_OPTIONS = [
        "REGISTERED",
        "APPLICATION_STARTED",
        "SUBMITTED",
        "UNDER_REVIEW",
        "RECHECK_REQUIRED",
        "ENROLLED",
        "IN_CLASS",
        "GRADUATED", "COURSE_COMPLETED",
        "PLACED",
        "DROPPED"
    ];

    // Menu outside-click handler
    useEffect(() => {

        if (openMenuPersonId === null) return;

        const handleOutsideClick = (event) => {

            if (
                menuRef.current &&
                !menuRef.current.contains(event.target)
            ) {
                setOpenMenuPersonId(null);
            }
        };

        document.addEventListener(
            "mousedown",
            handleOutsideClick
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );
        };

    }, [openMenuPersonId]);

    // Edit Batch handler
    const openBatchModal = async (student) => {
        setBatchDropdownOpen(false);

        setOpenMenuPersonId(null);
        setBatchStudent(student);
        setAvailableBatches([]);
        setSelectedBatchId(String(student.batchId || ""));

        try {

            setBatchLoading(true);

            const response =
                await counselorStudentService.getAvailableBatches(
                    student.personId
                );

            const batches = Array.isArray(response.data)
                ? response.data
                : [];

            setAvailableBatches(batches);

            if (batches.length === 0) {

                setBatchStudent(null);

                showToast(
                    "No eligible future batches are available.",
                    "error",
                    "No Batches Available"
                );
            }

        } catch (error) {

            setBatchStudent(null);

            showToast(
                error?.response?.data?.message ||
                error?.response?.data ||
                "Unable to load available batches.",
                "error",
                "Batch Loading Failed"
            );

        } finally {
            setBatchLoading(false);
        }
    };

    // Save batch handler
    const handleBatchChange = async () => {

        if (!batchStudent || !selectedBatchId) {
            showToast(
                "Please select a batch.",
                "error"
            );
            return;
        }

        if (Number(selectedBatchId) === Number(batchStudent.batchId)) {
            showToast(
                "Please select a different batch.",
                "error"
            );
            return;
        }

        try {

            setBatchSaving(true);

            await counselorStudentService.changeBatch(
                batchStudent.personId,
                Number(selectedBatchId)
            );

            showToast(
                "Candidate batch updated successfully.",
                "success"
            );

            setBatchStudent(null);

            await searchStudents();

        } catch (error) {

            showToast(
                error?.response?.data?.message ||
                error?.response?.data ||
                "Unable to change candidate batch.",
                "error"
            );

        } finally {
            setBatchSaving(false);
        }
    };

    // Open Drop modal
    const openDropModal = (student) => {

        setOpenMenuPersonId(null);

        setDropStudent(student);
        setDropReason("");
    };

    // Submit Drop
    const handleDropCandidate = async () => {

        const reason = dropReason.trim();

        if (!reason) {
            showToast(
                "Please enter the reason for dropping this candidate.",
                "error"
            );
            return;
        }

        if (reason.length > 500) {
            showToast(
                "Drop reason cannot exceed 500 characters.",
                "error"
            );
            return;
        }

        try {

            setDropSaving(true);

            await counselorStudentService.dropCandidate(
                dropStudent.personId,
                reason
            );

            showToast(
                "Candidate has been successfully dropped.",
                "success"
            );

            setDropStudent(null);
            setDropReason("");

            await searchStudents();

        } catch (error) {

            showToast(
                error?.response?.data?.message ||
                error?.response?.data ||
                "Unable to drop candidate.",
                "error"
            );

        } finally {
            setDropSaving(false);
        }
    };

    // Added by Shweta - 2026-11-04
    // Search only when the user explicitly applies a filter.
    const searchStudents = async (
        searchValue = search,
        selectedStatus = status
    ) => {

        // Safely convert search value into a string.
        const searchText =
            typeof searchValue === "string"
                ? searchValue.trim()
                : "";

        // No search text and no selected status:
        // Do not fetch or display any records.
        if (!searchText && selectedStatus === "__NONE__") {
            setStudents([]);
            setSearched(false);
            return;
        }

        try {
            setLoading(true);

            const response =
                await counselorStudentService.getMyStudents({
                    search: searchText,
                    status:
                        selectedStatus === "__NONE__"
                            ? ""
                            : selectedStatus
                });

            setStudents(
                Array.isArray(response.data)
                    ? response.data
                    : []
            );

            setSearched(true);

        } catch (error) {
            console.error("My Students Search Error:", error);

            setStudents([]);
            setSearched(true);

        } finally {
            setLoading(false);
        }
    };

    // Added by Shweta - 2026-11-04
    // Reset filters and hide the result list.
    const clearFilters = () => {
        setSearch("");
        setStatus("__NONE__");
        setStudents([]);
        setSearched(false);
    };

    const handleViewApplication = (applicationId) => {
        const role = localStorage.getItem("role");

        if (role === "ADMIN") {
            navigate(`/admin/application/${applicationId}`);
        } else if (isCounsellorRole(role)) {
            // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
            navigate(`/COUNSELLOR/application/${applicationId}`);
        } else {
            alert("Unauthorized Access");
        }
    };

    const getStage = (stage) => {
        switch (stage) {
            case "REGISTERED":
                return "Registration Completed";

            case "APPLICATION_STARTED":
                return "Application Started";

            case "SUBMITTED":
                return "Application Submitted";

            case "RECHECK_REQUIRED":
                return "Recheck Required";

            case "ENROLLED":
                return "Successfully Enrolled";

            case "IN_CLASS":
                return "In Class";

            case "GRADUATED":
            case "COURSE_COMPLETED":
                return "Course Completed";

            case "PLACED":
                return "Placed";

            case "DROPPED":
                return "Dropped";

            default:
                return stage || "N/A";
        }
    };

    // Already converted: an employee record exists for this student.
    const isEmployee = (student) =>
        student.employeeConversionStatus === "COMPLETED";

    const isCandidate = (student) =>
        !isEmployee(student) &&
        ["ENROLLED", "IN_CLASS"].includes(
            student.applicationStage
        );

    // Convert to Employee is offered only to the counsellor, for enrolled
    // students who are not yet employees and have no conversion in progress.
    const canConvertToEmployee = (student) =>
        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        isCounsellorRole(role) &&
        ["ENROLLED", "GRADUATED", "COURSE_COMPLETED"].includes(
            student.applicationStage
        ) &&
        !student.employeeConversionStatus;

    const getConversionBadge = (student) => {
        if (isEmployee(student)) {
            return { label: "Employee", css: "completed" };
        }

        if (
            student.employeeConversionStatus === "SCHEDULED" ||
            student.employeeConversionStatus === "ACCEPTED"
        ) {
            return { label: "Conversion In Progress", css: "scheduled" };
        }

        return null;
    };

    const handleConversionSuccess = () => {
        setConvertStudent(null);
        // Refresh the list so the conversion status badge is updated.
        searchStudents();
    };

    const getDisplayNumber = (personId, stage) => {
        if (!personId) {
            return "N/A";
        }

        if (
            [
                "ENROLLED",
                "IN_CLASS",
                "GRADUATED", "COURSE_COMPLETED",
                "PLACED",
                "DROPPED"
            ].includes(stage)
        ) {
            return `ENR${personId}`;
        }
        return `APP${personId}`;
    };

    return (
        <div className="container-fluid">
            <div className="card shadow">

                <div className="card-header">
                    <h4 className="mb-0">My Students</h4>
                </div>

                <div className="card-body">

                    <div className="student-filter-panel">

                        {/* Name / Email Search */}
                        <div className="student-filter-field">
                            <label htmlFor="studentSearch">
                                Name / Email
                            </label>

                            <input
                                id="studentSearch"
                                type="text"
                                value={search}
                                placeholder="Search by name or email"
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        searchStudents();
                                    }
                                }}
                            />
                        </div>

                        {/* Status Filter */}
                        <div className="student-filter-field">
                            <label htmlFor="studentStatus">
                                Status
                            </label>

                            <select
                                id="studentStatus"
                                value={status}
                                onChange={(e) =>
                                    setStatus(e.target.value)
                                }
                            >
                                <option value="__NONE__">
                                    Select Status
                                </option>

                                <option value="">
                                    All Statuses
                                </option>

                                {STATUS_OPTIONS.map((item) => (
                                    <option
                                        key={item}
                                        value={item}
                                    >
                                        {getStage(item)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Action Buttons */}
                        <div className="student-filter-actions">

                            <button
                                type="button"
                                className="student-search-btn"
                                onClick={() => searchStudents()}
                                disabled={loading}
                            >
                                {loading ? "Searching..." : "Search"}
                            </button>

                            <button
                                type="button"
                                className="student-clear-btn"
                                onClick={clearFilters}
                                disabled={loading}
                            >
                                Clear
                            </button>

                        </div>
                    </div>

                    {/* Initial State */}
                    {!searched ? (

                        <div className="student-filter-placeholder">
                            Search by student name or email, or select
                            a status to view your students.
                        </div>

                    ) : students.length === 0 ? (

                        /* No Results */
                        <div className="student-no-results">
                            No students found for the selected filter.
                        </div>

                    ) : (

                        /* Results Table */
                        <div className="table-responsive">

                            <table className="table table-bordered">

                                <thead>
                                <tr>
                                    <th>REGISTRATION NO.</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                                </thead>

                                <tbody>

                                {students.map((s) => {

                                    const candidate = isCandidate(s);
                                    const employee = isEmployee(s);
                                    const conversionBadge = getConversionBadge(s);

                                    return (

                                        <tr key={s.personId}>

                                            <td>
                                                {getDisplayNumber(
                                                    s.personId,
                                                    s.applicationStage
                                                )}
                                            </td>

                                            <td>
                                                    <span className="student-identity-name">
                                                        {s.studentName || "N/A"}
                                                    </span>
                                            </td>

                                            <td>
                                                {s.email || "N/A"}
                                            </td>

                                            <td>
                                                {getStage(s.applicationStage)}
                                            </td>

                                            <td>
                                                <div className="student-identity">

                                                    {/* Employee / Candidate Badge */}
                                                    {employee ? (
                                                        <span className="student-employee-badge">
                                                                Employee
                                                            </span>
                                                    ) : candidate ? (
                                                        <span className="student-candidate-badge">
                                                                Candidate
                                                            </span>
                                                    ) : null}

                                                    {conversionBadge && !employee && (
                                                        <span
                                                            className={`conversion-badge conversion-badge-${conversionBadge.css}`}
                                                        >
                                                                {conversionBadge.label}
                                                            </span>
                                                    )}

                                                    {/* Three Dot Action Menu */}
                                                    <div
                                                        className="student-action-wrapper"
                                                        ref={
                                                            openMenuPersonId === s.personId
                                                                ? menuRef
                                                                : null
                                                        }
                                                    >
                                                        <button
                                                            type="button"
                                                            className="student-more-btn"
                                                            aria-label="Student actions"
                                                            aria-expanded={openMenuPersonId === s.personId}
                                                            onClick={() =>
                                                                setOpenMenuPersonId(
                                                                    openMenuPersonId === s.personId
                                                                        ? null
                                                                        : s.personId
                                                                )
                                                            }
                                                        >
                                                            <span></span>
                                                            <span></span>
                                                            <span></span>
                                                        </button>

                                                        {openMenuPersonId === s.personId && (
                                                            <div className="student-action-menu">

                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setOpenMenuPersonId(null);
                                                                        handleViewApplication(s.personId);
                                                                    }}
                                                                >
                                                                    <i className="bi bi-eye"></i>
                                                                    View Application
                                                                </button>

                                                                {canConvertToEmployee(s) && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setOpenMenuPersonId(null);
                                                                            setConvertStudent(s);
                                                                        }}
                                                                    >
                                                                        <i className="bi bi-person-workspace"></i>
                                                                        Convert to Employee
                                                                    </button>
                                                                )}

                                                                {candidate && s.canEditBatch && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openBatchModal(s)}
                                                                    >
                                                                        <i className="bi bi-calendar2-range"></i>
                                                                        Edit Batch
                                                                    </button>
                                                                )}

                                                                {candidate && (
                                                                    <button
                                                                        type="button"
                                                                        className="student-drop-menu-item"
                                                                        onClick={() => openDropModal(s)}
                                                                    >
                                                                        <i className="bi bi-person-x"></i>
                                                                        Drop Candidate
                                                                    </button>
                                                                )}

                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                        </tr>
                                    );
                                })}

                                </tbody>

                            </table>

                        </div>

                    )}

                </div>
            </div>

            {convertStudent && (
                <ConvertToEmployeeModal
                    student={convertStudent}
                    onClose={() => setConvertStudent(null)}
                    onSuccess={handleConversionSuccess}
                />
            )}

            {/* Edit Batch modal */}
            {batchStudent && (

                <div
                    className="convert-modal-overlay"
                    onClick={() => {
                        if (!batchSaving) setBatchStudent(null);
                    }}
                >

                    <div
                        className="convert-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <h5 className="convert-modal-title">
                            Edit Candidate Batch
                        </h5>

                        <p className="convert-modal-subtitle">
                            Change the batch for{" "}
                            <strong>{batchStudent.studentName}</strong>.
                        </p>

                        <div className="convert-modal-field">

                            <label>Current Batch</label>

                            <input
                                value={batchStudent.batchName || "N/A"}
                                disabled
                            />

                        </div>

                        <div className="convert-modal-field batch-dropdown-field">

                            <label>Select New Batch</label>

                            <div className="batch-custom-dropdown">

                                <button
                                    type="button"
                                    className={`batch-dropdown-trigger ${
                                        batchDropdownOpen ? "active" : ""
                                    }`}
                                    onClick={() =>
                                        setBatchDropdownOpen((prev) => !prev)
                                    }
                                    disabled={batchLoading || batchSaving}
                                >
                                    <span>
                                        {availableBatches.find(
                                            (batch) =>
                                                String(batch.batchId) === String(selectedBatchId)
                                        )?.batchName || "Select Future Batch"}
                                    </span>

                                    <i
                                        className={`bi ${
                                            batchDropdownOpen
                                                ? "bi-chevron-up"
                                                : "bi-chevron-down"
                                        }`}
                                    ></i>
                                </button>

                                {batchDropdownOpen && (
                                    <div className="batch-dropdown-options">

                                        {availableBatches.map((batch) => (

                                            <button
                                                type="button"
                                                key={batch.batchId}
                                                className={`batch-dropdown-option ${
                                                    String(selectedBatchId) ===
                                                    String(batch.batchId)
                                                        ? "selected"
                                                        : ""
                                                }`}
                                                onClick={() => {
                                                    setSelectedBatchId(
                                                        String(batch.batchId)
                                                    );
                                                    setBatchDropdownOpen(false);
                                                }}
                                            >
                                                <span className="batch-option-name">
                                                    {batch.batchName}
                                                </span>

                                                <span className="batch-option-details">
                                                    {batch.startDate}
                                                    {" | "}
                                                    Seats: {batch.maxStudents == null
                                                    ? "Unlimited"
                                                    : Math.max(
                                                        0,
                                                        batch.maxStudents -
                                                        (batch.currentStrength || 0)
                                                    )
                                                }
                                                </span>

                                            </button>

                                        ))}

                                    </div>
                                )}

                            </div>

                        </div>

                        <div className="convert-modal-actions">

                            <button
                                type="button"
                                className="convert-cancel-btn"
                                disabled={batchSaving}
                                onClick={() => setBatchStudent(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="convert-submit-btn"
                                disabled={
                                    batchSaving ||
                                    batchLoading ||
                                    !selectedBatchId ||
                                    Number(selectedBatchId) ===
                                    Number(batchStudent.batchId)
                                }
                                onClick={handleBatchChange}
                            >
                                {batchSaving
                                    ? "Updating..."
                                    : "Update Batch"}
                            </button>

                        </div>

                    </div>

                </div>
            )}

            {/* Drop Candidate modal */}
            {dropStudent && (

                <div
                    className="convert-modal-overlay"
                    onClick={() => {
                        if (!dropSaving) setDropStudent(null);
                    }}
                >

                    <div
                        className="convert-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <h5 className="convert-modal-title">
                            Drop Candidate
                        </h5>

                        <p className="convert-modal-subtitle">
                            Are you sure you want to drop{" "}
                            <strong>{dropStudent.studentName}</strong>?
                        </p>

                        <div className="convert-modal-field">

                            <label>
                                Current Batch
                            </label>

                            <input
                                value={dropStudent.batchName || "N/A"}
                                disabled
                            />

                        </div>

                        <div className="convert-modal-field">

                            <label>
                                Reason for Drop <span style={{color: "red"}}>*</span>
                            </label>

                            <textarea
                                rows="4"
                                maxLength={500}
                                value={dropReason}
                                onChange={(e) =>
                                    setDropReason(e.target.value)
                                }
                                placeholder="Enter the reason for dropping this candidate..."
                                disabled={dropSaving}
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "8px",
                                    resize: "vertical"
                                }}
                            />

                            <small>
                                {dropReason.length}/500 characters
                            </small>

                        </div>

                        <div className="convert-modal-actions">

                            <button
                                type="button"
                                className="convert-cancel-btn"
                                disabled={dropSaving}
                                onClick={() => setDropStudent(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="student-confirm-drop-btn"
                                disabled={
                                    dropSaving ||
                                    !dropReason.trim()
                                }
                                onClick={handleDropCandidate}
                            >
                                {dropSaving
                                    ? "Dropping..."
                                    : "Confirm Drop"}
                            </button>

                        </div>

                    </div>

                </div>
            )}
        </div>
    );
};

export default MyStudents;