import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import curriculumService from "../services/curriculumService";
import { getProgramById } from "../services/programService";

import CurriculumVersionDetails from "../components/CurriculumVersionDetails";
import CurriculumVersionForm from "../components/CurriculumVersionForm";
import CurriculumWeekForm from "../components/CurriculumWeekForm";
import CurriculumMilestoneForm from "../components/CurriculumMilestoneForm";
import {
    CURRICULUM_VERSION_STATUS,
    normalizeCurriculumVersionStatus,
} from "../constants/curriculumVersionStatus";

import { useToast } from "../../shared/components/ToastContext";
import "../styles/curriculum.css";

const CurriculumVersionDetailsPage = () => {
    const { programId, curriculumVersionId } = useParams();
    const navigate = useNavigate();
    const versionId = Number(curriculumVersionId);

    const { showToast } = useToast();

    const [curriculum, setCurriculum] = useState(null);
    const [programName, setProgramName] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [formType, setFormType] = useState(null);
    const [editingData, setEditingData] = useState(null);

    // Keep Add/Edit topic mode explicit.
    const [topicMode, setTopicMode] = useState("ADD");
    const [inlineTopicEditor, setInlineTopicEditor] = useState(null);

    // Shared confirmation dialog for publish, archive and delete actions.
    const [confirmation, setConfirmation] = useState(null);

    // --------------------------------------------------
    // LOAD CURRICULUM
    // --------------------------------------------------

    const loadCurriculum = async (showPageLoader = true) => {
        try {
            if (showPageLoader) {
                setLoading(true);
            }

            setError("");

            const data =
                await curriculumService.getCompleteCurriculum(versionId);

            setCurriculum(data);
        } catch (err) {
            console.error("Failed to load curriculum:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load curriculum."
            );
        } finally {
            if (showPageLoader) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        if (curriculumVersionId) {
            loadCurriculum(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [curriculumVersionId]);

    // --------------------------------------------------
    // LOAD PROGRAM NAME
    // --------------------------------------------------

    useEffect(() => {
        let active = true;

        const loadProgramName = async () => {
            try {
                const response = await getProgramById(Number(programId));
                const data = response?.data ?? response;

                if (active) {
                    setProgramName(
                        data?.programName ||
                        data?.name ||
                        data?.title ||
                        ""
                    );
                }
            } catch (err) {
                // Curriculum remains usable if program metadata is unavailable.
                console.error("Failed to load program name:", err);
            }
        };

        if (programId) {
            loadProgramName();
        }

        return () => {
            active = false;
        };
    }, [programId]);

    // --------------------------------------------------
    // FORM HELPERS
    // --------------------------------------------------

    const closeForm = () => {
        setFormType(null);
        setEditingData(null);
        setTopicMode("ADD");
        setInlineTopicEditor(null);
    };

    // --------------------------------------------------
    // CUSTOM CONFIRMATION DIALOG
    // --------------------------------------------------

    const askConfirmation = (
        message,
        operation,
        successMessage,
        title = "Are you sure?"
    ) => {
        if (saving) return;

        setConfirmation({
            message,
            operation,
            successMessage,
            title,
        });
    };

    const cancelConfirmation = () => {
        if (saving) return;
        setConfirmation(null);
    };

    const confirmAction = async () => {
        if (!confirmation || saving) return;

        const {
            operation,
            successMessage,
        } = confirmation;

        try {
            setSaving(true);
            setConfirmation(null);

            await operation();
            await loadCurriculum(false);

            showToast(
                successMessage,
                "success",
                "Success"
            );
        } catch (err) {
            console.error("Confirmed action failed:", err);

            showToast(
                err.response?.data?.message ||
                "The requested operation failed.",
                "error",
                "Operation Failed"
            );
        } finally {
            setSaving(false);
        }
    };

    // --------------------------------------------------
    // SAVE / UPDATE OPERATIONS
    // --------------------------------------------------

    const runSave = async (
        operation,
        errorMessage,
        successMessage = "Changes saved successfully."
    ) => {
        try {
            setSaving(true);

            await operation();

            closeForm();

            await loadCurriculum(false);

            showToast(
                successMessage,
                "success",
                "Success"
            );
        } catch (err) {
            console.error("Failed to save curriculum data:", err);

            showToast(
                err.response?.data?.message || errorMessage,
                "error",
                "Save Failed"
            );
        } finally {
            setSaving(false);
        }
    };

    // --------------------------------------------------
    // WEEK HANDLERS
    // --------------------------------------------------

    const handleWeekSubmit = (data) =>
        runSave(
            () =>
                editingData?.curriculumWeekId
                    ? curriculumService.updateWeek(
                        editingData.curriculumWeekId,
                        data
                    )
                    : curriculumService.addWeek(versionId, data),
            "Failed to save week.",
            editingData?.curriculumWeekId
                ? "Week updated successfully."
                : "Week added successfully."
        );

    // --------------------------------------------------
    // TOPIC HANDLERS
    // --------------------------------------------------

    const handleTopicSubmit = (data) => {
        const weekId = Number(
            editingData?.curriculumWeekId ??
            data?.curriculumWeekId
        );

        // EDIT always calls PUT.
        if (
            topicMode === "EDIT" &&
            editingData?.curriculumTopicId
        ) {
            return runSave(
                () =>
                    curriculumService.updateTopic(
                        editingData.curriculumTopicId,
                        {
                            ...data,
                            curriculumWeekId: weekId,
                            displayOrder: Number(
                                editingData.displayOrder ??
                                data.displayOrder ??
                                1
                            ),
                        }
                    ),
                "Failed to update topic.",
                "Topic updated successfully."
            );
        }

        // ADD always calls POST.
        if (!Number.isInteger(weekId) || weekId <= 0) {
            showToast(
                "Close this form and click Add Topic inside the required week.",
                "error",
                "Week Not Identified"
            );
            return;
        }

        // Display order remains managed by the existing backend logic.
        const {
            displayOrder: _ignoredDisplayOrder,
            ...topicData
        } = data;

        return runSave(
            () =>
                curriculumService.addTopic(weekId, {
                    ...topicData,
                    curriculumWeekId: weekId,
                }),
            "Failed to add topic.",
            "Topic added successfully."
        );
    };

    // --------------------------------------------------
    // MILESTONE HANDLERS
    // --------------------------------------------------

    const handleMilestoneSubmit = (data) =>
        runSave(
            () =>
                editingData?.milestoneId
                    ? curriculumService.updateMilestone(
                        editingData.milestoneId,
                        data
                    )
                    : curriculumService.addMilestone(
                        versionId,
                        data
                    ),
            "Failed to save milestone.",
            editingData?.milestoneId
                ? "Milestone updated successfully."
                : "Milestone added successfully."
        );

    // --------------------------------------------------
    // VERSION HANDLER
    // --------------------------------------------------

    const handleVersionSubmit = (data) =>
        runSave(
            () =>
                curriculumService.updateCurriculumVersion(
                    versionId,
                    data
                ),
            "Failed to update curriculum version.",
            "Curriculum version updated successfully."
        );

    // --------------------------------------------------
    // PUBLISH / ARCHIVE
    // --------------------------------------------------

    const handlePublish = () => {
        askConfirmation(
            "Are you sure you want to publish this curriculum?",
            () =>
                curriculumService.publishCurriculumVersion(versionId),
            "Curriculum published successfully.",
            "Publish Curriculum?"
        );
    };

    const handleArchive = () => {
        askConfirmation(
            "Are you sure you want to archive this curriculum?",
            () =>
                curriculumService.archiveCurriculumVersion(versionId),
            "Curriculum archived successfully.",
            "Archive Curriculum?"
        );
    };

    // --------------------------------------------------
    // LOADING / ERROR STATES
    // --------------------------------------------------

    if (loading) {
        return (
            <div className="page-loading">
                Loading curriculum...
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-error">
                <p>{error}</p>

                <button
                    type="button"
                    onClick={() => loadCurriculum(true)}
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!curriculum) {
        return (
            <div className="empty-state">
                Curriculum not found.
            </div>
        );
    }

    const curriculumStatus = normalizeCurriculumVersionStatus(
        curriculum.status
    );

    const editable =
        curriculumStatus === CURRICULUM_VERSION_STATUS.DRAFT;

    // --------------------------------------------------
    // PAGE UI
    // --------------------------------------------------

    return (
        <div className="curriculum-page">
            <div className="page-topbar">
                <div>
                    <button
                        type="button"
                        className="back-button"
                        onClick={() =>
                            navigate(
                                `/admin/programs/${programId}/curriculums`
                            )
                        }
                    >
                        ← Back
                    </button>

                    <h1>
                        {programName ||
                            curriculum.programName ||
                            curriculum.versionName ||
                            "Curriculum"}
                    </h1>

                    <p>
                        Curriculum Version {curriculum.versionNumber}
                    </p>
                    <span
                        className={`status ${curriculumStatus.toLowerCase()}`}
                        aria-label={`Curriculum status: ${curriculumStatus}`}
                    >
                        {curriculumStatus}
                    </span>
                </div>

                <div className="page-actions">
                    {editable && (
                        <>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => {
                                    setEditingData(curriculum);
                                    setFormType("version");
                                }}
                            >
                                Edit Version
                            </button>

                            <button
                                type="button"
                                className="primary-button"
                                onClick={handlePublish}
                                disabled={saving}
                            >
                                Publish
                            </button>
                        </>
                    )}

                    {curriculumStatus === CURRICULUM_VERSION_STATUS.PUBLISHED && (
                        <button
                            type="button"
                            onClick={handleArchive}
                            disabled={saving}
                        >
                            Archive
                        </button>
                    )}
                </div>
            </div>

            <CurriculumVersionDetails
                curriculum={curriculum}
                editable={editable}

                // Weeks
                onAddWeek={() => {
                    setEditingData(null);
                    setFormType("week");
                }}

                onEditWeek={(week) => {
                    setEditingData(week);
                    setFormType("week");
                }}

                onDeleteWeek={(week) => {
                    askConfirmation(
                        `Delete Week ${week.weekNumber}? This action cannot be undone.`,
                        () =>
                            curriculumService.deleteWeek(
                                week.curriculumWeekId
                            ),
                        `Week ${week.weekNumber} deleted successfully.`,
                        "Delete Week?"
                    );
                }}

                // Topics
                onAddTopic={(week) => {
                    setTopicMode("ADD");

                    const data = {
                        curriculumWeekId: week.curriculumWeekId,
                    };

                    setEditingData(data);
                    setFormType(null);

                    setInlineTopicEditor({
                        weekId: week.curriculumWeekId,
                        mode: "ADD",
                        initialData: null,
                    });
                }}

                onEditTopic={(week, topic) => {
                    setTopicMode("EDIT");

                    const data = {
                        ...topic,
                        curriculumWeekId: week.curriculumWeekId,
                    };

                    setEditingData(data);
                    setFormType(null);

                    setInlineTopicEditor({
                        weekId: week.curriculumWeekId,
                        mode: "EDIT",
                        initialData: data,
                    });
                }}

                inlineTopicEditor={inlineTopicEditor}
                onSubmitInlineTopic={handleTopicSubmit}
                onCancelInlineTopic={closeForm}
                topicSaving={saving}

                onDeleteTopic={(topic) => {
                    askConfirmation(
                        `Delete topic "${topic.topicName}"? This action cannot be undone.`,
                        () =>
                            curriculumService.deleteTopic(
                                topic.curriculumTopicId
                            ),
                        `Topic "${topic.topicName}" deleted successfully.`,
                        "Delete Topic?"
                    );
                }}

                // Milestones
                onAddMilestone={() => {
                    setEditingData(null);
                    setFormType("milestone");
                }}

                onEditMilestone={(milestone) => {
                    setEditingData(milestone);
                    setFormType("milestone");
                }}

                onDeleteMilestone={(milestone) => {
                    askConfirmation(
                        `Delete milestone "${milestone.milestoneName}"? This action cannot be undone.`,
                        () =>
                            curriculumService.deleteMilestone(
                                milestone.milestoneId
                            ),
                        `Milestone "${milestone.milestoneName}" deleted successfully.`,
                        "Delete Milestone?"
                    );
                }}
            />

            {/* Version / Week / Milestone Forms */}
            {formType && (
                <div className="form-modal-backdrop">
                    <div className="form-modal">
                        {formType === "version" && (
                            <CurriculumVersionForm
                                initialData={editingData}
                                programId={
                                    curriculum.programId ||
                                    Number(programId)
                                }
                                onSubmit={handleVersionSubmit}
                                onCancel={closeForm}
                                loading={saving}
                            />
                        )}

                        {formType === "week" && (
                            <CurriculumWeekForm
                                initialData={editingData}
                                curriculumVersionId={versionId}
                                totalWeeks={curriculum.totalWeeks}
                                existingWeeks={curriculum.weeks || []}
                                onSubmit={handleWeekSubmit}
                                onCancel={closeForm}
                                loading={saving}
                            />
                        )}

                        {formType === "milestone" && (
                            <CurriculumMilestoneForm
                                initialData={editingData}
                                curriculumVersionId={versionId}
                                totalWeeks={curriculum.totalWeeks}
                                milestones={curriculum.milestones || []}
                                onSubmit={handleMilestoneSubmit}
                                onCancel={closeForm}
                                loading={saving}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Fixed confirmation modal: stays centered in the viewport */}
            {confirmation && (
                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 999999,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "20px",
                        backgroundColor: "rgba(15, 23, 42, 0.60)",
                        backdropFilter: "blur(4px)",
                        WebkitBackdropFilter: "blur(4px)",
                    }}
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !saving
                        ) {
                            setConfirmation(null);
                        }
                    }}
                >
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="curriculum-confirm-title"
                        aria-describedby="curriculum-confirm-message"
                        style={{
                            width: "100%",
                            maxWidth: "440px",
                            boxSizing: "border-box",
                            padding: "28px",
                            borderRadius: "16px",
                            backgroundColor: "#ffffff",
                            boxShadow: "0 24px 80px rgba(0, 0, 0, 0.28)",
                            border: "1px solid #e2e8f0",
                            textAlign: "center",
                            animation: "curriculumModalIn 180ms ease-out",
                        }}
                        onMouseDown={(event) => event.stopPropagation()}
                    >


                        <h3
                            id="curriculum-confirm-title"
                            style={{
                                margin: "0 0 12px",
                                fontSize: "22px",
                                fontWeight: 700,
                                color: "#0f172a",
                            }}
                        >
                            {confirmation.title}
                        </h3>

                        <p
                            id="curriculum-confirm-message"
                            style={{
                                margin: 0,
                                fontSize: "15px",
                                lineHeight: 1.6,
                                color: "#64748b",
                                overflowWrap: "anywhere",
                            }}
                        >
                            {confirmation.message}
                        </p>

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "center",
                                gap: "12px",
                                marginTop: "28px",
                            }}
                        >
                            <button
                                type="button"
                                disabled={saving}
                                onClick={cancelConfirmation}
                                style={{
                                    minHeight: "44px",
                                    padding: "0 20px",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "9px",
                                    background: "#ffffff",
                                    color: "#334155",
                                    fontWeight: 600,
                                    cursor: saving ? "not-allowed" : "pointer",
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={saving}
                                onClick={confirmAction}
                                style={{
                                    minHeight: "44px",
                                    padding: "0 20px",
                                    border: "1px solid #dc2626",
                                    borderRadius: "9px",
                                    background: "#dc2626",
                                    color: "#ffffff",
                                    fontWeight: 600,
                                    cursor: saving ? "not-allowed" : "pointer",
                                    opacity: saving ? 0.65 : 1,
                                }}
                            >
                                {saving ? "Please wait..." : "Confirm"}
                            </button>
                        </div>
                    </div>

                    <style>
                        {`@keyframes curriculumModalIn {
                            from { opacity: 0; transform: translateY(10px) scale(0.98); }
                            to { opacity: 1; transform: translateY(0) scale(1); }
                        }`}
                    </style>
                </div>
            )}
        </div>
    );
};

export default CurriculumVersionDetailsPage;
