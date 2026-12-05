export const CURRICULUM_VERSION_STATUS = Object.freeze({
    DRAFT: "DRAFT",
    PUBLISHED: "PUBLISHED",
    ARCHIVED: "ARCHIVED",
});

const VALID_STATUSES = new Set(Object.values(CURRICULUM_VERSION_STATUS));

export const normalizeCurriculumVersionStatus = (value) => {
    const normalized = String(value ?? "").trim().toUpperCase();
    return VALID_STATUSES.has(normalized) ? normalized : "UNKNOWN";
};
