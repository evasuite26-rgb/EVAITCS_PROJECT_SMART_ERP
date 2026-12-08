import { useEffect, useState } from "react";
import {
    getBatchCurriculum,
    assignBatchCurriculum,
    migrateBatchCurriculum,
} from "../services/batchService";
import { getUtcToday } from "../../shared/utils/formatDate";
import curriculumService from "../../program/services/curriculumService";
import "../styles/BatchCurriculumMigrationSection.css";

const getToday = () => getUtcToday();

export default function BatchCurriculumMigrationSection({
                                                            batchId,
                                                            programId,
                                                        }) {
    const [currentCurriculum, setCurrentCurriculum] = useState(null);
    const [publishedVersions, setPublishedVersions] = useState([]);
    const [selectedVersionId, setSelectedVersionId] = useState("");
    const [effectiveFrom, setEffectiveFrom] = useState(getToday());
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadData = async () => {
        setLoading(true);
        setError("");

        try {
            const [curriculumResult, versionsResult] =
                await Promise.allSettled([
                    getBatchCurriculum(batchId),
                    curriculumService.getCurriculumVersions(programId),
                ]);

            if (curriculumResult.status === "fulfilled") {
                const response = curriculumResult.value;
                setCurrentCurriculum(response?.data ?? response);
            } else {
                setCurrentCurriculum(null);
            }

            if (versionsResult.status === "fulfilled") {
                const result = versionsResult.value;
                const versions = Array.isArray(result)
                    ? result
                    : result?.data ?? [];

                const currentResponse =
                    curriculumResult.status === "fulfilled"
                        ? curriculumResult.value
                        : null;

                const current =
                    currentResponse?.data ?? currentResponse;

                const currentId = current?.curriculumVersionId;

                setPublishedVersions(
                    versions.filter((version) =>
                        String(version.status).toUpperCase() === "PUBLISHED"
                        && String(version.curriculumVersionId) !== String(currentId)
                    )
                );
            } else {
                setPublishedVersions([]);
                setError(
                    "Unable to load curriculum versions. Please refresh and try again."
                );
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                "Unable to load curriculum assignment details."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (batchId && programId) {
            loadData();
        } else {
            setLoading(false);
            setError("Batch or program information is missing.");
        }
        // Reload when the selected batch or program changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [batchId, programId]);

    const handleMigration = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");

        if (!selectedVersionId) {
            setError("Please select a published curriculum version.");
            return;
        }

        if (!effectiveFrom || effectiveFrom > getToday()) {
            setError("Migration date cannot be in the future.");
            return;
        }

        const selectedVersion = publishedVersions.find(
            (version) =>
                String(version.curriculumVersionId) ===
                String(selectedVersionId)
        );

        if (!selectedVersion) {
            setError("The selected published curriculum version is invalid.");
            return;
        }

        const isInitialAssignment = !currentCurriculum?.curriculumVersionId;
        const confirmed = window.confirm(
            isInitialAssignment
                ? `Assign ${selectedVersion.versionName} to this batch?`
                : `Migrate batch to ${selectedVersion.versionName}? The current assignment will be closed and its history retained.`
        );

        if (!confirmed) return;

        try {
            setSaving(true);

            const assignmentPayload = {
                curriculumVersionId: Number(selectedVersionId),
                effectiveFrom,
            };
            if (isInitialAssignment) {
                await assignBatchCurriculum(batchId, assignmentPayload);
            } else {
                await migrateBatchCurriculum(batchId, assignmentPayload);
            }

            setMessage(isInitialAssignment ? "Curriculum assigned successfully." : "Curriculum migrated successfully.");
            setSelectedVersionId("");
            await loadData();
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Curriculum assignment or migration failed. No changes should be assumed."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <section className="curriculum-migration-card">
                <h2>Curriculum Assignment</h2>
                <p>Loading curriculum details...</p>
            </section>
        );
    }

    return (
        <section className="curriculum-migration-card">
            <div className="curriculum-migration-heading">
                <div>
                    <h2>Curriculum Assignment</h2>
                    <p>
                        Assign a published curriculum for a new batch, or explicitly migrate an existing batch when needed.
                    </p>
                </div>
                <span className="curriculum-admin-tag">Admin only</span>
            </div>

            {currentCurriculum?.curriculumVersionId ? (
                <div className="curriculum-current-version">
                    <span>Currently assigned</span>
                    <strong>
                        {currentCurriculum.versionName || "Current curriculum"}
                    </strong>
                    <span>
                        Version ID: {currentCurriculum.curriculumVersionId}
                        {" · "}
                        {currentCurriculum.totalWeeks ?? "—"} weeks
                    </span>
                </div>
            ) : (
                <p className="curriculum-migration-notice">
                    No curriculum is assigned yet. Select a published version below to assign the batch’s first curriculum.
                </p>
            )}

            {error && (
                <div className="curriculum-migration-error" role="alert">
                    {error}
                </div>
            )}

            {message && (
                <div className="curriculum-migration-success" role="status">
                    {message}
                </div>
            )}

            <form onSubmit={handleMigration}>
                <label htmlFor={`target-curriculum-${batchId}`}>
                    New published curriculum
                </label>

                <select
                    id={`target-curriculum-${batchId}`}
                    value={selectedVersionId}
                    onChange={(event) =>
                        setSelectedVersionId(event.target.value)
                    }
                    disabled={
                        saving
                    }
                    required
                >
                    <option value="">Select a curriculum version</option>
                    {publishedVersions.map((version) => (
                        <option
                            key={version.curriculumVersionId}
                            value={version.curriculumVersionId}
                        >
                            {version.versionName} — V{version.versionNumber}
                            {" · "}
                            {version.totalWeeks} weeks
                        </option>
                    ))}
                </select>

                <label htmlFor={`effective-date-${batchId}`}>
                    Migration effective date
                </label>

                <input
                    id={`effective-date-${batchId}`}
                    type="date"
                    value={effectiveFrom}
                    max={getToday()}
                    onChange={(event) =>
                        setEffectiveFrom(event.target.value)
                    }
                    disabled={saving}
                    required
                />

                <button
                    type="submit"
                    disabled={
                        saving ||
                        !selectedVersionId ||
                        publishedVersions.length === 0
                    }
                >
                    {saving ? (currentCurriculum?.curriculumVersionId ? "Migrating..." : "Assigning...") : (currentCurriculum?.curriculumVersionId ? "Migrate Curriculum" : "Assign Curriculum")}
                </button>
            </form>

            <p className="curriculum-migration-footnote">
                Migration is explicit. The old assignment is retained as
                history, and missing progress records for the new version
                are initialized. Review progress mapping before migrating
                a batch that is already in progress.
            </p>
        </section>
    );
}