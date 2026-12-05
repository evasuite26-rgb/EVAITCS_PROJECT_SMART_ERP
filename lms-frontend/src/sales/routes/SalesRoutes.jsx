
import { Route } from "react-router-dom";

import SalesDashboardPage from "../pages/SalesDashboardPage";
import SalesAssignmentPage from "../pages/SalesAssignmentPage";
import SalesStudentProfilePage from "../pages/SalesStudentProfilePage";
import SalesInterviewSchedulerPage from "../pages/SalesInterviewSchedulerPage";
import NotificationsPage from "../../lead/pages/NotificationsPage";
import SalesNotifications from "../components/SalesNotifications";
import SalesInterviewHoldManagementPage from "../pages/SalesInterviewHoldManagementPage";
import SalesInterviewHistory from "../components/SalesInterviewHistory";
import InterviewCoordinatorDashboardPage
    from "../pages/InterviewCoordinatorDashboardPage";

// Added by Shweta - 2026-11-23
// Interview Coordinator routes.
// Shared self-service routes are registered centrally in AppRoutes.

const InterviewCoordinatorRoutes = (
    <>
        <Route
            index
            element={<InterviewCoordinatorDashboardPage />}
        />

        <Route
            path="notifications"
            element={<SalesNotifications />}
        />
    </>
);

// Sales Team Lead business routes.
const SalesTeamLeadRoutes = (
    <>
        <Route
            index
            element={<SalesDashboardPage />}
        />

        <Route
            path="interview-scheduler"
            element={<SalesInterviewHoldManagementPage />}
        />

        <Route
            path="assign-students"
            element={<SalesAssignmentPage />}
        />

        <Route
            path="notifications"
            element={<NotificationsPage />}
        />
    </>
);

// Sales Employee business routes.
const SalesEmployeeRoutes = (
    <>
        <Route
            index
            element={<SalesDashboardPage />}
        />

        <Route
            path="students/:studentPersonId"
            element={<SalesStudentProfilePage />}
        />

        <Route
            path="candidate-history"
            element={<SalesInterviewHistory />}
        />

        <Route
            path="notifications"
            element={<NotificationsPage />}
        />

        <Route
            path="interview-scheduler"
            element={<SalesInterviewSchedulerPage />}
        />
    </>
);

export {
    InterviewCoordinatorRoutes,
    SalesTeamLeadRoutes,
    SalesEmployeeRoutes
};
