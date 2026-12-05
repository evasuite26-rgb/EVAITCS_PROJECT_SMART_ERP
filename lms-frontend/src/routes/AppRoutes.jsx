import { Routes, Route, Navigate } from "react-router-dom";

// =====================================
// RESOURCE
// =====================================
import ResourceLayout from "../resource/layouts/ResourceLayout";
import ResourceRoutes from "../resource/routes/ResourceRoutes";
// =====================================
// CANDIDATE
// =====================================
import CandidateDashboardPage from "../candidate/pages/CandidateDashboard";
// =====================================
// AUTH
// =====================================
import AuthRoutes from "../auth/routes/AuthRoutes";
import ProtectedRoute from "../auth/ProtectedRoute";

// =====================================
// LEAD
// =====================================
import AdminLeadRoutes from "../lead/routes/AdminLeadRoutes";
import CounsellorLeadRoutes from "../lead/routes/CounsellorLeadRoutes";

// =====================================
// EMPLOYEE
// =====================================
import AdminEmployeeRoutes from "../employee/routes/AdminEmployeeRoutes";
import MyDocumentsPage from "../employee/pages/MyDocumentsPage";
// Added by Shweta - Reuse employee self-service routes for Sales roles
import EmployeeSelfRoutes, {
    EmployeeSelfSubRoutes
} from "../employee/routes/EmployeeSelfRoutes";

// =====================================
// ATTENDANCE
// =====================================
// import AdminAttendanceRoutes from "../attendance/routes/AdminAttendanceRoutes";
// import COUNSELLORAttendanceRoutes from "../attendance/routes/COUNSELLORAttendanceRoutes";
// import EmployeeAttendanceRoutes from "../attendance/routes/EmployeeAttendanceRoutes";

// =====================================
// CANDIDATE
// =====================================


// =====================================
// LAYOUTS
// =====================================
import AdminLayout from "../layouts/AdminLayout";
import COUNSELLORLayout from "../layouts/COUNSELLORLayout";
import EmployeeLayout from "../layouts/EmployeeLayout";

// =====================================
// STUDENT
// =====================================
import StudentRoutes from "../student/routes/StudentRoutes";
import ApplicationLandingPage from "../student/pages/ApplicationLandingPage";

// =====================================
// TRAINER
// =====================================
import TrainerRoutes from "../trainer/routes/TrainerRoutes";
import ExternalTrainerRoutes from "../external-trainer/routes/ExternalTrainerRoutes";

// Added by Shweta - Sales module routes
import {
    InterviewCoordinatorRoutes,
    SalesTeamLeadRoutes,
    SalesEmployeeRoutes
} from "../sales/routes/SalesRoutes";

// Added by Shweta - 2026-11-18
import ManagementRoutes from "../management/routes/ManagementRoutes";
import DashboardPage from "../lead/pages/DashboardPage";



import CandidateCoordinatorRoutes
    from "../candidate-coordinator/routes/CandidateCoordinatorRoutes";

import ProjectCoordinatorRoutes
    from "../project-coordinator/routes/ProjectCoordinatorRoutes";
