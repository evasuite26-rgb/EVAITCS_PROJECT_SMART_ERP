import api from "../../api/axios";
export const getNotificationPage = async (page = 0, size = 20) => {
    const response = await api.get(
        "/api/notifications/page",
        {
            params: {
                page,
                size
            }
        }
    );

    return response.data;
};

// =====================================
// GET MY NOTIFICATIONS
// =====================================

export const getMyNotifications = async () => {
    const response = await api.get(
        "/api/notifications/my"
    );

    return response.data;
};

// =====================================
// GET UNREAD NOTIFICATIONS
// =====================================

export const getUnreadNotifications = async () => {
    const response = await api.get(
        "/api/notifications/unread"
    );

    return response.data;
};

// =====================================
// GET UNREAD COUNT
// =====================================

export const getUnreadNotificationCount = async () => {
    const response = await api.get(
        "/api/notifications/unread-count"
    );

    return response.data;
};

// =====================================
// MARK NOTIFICATION AS READ
// =====================================

export const markNotificationAsRead = async (notificationId) => {
    const response = await api.put(
        `/api/notifications/${notificationId}/read`
    );

    return response.data;
};
// =====================================
// STUDENT ABSENCE FOLLOW-UP (COUNSELLOR)
// =====================================

export const getAbsenceIncident = async (incidentId) => {
    const response = await api.get(
        `/api/absence-follow-ups/${incidentId}`
    );

    return response.data;
};

export const submitAbsenceFollowUp = async (incidentId, payload) => {
    const response = await api.post(
        `/api/absence-follow-ups/${incidentId}`,
        payload
    );

    return response.data;
};
