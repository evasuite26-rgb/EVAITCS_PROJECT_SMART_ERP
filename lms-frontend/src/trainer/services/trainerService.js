import { normalizeBatchCurriculum } from "../utils/topicProgressStatus";
import api from "../../api/axios";

const BASE_URL = "/api/trainers";
const BATCH_URL = "/api/trainer-batches";
const TASK_URL = "/api/trainer-tasks";
const CURRICULUM_BATCH_URL = "/api/batches";

// =========================
// GET ALL TRAINERS (ADMIN)
// =========================
export const getAllTrainers = async () => {
    const { data } = await api.get(BASE_URL);
    return data;
};



// =========================
// GET MY TRAINER DASHBOARD
// =========================
export const getTrainerDashboard = async () => {
    const { data } = await api.get(`${BASE_URL}/dashboard`);
    return data;
};

// =========================
// GET MY STUDENTS
// =========================
export const getTrainerStudents = async () => {
    const { data } = await api.get(`${BASE_URL}/students`);
    return data;
};

// =========================
// GET CURRENT BATCH STUDENTS
// =========================
export const getCurrentStudents = async () => {
    const { data } = await api.get(`${BASE_URL}/current-students`);
    return data;
};

// =========================
// GET MY BATCHES
// =========================
export const getTrainerBatches = async () => {
    const { data } = await api.get(BATCH_URL);
    return data;
};

// =========================
// GET ALL BATCH DETAILS
// =========================
export const getAllBatchDetails = async () => {
    const { data } = await api.get(`${BATCH_URL}/all-batches`);
    return data;
};

// =========================
// GET BATCH SUMMARY
// =========================
export const getBatchSummary = async () => {
    const { data } = await api.get(`${BATCH_URL}/summary`);
    return data;
};

// =========================
// GET BATCH PAGE
// =========================
export const getBatchPage = async () => {
    const { data } = await api.get(`${BATCH_URL}/batch-page`);
    return data;
};

// =========================
// GET STUDENTS OF PARTICULAR BATCH
// =========================
// =========================
// GET MY TRAINER SCHEDULE
// =========================
export const getTrainerSchedules = async () => {
    // Employee uses the shared Person primary key, so the trainer ID
    // required by the backend is the logged-in user's personId.
    const personId = Number(localStorage.getItem("personId"));

    if (!personId) {
        throw new Error("Trainer personId not found in localStorage");
    }

    const { data } = await api.get(
        `/api/batch-schedules/trainer/${personId}`
    );

    return data;
};

export const getBatchStudents = async (batchId, type) => {
    const { data } = await api.get(
        `${BATCH_URL}/batch/${batchId}/students?type=${type}`
    );
    return data;
};

// =========================
// GET MY TASKS
// =========================
export const getTrainerTasks = async () => {
    const { data } = await api.get(TASK_URL);
    return data;
};

// =========================
// CREATE TASK
// =========================
export const createTrainerTask = async (task) => {
    const { data } = await api.post(TASK_URL, task);
    return data;
};

// =========================
// UPDATE TASK STATUS
// =========================
export const updateTaskStatus = async (taskId, status) => {
    const { data } = await api.put(
        `${TASK_URL}/${taskId}/status?status=${status}`
    );
    return data;
};

// =========================================================
// DAY ZERO ASSESSMENT
// =========================================================

export const saveDayZeroAssessment = (data) => {
    return api.post(
        "/api/trainer/day-zero",
        data
    );
};

export const getDayZeroAssessment = (studentBatchId) => {
    return api.get(
        `/api/trainer/day-zero/student/${studentBatchId}`
    );
};



// =========================================================
// TRAINER CURRICULUM
// =========================================================

export const getBatchCurriculum = async (batchId) => {
    const { data } = await api.get(
        `${CURRICULUM_BATCH_URL}/${batchId}/curriculum`
    );
    return normalizeBatchCurriculum(data);
};

export const updateTopicProgress = async (batchId, topicId, completed) => {
    const { data } = await api.patch(
        `${CURRICULUM_BATCH_URL}/${batchId}/curriculum/topics/${topicId}`,
        { completed }
    );
    return data;
};

export const getAssessmentStudents = async (batchId, week) => {
    const { data } = await api.get(
        `${CURRICULUM_BATCH_URL}/${batchId}/assessment/students`,
        { params: { week } }
    );
    return data;
};

export const getOrCreateAssessment = async (
    studentPersonId,
    batchId,
    assessmentWeek,
    evaluatorType,
    evaluatorPersonId
) => {
    const { data } = await api.get(
        `/api/student-assessments/student/${studentPersonId}`,
        {
            params: {
                batchId,
                assessmentWeek,
                evaluatorType,
                evaluatorPersonId,
            },
        }
    );
    return data;
};

export const saveAssessment = async (request) => {
    const { data } = await api.post(
        "/api/student-assessments",
        request
    );
    return data;
};

export const getVisibleAssessmentResults = async (
    studentPersonId,
    batchId,
    assessmentWeek
) => {
    const { data } = await api.get(
        `/api/student-assessments/student/${studentPersonId}/results`,
        {
            params: {
                batchId,
                assessmentWeek,
            },
        }
    );
    return data;
};

export const scheduleAssessment = async (request) => {
    const { data } = await api.post(
        `${CURRICULUM_BATCH_URL}/assessment/schedule`,
        request
    );
    return data;
};


// =========================
// EXPORT DEFAULT
// =========================
const trainerService = {
    getAllTrainers,

    getTrainerDashboard,
    getTrainerStudents,
    getCurrentStudents,
    getTrainerBatches,
    getAllBatchDetails,
    getBatchSummary,
    getBatchPage,
    getBatchStudents,
    getTrainerSchedules,
    getTrainerTasks,
    createTrainerTask,
    updateTaskStatus,
    getDayZeroAssessment,
    saveDayZeroAssessment,
    getBatchCurriculum,
    updateTopicProgress,
    getAssessmentStudents,
    getOrCreateAssessment,
    saveAssessment,
    getVisibleAssessmentResults,
    scheduleAssessment
};

export default trainerService;
