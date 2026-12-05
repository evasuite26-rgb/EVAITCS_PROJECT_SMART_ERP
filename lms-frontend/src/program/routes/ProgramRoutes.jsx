import { Routes, Route } from "react-router-dom";
import ProgramListPage from "../pages/ProgramListPage";
import CreateProgramPage from "../pages/CreateProgramPage";
import CurriculumVersionsPage from "../pages/CurriculumVersionsPage";
import CurriculumVersionFormPage from "../pages/CurriculumVersionFormPage";
import CurriculumVersionDetailsPage from "../pages/CurriculumVersionDetailsPage";

export default function ProgramRoutes() {
    return (
        <Routes>
            <Route path="/" element={<ProgramListPage />} />
            <Route path="create" element={<CreateProgramPage />} />
            <Route path="edit/:programId" element={<CreateProgramPage />} />
            <Route path=":programId/curriculums" element={<CurriculumVersionsPage />} />
            <Route path=":programId/curriculums/create" element={<CurriculumVersionFormPage />} />
            <Route path=":programId/curriculums/:curriculumVersionId" element={<CurriculumVersionDetailsPage />} />
            <Route path=":programId/curriculums/:curriculumVersionId/edit" element={<CurriculumVersionFormPage />} />
        </Routes>
    );
}
