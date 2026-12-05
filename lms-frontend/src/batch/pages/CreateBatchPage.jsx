import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
    createBatch,
    getActivePrograms,
    getAvailableTrainersByDate,
    generateBatchCode
} from "../services/batchService";

import "../styles/createBatch.css";
import { useToast } from "../../shared/components/ToastContext";

export default function CreateBatchPage() {
    const { showToast } = useToast();

    // =====================================================
    // DROPDOWN DATA
    // =====================================================

    const [programs, setPrograms] = useState([]);
    const [trainers, setTrainers] = useState([]);

    // =====================================================
    // QUERY PARAMETER
    // =====================================================

    const [searchParams] = useSearchParams();
    const preselectedProgramId = searchParams.get("programId");

    // =====================================================
    // FORM STATE
    // =====================================================

    const [form, setForm] = useState({
        batchCode: "",
        personId: "",
        programId: preselectedProgramId || "",
        batchStatusId: "2",
        startDate: "",
        endDate: "",
        minStudents: 4,
        maxStudents: 12
    });

    // =====================================================
    // UI STATES
    // =====================================================

    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [trainerLoading, setTrainerLoading] = useState(false);

    // =====================================================
    // CALCULATE END DATE
    // =====================================================

    const calculateEndDate = (
        startDate,
        durationValue,
        durationType
    ) => {
        if (
            !startDate ||
            !durationValue ||
            !durationType
        ) {
            return "";
        }

        const date = new Date(`${String(startDate).slice(0, 10)}T00:00:00Z`);
        const value = Number(durationValue);

        switch (durationType.toUpperCase()) {
            case "DAY":
            case "DAYS":
                date.setUTCDate(date.getUTCDate() + value);
                break;

            case "WEEK":
            case "WEEKS":
                date.setUTCDate(date.getUTCDate() + value * 7);
                break;

            case "MONTH":
            case "MONTHS":
                date.setUTCMonth(date.getUTCMonth() + value);
                break;

            case "YEAR":
            case "YEARS":
                date.setUTCFullYear(date.getUTCFullYear() + value);
                break;

            default:
                return "";
        }

        return date.toISOString().split("T")[0];
    };

    // =====================================================
    // CALCULATE END DATE USING PROGRAM DURATION
    // =====================================================

    const runDateCalculation = (
        progId,
        currentStartDate
    ) => {
        if (
            !currentStartDate ||
            !progId
        ) {
            return "";
        }

        const selectedProg = programs.find(
            p =>
                String(p.programId) ===
                String(progId)
        );

        if (!selectedProg) {
            return "";
        }

        const durationValue =
            selectedProg.durationValue ||
            selectedProg.durationMonths ||
            0;

        const durationType =
            selectedProg.durationType ||
            "WEEK";

        if (durationValue <= 0) {
            return "";
        }

        return calculateEndDate(
            currentStartDate,
            durationValue,
            durationType
        );
    };

    // =====================================================
    // LOAD INITIAL DATA
    //
    // IMPORTANT:
    // Trainers are NOT loaded here because trainer
    // availability depends on startDate + endDate.
    // =====================================================

    const loadInitialData = async () => {
        try {
            const programResponse = await getActivePrograms();

            const fetchedPrograms =
                programResponse.data || [];

            setPrograms(
                fetchedPrograms
            );

            // Generate batch code when program
            // came from URL.
            if (preselectedProgramId) {
                await autoGenerateBatchCode(
                    preselectedProgramId
                );
            }
        } catch (error) {
            console.error(
                "Dropdown Load Error:",
                error
            );
        } finally {
            setLoading(false);
        }
    };

    // =====================================================
    // GENERATE BATCH CODE
    // =====================================================

    const autoGenerateBatchCode = async (
        programId
    ) => {
        try {
            if (!programId) {
                return;
            }

            const response =
                await generateBatchCode(
                    programId
                );

            setForm(prev => ({
                ...prev,
                batchCode:
                response.data
            }));
        } catch (error) {
            console.error(
                "Batch Code Error:",
                error
            );
        }
    };

    // =====================================================
    // LOAD AVAILABLE TRAINERS
    //
    // This API must return ONLY trainers who are
    // free between startDate and endDate.
    // =====================================================

    const loadAvailableTrainers = async (
        startDate,
        endDate
    ) => {
        if (
            !startDate ||
            !endDate
        ) {
            setTrainers([]);
            return;
        }

        try {
            setTrainerLoading(true);

            const response =
                await getAvailableTrainersByDate(
                    startDate,
                    endDate
                );

            const availableTrainers =
                response.data || [];

            setTrainers(
                availableTrainers
            );

            // If previously selected trainer
            // is no longer available, remove it.
            setForm(prev => {
                if (!prev.personId) {
                    return prev;
                }

                const stillAvailable =
                    availableTrainers.some(
                        trainer =>
                            String(
                                trainer.trainerPersonId
                            ) ===
                            String(
                                prev.personId
                            )
                    );

                if (stillAvailable) {
                    return prev;
                }

                return {
                    ...prev,
                    personId: ""
                };
            });
        } catch (error) {
            console.error(
                "Available Trainer Error:",
                error
            );

            setTrainers([]);

            setForm(prev => ({
                ...prev,
                personId: ""
            }));
        } finally {
            setTrainerLoading(false);
        }
    };

    // =====================================================
    // HANDLE FORM CHANGE
    // =====================================================

    const handleChange = (
        e
    ) => {
        const {
            name,
            value
        } = e.target;

        // =================================================
        // MINIMUM STUDENTS
        // =================================================

        if (
            name === "minStudents" &&
            Number(value) < 4
        ) {
            showToast(
                "Minimum students must be at least 4",
                "error"
            );
            return;
        }

        // =================================================
        // MAXIMUM STUDENTS
        // =================================================

        if (
            name === "maxStudents" &&
            Number(value) > 12
        ) {
            showToast(
                "Maximum students cannot exceed 12",
                "error"
            );
            return;
        }

        // =================================================
        // PROGRAM CHANGE
        // =================================================

        if (name === "programId") {
            autoGenerateBatchCode(
                value
            );

            const calculatedEndDate =
                runDateCalculation(
                    value,
                    form.startDate
                );

            setForm(prev => ({
                ...prev,
                programId: value,
                endDate:
                calculatedEndDate,
                personId: ""
            }));

            // Trainer list will be refreshed
            // by the date useEffect.
            return;
        }

        // =================================================
        // START DATE CHANGE
        // =================================================

        if (name === "startDate") {
            const calculatedEndDate =
                runDateCalculation(
                    form.programId,
                    value
                );

            setForm(prev => ({
                ...prev,
                startDate: value,
                endDate:
                calculatedEndDate,
                personId: ""
            }));

            return;
        }

        // =================================================
        // OTHER FIELDS
        // =================================================

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // =====================================================
    // WHEN DATE RANGE CHANGES
    //
    // Example:
    //
    // Existing:
    // Gaurav -> 19 Sep to 24 Oct
    //
    // New batch:
    // 21 Sep to 14 Dec
    //
    // Gaurav will NOT be returned by backend.
    // =====================================================

    useEffect(() => {
        if (
            form.startDate &&
            form.endDate
        ) {
            loadAvailableTrainers(
                form.startDate,
                form.endDate
            );
        } else {
            setTrainers([]);
        }
    }, [
        form.startDate,
        form.endDate
    ]);

    // =====================================================
    // INITIAL DATA
    // =====================================================

    useEffect(() => {
        loadInitialData();
    }, []);

    // =====================================================
    // SUBMIT
    // =====================================================

    const handleSubmit = async (
        e
    ) => {
        e.preventDefault();

        // =================================================
        // STUDENT VALIDATION
        // =================================================

        if (
            Number(form.minStudents) < 4
        ) {
            showToast(
                "Minimum students should be at least 4",
                "error"
            );
            return;
        }

        if (
            Number(form.maxStudents) > 12
        ) {
            showToast(
                "Maximum students cannot exceed 12",
                "error"
            );
            return;
        }

        if (
            Number(form.minStudents) >
            Number(form.maxStudents)
        ) {
            showToast(
                "Minimum students cannot exceed maximum students",
                "error"
            );
            return;
        }

        // =================================================
        // TRAINER VALIDATION
        // =================================================

        if (!form.personId) {
            showToast(
                "Please select an available trainer",
                "error"
            );
            return;
        }

        setIsSubmitting(true);

        try {
            await createBatch(
                form
            );

            showToast(
                `Batch ${form.batchCode} created successfully`,
                "success"
            );

            // =================================================
            // RESET FORM
            // =================================================

            setForm({
                batchCode: "",
                personId: "",
                programId:
                    preselectedProgramId || "",
                batchStatusId: "2",
                startDate: "",
                endDate: "",
                minStudents: 4,
                maxStudents: 12
            });

            setTrainers([]);

            // Generate new code again if
            // program is preselected.
            if (
                preselectedProgramId
            ) {
                await autoGenerateBatchCode(
                    preselectedProgramId
                );
            }
        } catch (error) {
            console.error(
                "Create Batch Error:",
                error
            );

            // =================================================
            // SHOW ACTUAL BACKEND ERROR
            // Instead of only "Failed to create batch"
            // =================================================

            const message =
                error?.response?.data?.message ||
                error?.response?.data ||
                "Failed to create batch";

            showToast(
                message,
                "error"
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {
        return (
            <div className="create-batch-container">
                <div className="form-card-wrapper">
                    <h2>
                        Loading Form...
                    </h2>
                </div>
            </div>
        );
    }

    // =====================================================
    // UI
    // =====================================================

    return (
        <div className="create-batch-container">

            <div className="form-card-wrapper">

                <h1 className="form-title">
                    Create New Batch
                </h1>

                <form
                    onSubmit={handleSubmit}
                    className="enterprise-form"
                >

                    <div className="form-fields-grid">

                        {/* =================================
                            BATCH CODE
                        ================================= */}

                        <div className="form-group full-width">
                            <label>
                                Auto Generated Batch Code
                            </label>

                            <input
                                type="text"
                                name="batchCode"
                                value={
                                    form.batchCode
                                }
                                placeholder="Select Program First"
                                readOnly
                                disabled
                            />
                        </div>

                        {/* =================================
                            PROGRAM
                        ================================= */}

                        <div className="form-group">
                            <label>
                                Select Program
                            </label>

                            <select
                                name="programId"
                                value={
                                    form.programId
                                }
                                onChange={
                                    handleChange
                                }
                                disabled={
                                    !!preselectedProgramId
                                }
                                required
                            >
                                <option value="">
                                    Select Program
                                </option>

                                {Array.isArray(
                                        programs
                                    ) &&
                                    programs.map(
                                        program => (
                                            <option
                                                key={
                                                    program.programId
                                                }
                                                value={
                                                    program.programId
                                                }
                                            >
                                                {
                                                    program.programName
                                                }
                                            </option>
                                        )
                                    )}
                            </select>
                        </div>

                        {/* =================================
                            TRAINER
                        ================================= */}

                        <div className="form-group">
                            <label>
                                Select Trainer
                            </label>

                            <select
                                name="personId"
                                value={
                                    form.personId
                                }
                                onChange={
                                    handleChange
                                }
                                required
                                disabled={
                                    !form.startDate ||
                                    !form.endDate ||
                                    trainerLoading
                                }
                            >
                                <option value="">
                                    {trainerLoading
                                        ? "Checking trainer availability..."
                                        : !form.startDate ||
                                        !form.endDate
                                            ? "Select dates first"
                                            : trainers.length ===
                                            0
                                                ? "No trainers available"
                                                : "Select Trainer"}
                                </option>

                                {Array.isArray(
                                        trainers
                                    ) &&
                                    trainers.map(
                                        trainer => (
                                            <option
                                                key={
                                                    trainer.trainerPersonId
                                                }
                                                value={
                                                    trainer.trainerPersonId
                                                }
                                            >
                                                {
                                                    trainer.trainerName
                                                }
                                            </option>
                                        )
                                    )}
                            </select>
                        </div>
                        {/* =================================
                            COUNSELLOR
                        ================================= */}
                        {/*<div className="form-group">*/}
                        {/*    <label>Counsellor</label>*/}
                        {/*    <input*/}
                        {/*        type="text"*/}
                        {/*        value="Automatically assigned by system"*/}
                        {/*        readOnly*/}
                        {/*        disabled*/}
                        {/*    />*/}
                        {/*</div>*/}

                        {/* =================================
                            START DATE
                        ================================= */}

                        <div className="form-group">
                            <label>
                                Start Date
                            </label>

                            <input
                                type="date"
                                name="startDate"
                                value={
                                    form.startDate
                                }
                                onChange={
                                    handleChange
                                }
                                required
                            />
                        </div>

                        {/* =================================
                            END DATE
                        ================================= */}

                        <div className="form-group">
                            <label>
                                End Date
                            </label>

                            <input
                                type="date"
                                name="endDate"
                                value={
                                    form.endDate || ""
                                }
                                readOnly
                                disabled
                                required
                            />

                            {form.startDate &&
                                form.programId && (
                                    <div className="auto-date-badge">
                                        Calculated automatically
                                        based on Program Duration
                                    </div>
                                )}
                        </div>

                        {/* =================================
                            MINIMUM STUDENTS
                        ================================= */}

                        <div className="form-group">
                            <label>
                                Minimum Students
                            </label>

                            <input
                                type="number"
                                name="minStudents"
                                value={
                                    form.minStudents
                                }
                                onChange={
                                    handleChange
                                }
                                min="4"
                                max="12"
                                required
                            />
                        </div>

                        {/* =================================
                            MAXIMUM STUDENTS
                        ================================= */}

                        <div className="form-group">
                            <label>
                                Maximum Students
                            </label>

                            <input
                                type="number"
                                name="maxStudents"
                                value={
                                    form.maxStudents
                                }
                                onChange={
                                    handleChange
                                }
                                min="4"
                                max="12"
                                required
                            />
                        </div>

                    </div>

                    {/* =====================================
                        SUBMIT BUTTON
                    ===================================== */}

                    <div className="form-actions-footer">

                        <button
                            type="submit"
                            className="submit-form-btn"
                            disabled={
                                isSubmitting ||
                                trainerLoading
                            }
                        >
                            {isSubmitting
                                ? "Creating Batch..."
                                : "Create Batch"}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    );
}