import api from "../../api/axios";

// =====================================================
// ASSESSMENT COUNSELOR REASSIGNMENT (ADMIN)
// Raised only when the First Counselor is on APPROVED
// leave during the assessment scheduling period.
// =====================================================

// Open reassignment requests (status = PENDING) with batch, week,
// original counselor and leave dates.
export const getPendingAssessmentReassignments = async () => {
    const response = await api.get(
        "/api/admin/assessment-reassignments/pending"
    );

    return Array.isArray(response.data) ? response.data : [];
};

// Active counselors who are NOT on approved leave during the
// scheduling period of this request. Computed by the backend.
export const getEligibleReassignmentCounselors = async (reassignmentId) => {
    if (!reassignmentId) {
        throw new Error("Reassignment ID is required.");
    }

    const response = await api.get(
        `/api/admin/assessment-reassignments/${reassignmentId}/eligible-counselors`
    );

    return Array.isArray(response.data) ? response.data : [];
};

// Assign the replacement counselor for THIS assessment trigger only.
export const assignAssessmentCounselor = async (
    reassignmentId,
    replacementCounselorPersonId
) => {
    if (!reassignmentId) {
        throw new Error("Reassignment ID is required.");
    }

    if (!replacementCounselorPersonId) {
        throw new Error("Counselor is required.");
    }

    const response = await api.put(
        `/api/admin/assessment-reassignments/${reassignmentId}/assign`,
        { employeePersonId: Number(replacementCounselorPersonId) }
    );

    return response.data;
};
