/*
|--------------------------------------------------------------------------
| Curriculum Validation
|--------------------------------------------------------------------------
| Frontend validation for:
| 1. Curriculum Version
| 2. Curriculum Week
| 3. Curriculum Topic
| 4. Curriculum Milestone
|
| These validations are for user experience only.
| Backend validation remains authoritative.
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Helper
|--------------------------------------------------------------------------
*/

const isEmpty = (value) => {
    return (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    );
};


/*
|--------------------------------------------------------------------------
| CURRICULUM VERSION
|--------------------------------------------------------------------------
*/

export const validateCurriculumVersion = (data) => {
    const errors = {};

    if (isEmpty(data.programId)) {
        errors.programId = "Program is required";
    }

    if (isEmpty(data.versionNumber)) {
        errors.versionNumber = "Version number is required";
    } else if (
        Number.isNaN(Number(data.versionNumber)) ||
        Number(data.versionNumber) <= 0 ||
        !Number.isInteger(Number(data.versionNumber))
    ) {
        errors.versionNumber =
            "Version number must be a positive integer";
    }

    if (isEmpty(data.versionName)) {
        errors.versionName = "Version name is required";
    } else if (String(data.versionName).trim().length > 100) {
        errors.versionName =
            "Version name cannot exceed 100 characters";
    }

    if (isEmpty(data.totalWeeks)) {
        errors.totalWeeks = "Total weeks is required";
    } else if (
        Number.isNaN(Number(data.totalWeeks)) ||
        Number(data.totalWeeks) <= 0 ||
        !Number.isInteger(Number(data.totalWeeks))
    ) {
        errors.totalWeeks =
            "Total weeks must be a positive integer";
    }

    if (
        data.description &&
        String(data.description).length > 5000
    ) {
        errors.description =
            "Description cannot exceed 5000 characters";
    }

    return errors;
};


/*
|--------------------------------------------------------------------------
| CURRICULUM WEEK
|--------------------------------------------------------------------------
*/

export const validateCurriculumWeek = (
    data,
    totalWeeks = null
) => {
    const errors = {};

    if (isEmpty(data.curriculumVersionId)) {
        errors.curriculumVersionId =
            "Curriculum version is required";
    }

    if (isEmpty(data.weekNumber)) {
        errors.weekNumber = "Week number is required";
    } else if (
        Number.isNaN(Number(data.weekNumber)) ||
        Number(data.weekNumber) <= 0 ||
        !Number.isInteger(Number(data.weekNumber))
    ) {
        errors.weekNumber =
            "Week number must be a positive integer";
    }

    if (
        totalWeeks !== null &&
        !isEmpty(data.weekNumber) &&
        Number(data.weekNumber) > Number(totalWeeks)
    ) {
        errors.weekNumber =
            `Week number cannot exceed ${totalWeeks}`;
    }

    if (isEmpty(data.weekTitle)) {
        errors.weekTitle = "Week title is required";
    } else if (
        String(data.weekTitle).trim().length > 255
    ) {
        errors.weekTitle =
            "Week title cannot exceed 255 characters";
    }

    if (
        data.weekFocus &&
        String(data.weekFocus).length > 5000
    ) {
        errors.weekFocus =
            "Week focus cannot exceed 5000 characters";
    }

    if (isEmpty(data.teachingDays)) {
        errors.teachingDays = "Teaching days is required";
    } else if (
        Number.isNaN(Number(data.teachingDays)) ||
        Number(data.teachingDays) <= 0 ||
        !Number.isInteger(Number(data.teachingDays))
    ) {
        errors.teachingDays =
            "Teaching days must be a positive integer";
    }

    if (isEmpty(data.displayOrder)) {
        errors.displayOrder = "Display order is required";
    } else if (
        Number.isNaN(Number(data.displayOrder)) ||
        Number(data.displayOrder) <= 0 ||
        !Number.isInteger(Number(data.displayOrder))
    ) {
        errors.displayOrder =
            "Display order must be a positive integer";
    }

    return errors;
};


/*
|--------------------------------------------------------------------------
| CURRICULUM TOPIC
|--------------------------------------------------------------------------
*/

export const validateCurriculumTopic = (data) => {
    const errors = {};

    if (isEmpty(data.curriculumWeekId)) {
        errors.curriculumWeekId =
            "Curriculum week is required";
    }

    if (isEmpty(data.topicName)) {
        errors.topicName = "Topic name is required";
    } else if (
        String(data.topicName).trim().length > 500
    ) {
        errors.topicName =
            "Topic name cannot exceed 500 characters";
    }

    if (
        data.topicDescription &&
        String(data.topicDescription).length > 5000
    ) {
        errors.topicDescription =
            "Topic description cannot exceed 5000 characters";
    }

    if (isEmpty(data.displayOrder)) {
        errors.displayOrder = "Display order is required";
    } else if (
        Number.isNaN(Number(data.displayOrder)) ||
        Number(data.displayOrder) <= 0 ||
        !Number.isInteger(Number(data.displayOrder))
    ) {
        errors.displayOrder =
            "Display order must be a positive integer";
    }

    return errors;
};


/*
|--------------------------------------------------------------------------
| CURRICULUM MILESTONE
|--------------------------------------------------------------------------
*/

export const validateCurriculumMilestone = (
    data,
    totalWeeks = null
) => {
    const errors = {};

    if (isEmpty(data.curriculumVersionId)) {
        errors.curriculumVersionId =
            "Curriculum version is required";
    }

    if (isEmpty(data.milestoneName)) {
        errors.milestoneName =
            "Milestone name is required";
    } else if (
        String(data.milestoneName).trim().length > 150
    ) {
        errors.milestoneName =
            "Milestone name cannot exceed 150 characters";
    }

    if (isEmpty(data.endWeekNumber)) {
        errors.endWeekNumber =
            "End week number is required";
    } else if (
        Number.isNaN(Number(data.endWeekNumber)) ||
        Number(data.endWeekNumber) <= 0 ||
        !Number.isInteger(Number(data.endWeekNumber))
    ) {
        errors.endWeekNumber =
            "End week number must be a positive integer";
    }

    if (
        totalWeeks !== null &&
        !isEmpty(data.endWeekNumber) &&
        Number(data.endWeekNumber) > Number(totalWeeks)
    ) {
        errors.endWeekNumber =
            `End week cannot exceed ${totalWeeks}`;
    }

    if (isEmpty(data.assessmentWindowDays)) {
        errors.assessmentWindowDays =
            "Assessment window days is required";
    } else if (
        Number.isNaN(Number(data.assessmentWindowDays)) ||
        Number(data.assessmentWindowDays) <= 0 ||
        !Number.isInteger(Number(data.assessmentWindowDays))
    ) {
        errors.assessmentWindowDays =
            "Assessment window days must be a positive integer";
    }

    if (isEmpty(data.displayOrder)) {
        errors.displayOrder =
            "Display order is required";
    } else if (
        Number.isNaN(Number(data.displayOrder)) ||
        Number(data.displayOrder) <= 0 ||
        !Number.isInteger(Number(data.displayOrder))
    ) {
        errors.displayOrder =
            "Display order must be a positive integer";
    }

    return errors;
};


/*
|--------------------------------------------------------------------------
| Generic helpers
|--------------------------------------------------------------------------
*/

export const hasValidationErrors = (errors) => {
    return Object.keys(errors).length > 0;
};


export const clearValidationError = (
    errors,
    field
) => {
    const updatedErrors = { ...errors };

    delete updatedErrors[field];

    return updatedErrors;
};