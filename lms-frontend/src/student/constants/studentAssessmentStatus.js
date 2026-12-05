export const STUDENT_ASSESSMENT_STATUS = Object.freeze({
    IN_PROGRESS: "IN_PROGRESS",
    COMPLETED: "COMPLETED",
});

export const normalizeStudentAssessmentStatus = (status) => {
    const normalized = String(status ?? "").trim().toUpperCase();
    return Object.values(STUDENT_ASSESSMENT_STATUS).includes(normalized)
        ? normalized
        : "UNKNOWN";
};
