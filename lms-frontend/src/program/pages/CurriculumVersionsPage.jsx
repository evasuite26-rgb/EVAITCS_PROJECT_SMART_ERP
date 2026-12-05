import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import curriculumService from "../services/curriculumService";
import CurriculumVersionTable from "../components/CurriculumVersionTable";
import "../styles/curriculum.css";

const CurriculumVersionsPage = () => {
    const { programId } = useParams();
    const navigate = useNavigate();
    const [versions, setVersions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadVersions = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await curriculumService.getCurriculumVersions(Number(programId));
            setVersions(Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : []);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Failed to load curriculum versions.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (programId) loadVersions();
    }, [programId]);

    const handleCreate = () => navigate(`/admin/programs/${programId}/curriculums/create`);
    const handleView = (version) => navigate(`/admin/programs/${programId}/curriculums/${version.curriculumVersionId}`);
    const handleEdit = (version) => navigate(`/admin/programs/${programId}/curriculums/${version.curriculumVersionId}/edit`);

    const handlePublish = async (version) => {
        if (!window.confirm(`Publish curriculum version ${version.versionNumber}?`)) return;
        try {
            await curriculumService.publishCurriculumVersion(version.curriculumVersionId);
            await loadVersions();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to publish curriculum.");
        }
    };

    const handleArchive = async (version) => {
        if (!window.confirm(`Archive curriculum version ${version.versionNumber}?`)) return;
        try {
            await curriculumService.archiveCurriculumVersion(version.curriculumVersionId);
            await loadVersions();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to archive curriculum.");
        }
    };

    if (loading) {
        return (
            <div className="page-loading">
                Loading curriculum versions...
            </div>
        );
    }

    return (
        <div className="curriculum-page">
            <div className="page-topbar">
                <div>
                    <button className="back-button" onClick={() => navigate("/admin/programs")}>← Programs</button>
                    <h1>Program Curriculum</h1>
                    <p>Manage versioned curriculum for this program.</p>
                </div>
                <button className="primary-button" onClick={handleCreate}>+ Create Version</button>
            </div>
            {error && (
                <div className="error-message">
                    <span>{error}</span>
                    <button type="button" onClick={loadVersions}>Retry</button>
                </div>
            )}
            {!error && versions.length === 0 ? (
                <div className="empty-state">
                    <h3>No Curriculum Versions</h3>
                    <p>This program does not have any curriculum versions yet.</p>
                    <button className="primary-button" onClick={handleCreate}>
                        Create First Version
                    </button>
                </div>
            ) : (
                <CurriculumVersionTable
                    versions={versions}
                onView={handleView}
                onEdit={handleEdit}
                onPublish={handlePublish}
                    onArchive={handleArchive}
                />
            )}
        </div>
    );
};

export default CurriculumVersionsPage;
