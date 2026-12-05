import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import CurriculumVersionForm from "../components/CurriculumVersionForm";
import curriculumService from "../services/curriculumService";
import { getProgramById } from "../services/programService";
import "../styles/curriculum.css";

const unwrapList = (value) => {
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.content)) return value.content;
    if (Array.isArray(value?.data)) return value.data;
    return [];
};

const durationToWeeks = (program) => {
    const value = Number(program?.durationValue);
    if (!Number.isFinite(value) || value <= 0) return "";
    const type = String(program?.durationType || "WEEK").trim().toUpperCase();
    // Program duration is stored with a value and a unit. Convert to weeks only
    // when the program uses a different unit, keeping the curriculum duration valid.
    const multipliers = {
        WEEK: 1, WEEKS: 1,
        DAY: 1 / 7, DAYS: 1 / 7,
        MONTH: 52 / 12, MONTHS: 52 / 12,
        YEAR: 52, YEARS: 52
    };
    return Math.max(1, Math.ceil(value * (multipliers[type] ?? 1)));
};

const CurriculumVersionFormPage = () => {
    const { programId, curriculumVersionId } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(curriculumVersionId);
    const [initialData, setInitialData] = useState(null);
    const [program, setProgram] = useState(null);
    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                setPageLoading(true);
                setError("");
                const programResponse = await getProgramById(Number(programId));
                const programData = programResponse?.data ?? programResponse;
                if (active) setProgram(programData);

                if (isEdit) {
                    const version = await curriculumService.getCurriculumVersionById(Number(curriculumVersionId));
                    if (active) setInitialData(version);
                } else {
                    const versionsResponse = await curriculumService.getCurriculumVersions(Number(programId));
                    const versions = unwrapList(versionsResponse);
                    const nextVersionNumber = versions.reduce((max, version) => {
                        const number = Number(version?.versionNumber);
                        return Number.isFinite(number) ? Math.max(max, number) : max;
                    }, 0) + 1;
                    if (active) {
                        setInitialData({
                            programId: Number(programId),
                            versionNumber: nextVersionNumber,
                            versionName: `${programData?.programName || "Curriculum"} V${nextVersionNumber}`,
                            description: programData?.description || "",
                            totalWeeks: durationToWeeks(programData)
                        });
                    }
                }
            } catch (err) {
                if (active) setError(err.response?.data?.message || "Failed to load program details and curriculum versions.");
            } finally {
                if (active) setPageLoading(false);
            }
        };
        load();
        return () => { active = false; };
    }, [isEdit, curriculumVersionId, programId]);

    const handleSubmit = async (data) => {
        try {
            setLoading(true);
            setError("");
            const result = isEdit
                ? await curriculumService.updateCurriculumVersion(Number(curriculumVersionId), data)
                : await curriculumService.createCurriculumVersion(data);
            const id = result?.curriculumVersionId || curriculumVersionId;
            navigate(`/admin/programs/${programId}/curriculums/${id}`);
        } catch (err) {
            setError(err.response?.data?.message || err.response?.data || "Failed to save curriculum version.");
        } finally {
            setLoading(false);
        }
    };

    if (pageLoading) return <div className="page-loading">Loading program and curriculum details...</div>;

    return (
        <div className="curriculum-page">
            <div className="page-topbar compact">
                <div>
                    <button className="back-button" onClick={() => navigate(`/admin/programs/${programId}/curriculums`)}>← Back</button>
                    <h1>{isEdit ? "Edit Curriculum Version" : "Create Curriculum Version"}</h1>
                    {program?.programName && <p className="curriculum-muted">Program: {program.programName}</p>}
                </div>
            </div>
            {error && <div className="error-message">{typeof error === "string" ? error : "Unable to save curriculum version. Please check the supplied details."}</div>}
            <CurriculumVersionForm
                initialData={initialData}
                programId={Number(programId)}
                onSubmit={handleSubmit}
                onCancel={() => navigate(`/admin/programs/${programId}/curriculums`)}
                loading={loading}
                programName={program?.programName || ""}
            />
        </div>
    );
};

export default CurriculumVersionFormPage;
