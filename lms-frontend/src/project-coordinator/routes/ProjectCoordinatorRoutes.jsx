import { Route } from "react-router-dom";

import ProjectCoordinatorDashboardPage
    from "../pages/ProjectCoordinatorDashboardPage";

import MyMeetingsPage
    from "../../shared/pages/MyMeetingsPage";

import NotificationsPage
    from "../../lead/pages/NotificationsPage";

import TechnicalAssessmentPage
    from "../../student/pages/TechnicalAssessmentPage";

import { EmployeeSelfSubRoutes }
    from "../../employee/routes/EmployeeSelfRoutes";

// Added by Shweta - 2026-11-28
const ProjectCoordinatorRoutes = (
    <>
        <Route
            index
            element={<ProjectCoordinatorDashboardPage />}
        />

        <Route
            path="my-meetings"
            element={<MyMeetingsPage />}
        />

        {/* Added by Shweta - 2026-11-28
            Project Coordinator conducts ITA technical assessments.
            Reuse the existing Trainer assessment component. */}
        <Route
            path="meetings/:meetingId/technical-assessment"
            element={<TechnicalAssessmentPage />}
        />

        <Route
            path="notifications"
            element={<NotificationsPage />}
        />

        {EmployeeSelfSubRoutes}
    </>
);

export default ProjectCoordinatorRoutes;