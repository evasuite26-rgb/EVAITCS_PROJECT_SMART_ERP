import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import CurriculumVersionForm from "../components/CurriculumVersionForm";
import curriculumService from "../services/curriculumService";
import { getProgramById } from "../services/programService";
import "../styles/curriculum.css";

const responseData = (response) => response?.data ?? response;

const CurriculumVersionFormPage = () => {
    const { programId } = useParams();
    const navigate = useNavigate();
    const [program, setProgram] = useState(null);
    const [initialData, setInitialData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        const loadFormData = async () => {
            try {
                setLoading(true);
                setError("");
                const [programResponse, versionsResponse] = await Promise.all([
                    getProgramById(Number(programId)),
                    curriculumService.getCurriculumVersions(Number(programId)),
                ]);
                const programData = responseData(programResponse);
                const versionsData = responseData(versionsResponse);
                const versions = Array.isArray(versionsData)
                    ? versionsData
                    : Array.isArray(versionsData?.content) ? versionsData.content : [];
                const nextVersionNumber = versions.reduce(
                    (max, version) => Math.max(max, Number(version.versionNumber) || 0), 0
                ) + 1;

                // Create Program stores its duration as durationValue + durationType.
                const durationValue = Number(programData?.durationValue);
                const durationType = String(programData?.durationType || "WEEK").toUpperCase();
                const totalWeeksFromProgram = Number.isFinite(durationValue) && durationValue > 0
                    ? (durationType === "MONTH" ? durationValue * 4 : durationValue)
                    : Number(programData?.totalWeeks ?? programData?.numberOfWeeks ?? 0);
                const description = programData?.description ?? "";
                if (!active) return;
                setProgram(programData);
                setInitialData({
                    programId: Number(programId),
                    versionNumber: nextVersionNumber,
                    versionName: `V${nextVersionNumber}`,
                    description,
                    totalWeeks: totalWeeksFromProgram || "",
                });
            } catch (err) {
                console.error("Failed to prepare curriculum version form:", err);
                if (active) setError(err.response?.data?.message || "Could not load program/version details. Please retry.");
            } finally {
                if (active) setLoading(false);
            }
        };
        if (programId && Number.isInteger(Number(programId)) && Number(programId) > 0) {
            loadFormData();
        } else {
            setError("Invalid program ID.");
            setLoading(false);
        }
        return () => { active = false; };
    }, [programId]);

    const handleCreate = async (payload) => {
        try {
            setSaving(true);
            setError("");
            const response = await curriculumService.createCurriculumVersion({
                ...payload,
                programId: Number(programId),
            });
            const created = responseData(response);
            if (created?.curriculumVersionId) {
                navigate(`/admin/programs/${programId}/curriculums/${created.curriculumVersionId}`, { replace: true });
            } else {
                navigate(`/admin/programs/${programId}/curriculums`, { replace: true });
            }
        } catch (err) {
            console.error("Failed to create curriculum version:", err);
            setError(err.response?.data?.message || err.response?.data?.error || "Failed to create curriculum version.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="page-loading">Loading program details...</div>;
    if (error && !initialData) {
        return (
            <div className="curriculum-page">
                <div className="error-message" role="alert">{error}</div>
                <button type="button" className="back-button" onClick={() => navigate(`/admin/programs/${programId}/curriculums`)}>← Back to Curriculum Versions</button>
                <button type="button" onClick={() => window.location.reload()}>Retry</button>
            </div>
        );
    }
    return (
        <div className="curriculum-page">
            {error && <div className="error-message" role="alert">{error}</div>}
            {initialData && (
                <CurriculumVersionForm
                    initialData={initialData}
                    programId={Number(programId)}
                    programName={program?.programName || program?.name || ""}
                    onSubmit={handleCreate}
                    onCancel={() => navigate(`/admin/programs/${programId}/curriculums`)}
                    loading={saving}
                />
            )}
        </div>
    );
};

export default CurriculumVersionFormPage;
