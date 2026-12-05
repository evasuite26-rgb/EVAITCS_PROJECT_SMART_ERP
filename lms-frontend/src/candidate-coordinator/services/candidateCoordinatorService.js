
import api from "../../api/axios";

// Added by Shweta - 2026-11-26

const BASE_URL = "/api/candidate-coordinator";

export const getCoordinatorDashboard = () =>
    api.get(`${BASE_URL}/dashboard`);

export const getCoordinatorTasks = (params = {}) =>
    api.get(`${BASE_URL}/tasks`, { params });

export const logCoordinatorCall = (taskId, payload) =>
    api.post(`${BASE_URL}/tasks/${taskId}/calls`, payload);

export const getCoordinatorCallHistory = () =>
    api.get(`${BASE_URL}/call-history`);