function AppRoutes() {
    return (
        <Routes>

            {/* ===================================== */}
            {/* PUBLIC ROUTES */}
            {/* ===================================== */}

            {AuthRoutes}

            {/* Application Landing */}
            <Route
                path="/application/start/:token"
                element={<ApplicationLandingPage />}
            />


            {/* ===================================== */}
            {/* ADMIN WORKSPACE */}
            {/* ===================================== */}

            <Route
                path="/admin"
                element={
                    <ProtectedRoute allowedRole="ADMIN">
                        <AdminLayout role="ADMIN" />
                    </ProtectedRoute>
                }
            >
                {/* Admin's own dashboard */}
                <Route
                    index
                    element={<DashboardPage />}
                />

                {/* Shared Lead, Student, Program, Batch modules */}
                {AdminLeadRoutes}

                {/* Shared Employee and Operations modules */}
                {AdminEmployeeRoutes}
            </Route>
            {/* ===================================== */}
            {/* MANAGEMENT WORKSPACE */}
            {/* ===================================== */}

            <Route
                path="/management"
                element={
                    <ProtectedRoute allowedRole="MANAGEMENT">
                        <AdminLayout role="MANAGEMENT" />
                    </ProtectedRoute>
                }
            >
                {/* Executive Workspace */}
                {ManagementRoutes()}

                {/* Management employee self-service */}
                {EmployeeSelfSubRoutes}

                {/* ===================================== */}
                {/* ADMIN OPERATIONAL WORKSPACE */}
                {/* ===================================== */}

                <Route path="workspace">
                    {/* Admin Dashboard, rendered inside Management login */}
                    <Route
                        index
                        element={<DashboardPage />}
                    />

                    {/* All shared Admin modules */}
                    {AdminLeadRoutes}
                    {AdminEmployeeRoutes}

                    {/* Resource pages inside the same Management layout */}
                    <Route path="resource">
                        {ResourceRoutes}
                    </Route>
                </Route>
            </Route>

            {/* ===================================== */}
            {/* ADMIN RESOURCES */}
            {/* ===================================== */}
            {/*
                Admin authentication required,
                but AdminLayout is NOT used.

                Therefore:
                ❌ Admin Sidebar
                ❌ Admin Navbar
                ✅ Resource page only
            */}

            {/* ===================================== */}
            {/* ADMIN RESOURCE ROUTES */}
            {/* NO ADMIN NAVBAR / SIDEBAR */}
            {/* ===================================== */}

            <Route
                path="/admin/resource/*"
                element={
                    <ProtectedRoute allowedRole="ADMIN">
                        <ResourceLayout />
                    </ProtectedRoute>
                }
            >
                {ResourceRoutes}
            </Route>


            {/* ===================================== */}
            {/* COUNSELLOR ROUTES */}
            {/* ===================================== */}

            <Route
                path="/COUNSELLOR"
                element={
                    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
                    <ProtectedRoute allowedRole={["COUNSELLOR", "COUNSELLOR_TEAM_LEAD"]}>
                        <COUNSELLORLayout />
                    </ProtectedRoute>
                }
            >

                {/* Dashboard + Lead Module */}
                {CounsellorLeadRoutes}
                <Route path="documents" element={<MyDocumentsPage />} />

                {/* Attendance */}
                {/* {COUNSELLORAttendanceRoutes} */}

            </Route>


            {/* ===================================== */}
            {/* EMPLOYEE ROUTES */}
            {/* ===================================== */}

            <Route
                path="/employee"
                element={
                    <ProtectedRoute allowedRole="EMPLOYEE">
                        <EmployeeLayout />
                    </ProtectedRoute>
                }
            >

                {EmployeeSelfRoutes}

                {/* Attendance */}
                {/* {EmployeeAttendanceRoutes} */}

            </Route>


            {/* ===================================== */}
            {/* STUDENT ROUTES */}
            {/* ===================================== */}

            <Route
                path="/student/*"
                element={
                    <ProtectedRoute allowedRole={["STUDENT", "LEAD"]}>
                        <StudentRoutes />
                    </ProtectedRoute>
                }
            />





            {/* ===================================== */}
            {/* TRAINER ROUTES */}
            {/* ===================================== */}

            <Route
                path="/trainer/*"
                element={
                    <ProtectedRoute allowedRole="TRAINER">
                        <TrainerRoutes />
                    </ProtectedRoute>
                }
            />
            {/* ===================================== */}
            {/* CANDIDATE ROUTES */}
            {/* ===================================== */}

            <Route
                path="/candidate/dashboard"
                element={
                    <ProtectedRoute allowedRole="CANDIDATE">
                        <CandidateDashboardPage />
                    </ProtectedRoute>
                }
            />


            {/* ===================================== */}
            {/* SALES TEAM LEAD ROUTES */}
            {/* ===================================== */}

            {/* Added by Shweta - Sales Team Lead protected routes */}
            <Route
                path="/sales/team-lead"
                element={
                    <ProtectedRoute allowedRole="TEAMLEAD">
                        <EmployeeLayout />
                    </ProtectedRoute>
                }
            >
                {SalesTeamLeadRoutes}

                {EmployeeSelfSubRoutes}
            </Route>

            {/* Added by Shweta - Sales Employee protected routes */}
            <Route
                path="/sales/employee"
                element={
                    <ProtectedRoute allowedRole="TEAMSALES">
                        <EmployeeLayout />
                    </ProtectedRoute>
                }
            >
                {SalesEmployeeRoutes}

                {EmployeeSelfSubRoutes}
            </Route>

            {/* Added by Shweta - 2026-11-17
    Interview Coordinator protected routes
*/}
            <Route
                path="/interview-coordinator"
                element={
                    <ProtectedRoute allowedRole="INTERVIEW_COORDINATOR">
                        <EmployeeLayout />
                    </ProtectedRoute>
                }
            >
                {InterviewCoordinatorRoutes}

                {EmployeeSelfSubRoutes}
            </Route>

            <Route
                path="/external-trainer/*"
                element={
                    <ProtectedRoute allowedRole="EXTERNAL_TRAINER">
                        <ExternalTrainerRoutes />
                    </ProtectedRoute>
                }
            />

            {/* ===================================== */}
            {/* FALLBACK */}
            {/* ===================================== */}

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />

            {/* Added by Shweta - 2026-11-26 */}
            {/* Candidate Coordinator Workspace */}

            <Route
                path="/candidate-coordinator"
                element={
                    <ProtectedRoute allowedRole="CANDIDATE_COORDINATOR">
                        <EmployeeLayout />
                    </ProtectedRoute>
                }
            >
                {CandidateCoordinatorRoutes}

                {/* Reuse existing employee self-service routes */}
                {EmployeeSelfSubRoutes}
            </Route>

            {/* Added by Shweta - 2026-11-28 */}
            <Route
                path="/project-coordinator"
                element={
                    <ProtectedRoute allowedRole="PROJECT_COORDINATOR">
                        <EmployeeLayout />
                    </ProtectedRoute>
                }
            >
                {ProjectCoordinatorRoutes}
            </Route>

        </Routes>
    );
}

export default AppRoutes;