import api from "../../api/axios";

export const getAssessmentStudents = async (batchId, week) => {
    const response = await api.get(
        `/api/batches/${batchId}/assessment/students`,
        { params: { week } }
    );
    return response.data;
};

export const getVisibleAssessmentResults = async (
    studentPersonId,
    batchId,
    assessmentWeek
) => {
    const response = await api.get(
        `/api/student-assessments/student/${studentPersonId}/results`,
        {
            params: {
                batchId,
                assessmentWeek,
            },
        }
    );
    return response.data;
};
