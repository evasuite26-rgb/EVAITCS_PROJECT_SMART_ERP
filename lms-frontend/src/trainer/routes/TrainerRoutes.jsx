import { Routes, Route } from "react-router-dom";
import TrainerDashboardPage from "../pages/TrainerDashboardPage";
import TrainerBatchesPage from "../pages/TrainerBatchesPage";
import CreateTasks from "../pages/CreateTasks";
import ViewTasks from "../pages/ViewTasks";
import ApplyLeavePage from "../../employee/pages/ApplyLeavePage";
import MyLeavesPage from "../../employee/pages/MyLeavesPage";
// import EmployeeHolidaysPage from "../../employee/pages/EmployeeHolidaysPage";
import ChangePasswordPage from "../../auth/pages/ChangePasswordPage";
import TrainerDropRequestsPage from "../pages/TrainerDropRequestsPage";
import MyMeetingsPage from "../../shared/pages/MyMeetingsPage";
import TechnicalAssessmentPage
    from "../../student/pages/TechnicalAssessmentPage";
import TrainerAttendancePage from "../pages/TrainerAttendancePage";
import MyDocumentsPage from "../../employee/pages/MyDocumentsPage";
import NotificationsPage from "../../lead/pages/NotificationsPage";
import Navbar from "../../shared/components/Navbar";
import Sidebar from "../../shared/components/Sidebar";
import MyProfilePage from "../../employee/pages/MyProfilePage";
import EmployeeHolidaysPage from "../../employee/pages/EmployeeHolidaysPage";
const TrainerPageShell = ({ children }) => {
    return (
        <div className="trainer-layout">
            <Sidebar role="TRAINER" />

            <div className="trainer-main">
                <Navbar />

                <div className="trainer-content">
                    {children}
                </div>
            </div>
        </div>
    );
};
export default function TrainerRoutes() {
    return (
        <Routes>
            {/* Dashboard Default Route */}
            <Route
                path="/"
                element={<TrainerDashboardPage />}
            />

            {/* Batches Route */}
            <Route
                path="/batches"
                element={<TrainerBatchesPage />}
            />
            {/* Student Attendance Route */}
            <Route
                path="/attendance"
                element={
                    <TrainerPageShell>
                        <TrainerAttendancePage />
                    </TrainerPageShell>
                }
            />
            {/* FIXED 1: Create Task Route matching Navbar: /trainer/CreateTasks */}
            <Route
                path="/CreateTasks"
                element={<CreateTasks />}
            />

            {/* FIXED 2: View Task Route matching Navbar: /trainer/ViewTasks */}
            <Route
                path="/ViewTasks"
                element={<ViewTasks />}
            />
            <Route
                path="apply-leave"
                element={
                    <TrainerPageShell>
                        <ApplyLeavePage />
                    </TrainerPageShell>
                }
            />

            <Route
                path="profile"
                element={
                    <TrainerPageShell>
                        <MyProfilePage />
                    </TrainerPageShell>
                }
            />
            <Route
                path="leaves"
                element={
                    <TrainerPageShell>
                        <MyLeavesPage />
                    </TrainerPageShell>
                }
            />

            <Route
                path="holidays"
                element={
                    <TrainerPageShell>
                        <EmployeeHolidaysPage />
                    </TrainerPageShell>
                }
            />

            <Route
                path="change-password"
                element={
                    <TrainerPageShell>
                        <ChangePasswordPage />
                    </TrainerPageShell>
                }
            />




            <Route
                path="/drop-requests"
                element={<TrainerDropRequestsPage />}
            />

            {/* Keep the Trainer shell visible on the document checklist page. */}
            <Route
                path="/documents"
                element={
                    <TrainerPageShell>
                        <MyDocumentsPage />
                    </TrainerPageShell>
                }
            />

            <Route
                path="/my-meetings"
                element={
                    <TrainerPageShell>
                        <MyMeetingsPage />
                    </TrainerPageShell>
                }
            />

            <Route
                path="meetings/:meetingId/technical-assessment"
                element={
                    <TrainerPageShell>
                        <TechnicalAssessmentPage />
                    </TrainerPageShell>
                }
            />


            <Route
                path="notifications"
                element={
                    <TrainerPageShell>
                        <NotificationsPage />
                    </TrainerPageShell>
                }
            />

        </Routes>
    );
}