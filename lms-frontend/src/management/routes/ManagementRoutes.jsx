import React from "react";
import { Route } from "react-router-dom";

import ExecutiveManagementDashboardPage
    from "../pages/ExecutiveManagementDashboardPage";

import ExecutiveCandidateAnalyticsPage
    from "../pages/ExecutiveCandidateAnalyticsPage";

    import ExecutiveEmployeeAnalyticsPage
    from "../pages/ExecutiveEmployeeAnalyticsPage";

import "../styles/executiveCandidateAnalytics.css";
import "../styles/executiveEmployee.css";

// Added by Shweta - 2026-11-24
export default function ManagementRoutes() {

    return (
        <>
            <Route
                index
                element={<ExecutiveManagementDashboardPage />}
            />

            <Route
                path="candidate-analytics"
                element={<ExecutiveCandidateAnalyticsPage />}
            />

             <Route
                            path="employee-analytics"
                            element={<ExecutiveEmployeeAnalyticsPage />}
                        />
        </>
    );
}