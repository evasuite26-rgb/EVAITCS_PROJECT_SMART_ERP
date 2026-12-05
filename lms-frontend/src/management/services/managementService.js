import api from "../../api/axios";

// Added by Shweta - 2026-11-24
const BASE = "/api/management";

const unwrap = (response) => response?.data;

const managementService = {

    // Executive overview
    getDashboard: async () =>
        unwrap(await api.get(`${BASE}/dashboard`)),

    // Daily operational activity
    getActivityTrend: async () =>
        unwrap(await api.get(
            `${BASE}/dashboard/activity-trend`
        )),

    // Employee list with performance and attendance (executive overview)
    getEmployeeOverview: async () =>
        unwrap(await api.get(`${BASE}/dashboard/employees`)),

    // Lead pipeline and counsellor performance (executive overview)
    getLeadOverview: async () =>
        unwrap(await api.get(`${BASE}/dashboard/leads`)),

    // Sales interview, selection and placement reports
    getSalesPerformance: async () =>
        unwrap(await api.get(
            `${BASE}/dashboard/sales-performance`
        )),

    // Candidate lifecycle and operational analytics
    getCurrent15WorkingDayCandidateAnalytics: async () =>
        unwrap(await api.get(
            `${BASE}/analytics/candidates/current-15-working-days`
        )),

    // Candidate register, latest first (page = 0,1,2...; optional stage)
    getCandidateList: async ({ stage, page = 0, size = 10 } = {}) =>
        unwrap(await api.get(
            `${BASE}/analytics/candidates/list`,
            { params: { stage: stage || undefined, page, size } }
        )),

    // Candidate academic assessment and learning analytics
    getCandidateLearningDashboard: async () =>
        unwrap(await api.get(
            `${BASE}/analytics/candidates/learning-dashboard`
        ))
};

export default managementService;