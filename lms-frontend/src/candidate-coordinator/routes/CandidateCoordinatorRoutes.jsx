
import { Route } from "react-router-dom";

import CandidateCoordinatorDashboardPage
    from "../pages/CandidateCoordinatorDashboardPage";
import NotificationsPage from "../../lead/pages/NotificationsPage";
// Added by Shweta - 2026-11-26
// Candidate Coordinator business routes.
// All operational views reuse one dashboard component.

const CandidateCoordinatorRoutes = (
    <>
        <Route
            index
            element={
                <CandidateCoordinatorDashboardPage view="dashboard" />
            }
        />

        <Route
            path="candidates"
            element={
                <CandidateCoordinatorDashboardPage view="candidates" />
            }
        />

        <Route
            path="in-class"
            element={
                <CandidateCoordinatorDashboardPage view="in-class" />
            }
        />

        <Route
            path="sales"
            element={
                <CandidateCoordinatorDashboardPage view="sales" />
            }
        />

        <Route
            path="placed"
            element={
                <CandidateCoordinatorDashboardPage view="placed" />
            }
        />

        <Route
            path="today-calls"
            element={
                <CandidateCoordinatorDashboardPage view="today-calls" />
            }
        />

        <Route
            path="call-history"
            element={
                <CandidateCoordinatorDashboardPage view="call-history" />
            }
        />
        <Route
    path="notifications"
    element={<NotificationsPage />}
/>

        <Route
            path="escalations"
            element={
                <CandidateCoordinatorDashboardPage view="escalations" />
            }
        />
    </>
);

export default CandidateCoordinatorRoutes;
