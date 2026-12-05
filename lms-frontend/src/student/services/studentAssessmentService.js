import api from "../../api/axios";

const studentAssessmentService = {
    startExternalTrainerAssessment: async (meetingId, evaluatorPersonId) => {
        const response = await api.post(
            `/api/student-assessments/external-trainer/start/${meetingId}`,
            null,
            {
                params: {
                    evaluatorPersonId,
                },
            }
        );

        return response.data;
    },
    getAssessment: async (
        studentPersonId,
        batchId,
        assessmentWeek,
        evaluatorType
    ) => {
        const response = await api.get(
            `/api/student-assessments/student/${studentPersonId}/saved`,
            {
                params: {
                    batchId,
                    assessmentWeek,
                    evaluatorType,
                },
            }
        );

        return response.data;
    },
    getVisibleAssessmentResults: async (studentPersonId, batchId, assessmentWeek) => {
        const response = await api.get(
            `/api/student-assessments/student/${studentPersonId}/results`,
            { params: { batchId, assessmentWeek } }
        );
        return response.data;
    },
    saveAssessment: async (request) => {
        const response = await api.post(
            "/api/student-assessments",
            request
        );

        return response.data;
    },
};

export default studentAssessmentService;
