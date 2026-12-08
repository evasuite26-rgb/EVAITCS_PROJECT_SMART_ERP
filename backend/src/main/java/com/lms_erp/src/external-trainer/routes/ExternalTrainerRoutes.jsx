import { Routes, Route } from "react-router-dom";

import ExternalTrainerLayout from "../layouts/ExternalTrainerLayout";
import TrainerAssessmentsPage from "../pages/TrainerAssessmentsPage";
import ExternalTrainerAssessmentManagementPage from "../pages/ExternalTrainerAssessmentManagementPage";

// Employee self-service
import MyProfilePage from "../../employee/pages/MyProfilePage";
import ApplyLeavePage from "../../employee/pages/ApplyLeavePage";
import MyLeavesPage from "../../employee/pages/MyLeavesPage";
import EmployeeHolidaysPage from "../../employee/pages/EmployeeHolidaysPage";
import ChangePasswordPage from "../../auth/pages/ChangePasswordPage";
import ExternalTrainerNotificationsPage from "../pages/ExternalTrainerNotificationsPage";
import MyDocumentsPage from "../../employee/pages/MyDocumentsPage";

export default function ExternalTrainerRoutes() {
    return (
        <Routes>

            {/* ============================= */}
            {/* EXTERNAL TRAINER MAIN FLOW */}
            {/* ============================= */}

            <Route element={<ExternalTrainerLayout />}>

                {/* Assessment dashboard */}
                <Route
                    path="/"
                    element={<TrainerAssessmentsPage />}
                />

                {/* Existing assessment request and assessment-taking workflow */}
                <Route
                    path="/assessments"
                    element={<TrainerAssessmentsPage />}
                />

                {/* Separate assigned-batch assessment history page */}
                <Route
                    path="/assessment-management"
                    element={<ExternalTrainerAssessmentManagementPage />}
                />

                {/* Notifications: assessment scheduling and document reminders */}
                <Route
                    path="/notifications"
                    element={<ExternalTrainerNotificationsPage />}
                />

                {/* Self-service document upload opened from document notification */}
                <Route
                    path="/documents"
                    element={<MyDocumentsPage />}
                />

                {/* ============================= */}
                {/* MY ACCOUNT */}
                {/* ============================= */}

                <Route
                    path="/profile"
                    element={<MyProfilePage />}
                />

                <Route
                    path="/change-password"
                    element={<ChangePasswordPage />}
                />

                {/* ============================= */}
                {/* LEAVE MANAGEMENT */}
                {/* ============================= */}

                <Route
                    path="/leaves"
                    element={<MyLeavesPage />}
                />

                <Route
                    path="/apply-leave"
                    element={<ApplyLeavePage />}
                />

                {/* ============================= */}
                {/* HOLIDAY CALENDAR */}
                {/* ============================= */}

                <Route
                    path="/holidays"
                    element={<EmployeeHolidaysPage />}
                />

            </Route>

        </Routes>
    );
}