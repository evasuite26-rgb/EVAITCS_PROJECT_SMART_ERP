import api from "../../api/axios";
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../../shared/utils/constants";

// =====================================
// LEAD ANALYTICS
// =====================================

export const getLeadAnalytics = async (
    fromDate,
    toDate,
    employeePersonId
) => {

    const response = await api.get(
        "/api/dashboard/lead-analytics",
        {
            params: {
                fromDate: fromDate || null,
                toDate: toDate || null,
                employeePersonId: employeePersonId || null,
            },
        }
    );

    return response.data;
};


// =====================================
// DASHBOARD STATS
// =====================================

export const getDashboardStats = async () => {

    const role =
        localStorage.getItem("role");


    // =====================================
    // ADMIN
    // =====================================

    if (
        role === "ADMIN" ||
        role === "MANAGEMENT"
    ){

        const response =
            await api.get(
                "/api/dashboard/admin"
            );

        return response.data;
    }


    // =====================================
    // COUNSELLOR
    // =====================================

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
    if (isCounsellorRole(role)) {

        const response =
            await api.get(
                "/api/dashboard/counsellor"
            );

        return response.data;
    }


    // =====================================
    // EMPLOYEE
    // =====================================

    if (role === "EMPLOYEE") {

        const employeeId =
            localStorage.getItem("employeeId");

        const response =
            await api.get(
                `/api/dashboard/employee/${employeeId}`
            );

        return response.data;
    }


    return {};
};