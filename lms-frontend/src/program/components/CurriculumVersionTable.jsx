import React from "react";
import {
    CURRICULUM_VERSION_STATUS,
    normalizeCurriculumVersionStatus,
} from "../constants/curriculumVersionStatus";
import "../styles/curriculum.css";

const CurriculumVersionTable = ({
                                    versions = [],
                                    onView,
                                    onEdit,
                                    onPublish,
                                    onArchive,
                                    onCreate,
                                }) => {
    return (
        <div className="curriculum-version-table">
            <div className="table-header">
                <div>
                    <h2>Curriculum Versions</h2>
                    <p>Manage program curriculum versions</p>
                </div>
                {onCreate && (
                    <button type="button" onClick={onCreate}>
                        + Create Version
                    </button>
                )}
            </div>

            {versions.length === 0 ? (
                <div className="empty-state">
                    No curriculum versions found.
                </div>
            ) : (
                <div className="table-wrapper">
                    <table>
                        <thead>
                        <tr>
                            <th>Version</th>
                            <th>Name</th>
                            <th>Total Weeks</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                        </thead>
                        <tbody>
                        {versions.map((version) => {
                            const status = normalizeCurriculumVersionStatus(
                                version.status
                            );
                            const canEdit =
                                status === CURRICULUM_VERSION_STATUS.DRAFT;
                            const canPublish =
                                status === CURRICULUM_VERSION_STATUS.DRAFT;
                            const canArchive =
                                status === CURRICULUM_VERSION_STATUS.PUBLISHED;

                            return (
                                <tr key={version.curriculumVersionId}>
                                    <td>v{version.versionNumber}</td>
                                    <td>{version.versionName || "—"}</td>
                                    <td>{version.totalWeeks ?? "—"}</td>
                                    <td>
                                            <span
                                                className={`status ${status.toLowerCase()}`}
                                                aria-label={`Status: ${status}`}
                                            >
                                                {status}
                                            </span>
                                    </td>
                                    <td>
                                        <div className="action-buttons">
                                            {onView && (
                                                <button
                                                    type="button"
                                                    onClick={() => onView(version)}
                                                >
                                                    View
                                                </button>
                                            )}
                                            {onEdit && canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(version)}
                                                >
                                                    Edit
                                                </button>
                                            )}
                                            {onPublish && canPublish && (
                                                <button
                                                    type="button"
                                                    onClick={() => onPublish(version)}
                                                >
                                                    Publish
                                                </button>
                                            )}
                                            {onArchive && canArchive && (
                                                <button
                                                    type="button"
                                                    onClick={() => onArchive(version)}
                                                >
                                                    Archive
                                                </button>
                                            )}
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
    );
};

export default CurriculumVersionTable;
