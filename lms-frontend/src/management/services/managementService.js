import api from "../../api/axios";

// Added by Shweta - 2026-11-24
const BASE = "/api/management";

const unwrap = (response) => response?.data;

// Changed by Srishti - 2026-12-08 - date range filter
// Only sends ?range= when a range is chosen, so the other pages that call
// these endpoints without a range keep their old 15-working-day report.
const rangeParams = (range) => (range ? { params: { range } } : undefined);

const managementService = {

    // Executive overview
    // range = MONTHLY | QUARTERLY | HALF_YEARLY | YEARLY (omit = latest 15 working days)
    // Changed by Srishti - 2026-12-08 - range added
    getDashboard: async (range) =>
        unwrap(await api.get(`${BASE}/dashboard`, rangeParams(range))),

    // Daily operational activity
    // Changed by Srishti - 2026-12-08 - range added
    getActivityTrend: async (range) =>
        unwrap(await api.get(
            `${BASE}/dashboard/activity-trend`,
            rangeParams(range)
        )),

    // Employee list with performance and attendance (executive overview)
    // Changed by Srishti - 2026-12-08 - range added
    getEmployeeOverview: async (range) =>
        unwrap(await api.get(`${BASE}/dashboard/employees`, rangeParams(range))),

    // Lead pipeline and counsellor performance (executive overview)
    // Changed by Srishti - 2026-12-08 - range added
    getLeadOverview: async (range) =>
        unwrap(await api.get(`${BASE}/dashboard/leads`, rangeParams(range))),

    // Sales interview, selection and placement reports
    // Changed by Srishti - 2026-12-08 - range added
    getSalesPerformance: async (range) =>
        unwrap(await api.get(
            `${BASE}/dashboard/sales-performance`,
            rangeParams(range)
        )),

    // Candidate lifecycle and operational analytics
    // Changed by Srishti - 2026-12-08 - range added
    getCurrent15WorkingDayCandidateAnalytics: async (range) =>
        unwrap(await api.get(
            `${BASE}/analytics/candidates/current-15-working-days`,
            rangeParams(range)
        )),

    // Candidate register, latest first (page = 0,1,2...; optional stage)
    getCandidateList: async ({ stage, page = 0, size = 10 } = {}) =>
        unwrap(await api.get(
            `${BASE}/analytics/candidates/list`,
            { params: { stage: stage || undefined, page, size } }
        )),

    // Candidate academic assessment and learning analytics
    // Changed by Srishti - 2026-12-08 - range added
    getCandidateLearningDashboard: async (range) =>
        unwrap(await api.get(
            `${BASE}/analytics/candidates/learning-dashboard`,
            rangeParams(range)
        ))
};

export default managementService;