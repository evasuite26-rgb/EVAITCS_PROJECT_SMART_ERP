import api from "../../api/axios";

const screeningService = {

     getMeeting: async (meetingId) => {
        const response = await api.get(
            `/api/meetings/${meetingId}`
        );

        return response.data;
    },

    startTechnicalScreening: async (meetingId) => {
        const response = await api.post(
            `/api/screening/technical/start/${meetingId}`
        );
        return response.data;
    },

    getCurrentQuestion: async (meetingId) => {
        const response = await api.get(
            `/api/screening/technical/current/${meetingId}`
        );
        return response.data;
    },

    saveTechnicalRating: async (
        meetingId,
        questionOrder,
        rating
    ) => {
        const response = await api.post(
            `/api/screening/technical/rating/${meetingId}`,
            {
                questionOrder,
                rating
            }
        );
        return response.data;
    },

    submitTechnicalScreening: async (meetingId) => {
        const response = await api.post(
            `/api/screening/technical/submit/${meetingId}`
        );
        return response.data;
    },
    getCommunicationAssessment: async (meetingId) => {
    const response = await api.get(
        `/api/screening/communication/${meetingId}`
    );

    return response.data;
},

submitCommunicationAssessment: async (
    meetingId,
    payload
) => {
    const response = await api.post(
        `/api/screening/communication/${meetingId}`,
        payload
    );

    return response.data;
},

    getTechnicalAssessment: async (meetingId) => {
        const response = await api.get(
            `/api/screening/technical/result/${meetingId}`
        );
        return response.data;
    },
    getCounsellorCommunicationAssessment: async (
    studentPersonId
) => {
    const response = await api.get(
        `/api/screening/communication/student/${studentPersonId}`
    );

    return response.data;
},

submitCounsellorCommunicationAssessment: async (
    studentPersonId,
    payload
) => {
    const response = await api.post(
        `/api/screening/communication/student/${studentPersonId}`,
        payload
    );

    return response.data;
},

    // Added by Srishti Nigam | 03-Dec-2026 - Counsellor / Team Lead remark after the Project Coordinator assessment.
    getTechnicalRemark: async (meetingId) => {
        const response = await api.get(
            `/api/screening/technical/remark/${meetingId}`
        );
        return response.data;
    },

    submitTechnicalRemark: async (meetingId, remark) => {
        const response = await api.post(`/api/screening/technical/remark/${meetingId}`, { remark });
        return response.data;
    },

    // Added by Srishti Nigam | 03-Dec-2026 - Admin / Team Lead approval action.
    reviewTechnicalRemark: async (meetingId, decision, reviewNote = "") => {
        const response = await api.post(`/api/screening/technical/remark/${meetingId}/review`, { decision, reviewNote });
        return response.data;
    },
};

export default screeningService;