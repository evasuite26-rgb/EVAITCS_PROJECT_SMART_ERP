export const TOPIC_PROGRESS_STATUS = Object.freeze({
    NOT_STARTED: "NOT_STARTED",
    COMPLETED: "COMPLETED",
});

const VALID_STATUSES = new Set(Object.values(TOPIC_PROGRESS_STATUS));

export const normalizeTopicProgress = (topic) => {
    if (!topic || typeof topic !== "object") {
        return topic;
    }

    const suppliedStatus = String(topic.status ?? "")
        .trim()
        .toUpperCase();

    const status = VALID_STATUSES.has(suppliedStatus)
        ? suppliedStatus
        : (topic.completed
            ? TOPIC_PROGRESS_STATUS.COMPLETED
            : TOPIC_PROGRESS_STATUS.NOT_STARTED);

    return {
        ...topic,
        status,
        completed: status === TOPIC_PROGRESS_STATUS.COMPLETED,
    };
};

export const normalizeBatchCurriculum = (curriculum) => {
    if (!curriculum || !Array.isArray(curriculum.weeks)) {
        return curriculum;
    }

    return {
        ...curriculum,
        weeks: curriculum.weeks.map((week) => ({
            ...week,
            topics: Array.isArray(week.topics)
                ? week.topics.map(normalizeTopicProgress)
                : [],
        })),
    };
};
