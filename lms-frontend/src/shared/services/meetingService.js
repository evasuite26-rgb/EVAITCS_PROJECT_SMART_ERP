import api from "../../api/axios";

const meetingService = {
    getMyMeetings: async (status = "") => {
        const params = {};
        if (status) params.status = status;

        return api.get("/api/meetings", { params });
    },

    getMeeting: async (meetingId) => {
        return api.get(`/api/meetings/${meetingId}`);
    },

    startMeeting: async (meetingId) => {
        return api.post(`/api/meetings/${meetingId}/start`);
    },

    updateStatus: async (meetingId, status) => {
        return api.patch(
            `/api/meetings/${meetingId}/status`,
            null,
            { params: { status } }
        );
    },

    getParticipants: async (type = "ITA") => {
        return api.get("/api/meetings/participants", {
            params: { type }
        });
    },

    scheduleAssessment: async (
        batchId,
        assessmentWeek,
        request
    ) => {
        return api.post(
            `/api/meetings/assessment/${batchId}/${assessmentWeek}`,
            request
        );
    },

    // Authorization check for one assessment trigger. Backend rule:
    // the batch's First Counselor, unless Admin reassigned this trigger
    // (leave exception) - then only the assigned replacement.
    getAssessmentAccess: async (batchId, assessmentWeek) => {
        return api.get(
            `/api/meetings/assessment/${batchId}/${assessmentWeek}/access`
        );
    },

    getAssessmentStudents: async (
        batchId,
        assessmentWeek
    ) => {
        return api.get(
            "/api/meetings/assessment-students",
            {
                params: {
                    batchId,
                    assessmentWeek
                }
            }
        );
    }
,

    // =========================================================
    // NEW ADDED BY SRISHTI
    // Fetch assessment requests assigned to the logged-in External Trainer
    // =========================================================
    getAssignedAssessmentRequests: async () => {
        return api.get(
            "/api/meetings/assessment/assigned"
        );
    },

    // =========================================================
    // NEW ADDED BY SRISHTI
    // External Trainer accepts or rejects an assessment request
    // =========================================================
    respondToAssessment: async (meetingId, status) => {
        return api.patch(
            `/api/meetings/${meetingId}/assessment-response`,
            null,
            {
                params: { status }
            }
        );
    },

    // Added by Shweta - 2026-11-30
cancelMeeting: async (meetingId, reason) => {
    return api.post(
        `/api/meetings/${meetingId}/cancel`,
        { reason }
    );
},

    // =========================================================
    // Convert to Employee
    // Counsellor sends the request + meeting details to the Admin
    // =========================================================
    scheduleEmployeeConversion: async (request) => {
        return api.post(
            "/api/meetings/employee-conversion",
            request
        );
    }
};

export default meetingService;