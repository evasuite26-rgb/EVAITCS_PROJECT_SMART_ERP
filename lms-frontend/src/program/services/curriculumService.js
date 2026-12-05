import api from "../../api/axios";

const curriculumService = {
    // =========================================================
    // CURRICULUM VERSIONS
    // Backend:
    // GET /api/programs/{programId}/curriculum-versions
    // =========================================================
    getCurriculumVersions: async (programId) => {
        const response = await api.get(
            `/api/programs/${programId}/curriculum-versions`
        );
        return response.data;
    },

    // GET /api/programs/{programId}/curriculum-versions/{versionNumber}
    getCurriculumVersion: async (programId, versionNumber) => {
        const response = await api.get(
            `/api/programs/${programId}/curriculum-versions/${versionNumber}`
        );
        return response.data;
    },

    // GET /api/programs/curriculum-versions/{curriculumVersionId}
    getCurriculumVersionById: async (curriculumVersionId) => {
        const response = await api.get(
            `/api/programs/curriculum-versions/${curriculumVersionId}`
        );
        return response.data;
    },

    // GET /api/programs/curriculum-versions/{curriculumVersionId}
    getCompleteCurriculum: async (curriculumVersionId) => {
        const response = await api.get(
            `/api/programs/curriculum-versions/${curriculumVersionId}`
        );
        return response.data;
    },

    // POST /api/programs/curriculum-versions
    createCurriculumVersion: async (data) => {
        const response = await api.post(
            `/api/programs/curriculum-versions`,
            data
        );
        return response.data;
    },

    // POST /api/programs/curriculum-versions/{id}/copy-from-previous
    copyFromPreviousPublishedVersion: async (curriculumVersionId) => {
        const response = await api.post(
            `/api/programs/curriculum-versions/${curriculumVersionId}/copy-from-previous`
        );
        return response.data;
    },

    // PUT /api/programs/curriculum-versions/{id}
    updateCurriculumVersion: async (curriculumVersionId, data) => {
        const response = await api.put(
            `/api/programs/curriculum-versions/${curriculumVersionId}`,
            data
        );
        return response.data;
    },

    // PATCH /api/programs/curriculum-versions/{id}/publish
    publishCurriculumVersion: async (curriculumVersionId) => {
        const response = await api.patch(
            `/api/programs/curriculum-versions/${curriculumVersionId}/publish`
        );
        return response.data;
    },

    // PATCH /api/programs/curriculum-versions/{id}/archive
    archiveCurriculumVersion: async (curriculumVersionId) => {
        const response = await api.patch(
            `/api/programs/curriculum-versions/${curriculumVersionId}/archive`
        );
        return response.data;
    },

    // =========================================================
    // WEEKS
    // Backend routes are rooted at /api/curriculum
    // =========================================================
    addWeek: async (curriculumVersionId, data) => {
        const response = await api.post(
            `/api/curriculum/versions/${curriculumVersionId}/weeks`,
            data
        );
        return response.data;
    },

    updateWeek: async (curriculumWeekId, data) => {
        const response = await api.put(
            `/api/curriculum/weeks/${curriculumWeekId}`,
            data
        );
        return response.data;
    },

    deleteWeek: async (curriculumWeekId) => {
        const response = await api.delete(
            `/api/curriculum/weeks/${curriculumWeekId}`
        );
        return response.data;
    },

    // =========================================================
    // TOPICS
    // Backend routes are rooted at /api/curriculum
    // =========================================================
    addTopic: async (curriculumWeekId, data) => {
        const response = await api.post(
            `/api/curriculum/weeks/${curriculumWeekId}/topics`,
            data
        );
        return response.data;
    },

    updateTopic: async (curriculumTopicId, data) => {
        const response = await api.put(
            `/api/curriculum/topics/${curriculumTopicId}`,
            data
        );
        return response.data;
    },

    deleteTopic: async (curriculumTopicId) => {
        const response = await api.delete(
            `/api/curriculum/topics/${curriculumTopicId}`
        );
        return response.data;
    },

    // =========================================================
    // MILESTONES
    // Backend routes are rooted at /api/curriculum
    // =========================================================
    addMilestone: async (curriculumVersionId, data) => {
        const response = await api.post(
            `/api/curriculum/versions/${curriculumVersionId}/milestones`,
            data
        );
        return response.data;
    },

    updateMilestone: async (milestoneId, data) => {
        const response = await api.put(
            `/api/curriculum/milestones/${milestoneId}`,
            data
        );
        return response.data;
    },

    deleteMilestone: async (milestoneId) => {
        const response = await api.delete(
            `/api/curriculum/milestones/${milestoneId}`
        );
        return response.data;
    }
};

export default curriculumService;
