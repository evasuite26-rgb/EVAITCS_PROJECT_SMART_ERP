import axios from "axios";
import { BACKEND_API_URL } from "../shared/constants/env";

const api = axios.create({
    baseURL: BACKEND_API_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // Added by Srishti Nigam | 04-Dec-2026 - always fetch fresh data: a change made by another user must be visible
        // to everyone who is logged in, without waiting for logout / login (browser or proxy must not reuse old GET responses).
        if (!config.method || config.method.toLowerCase() === "get") {
            config.headers["Cache-Control"] = "no-cache";
            config.headers["Pragma"] = "no-cache";
        }

        if (config.data instanceof FormData) {
            delete config.headers["Content-Type"];
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Added by Shweta - 2026-11-12
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const code = error.response?.data?.code;

        if (
            status === 401
            && code === "SESSION_EXPIRED"
            && localStorage.getItem("token")
        ) {
            [
                "token",
                "role",
                "activeRole",
                "availableRoles",
                "userId",
                "personId",
                "fullName",
                "firstName",
                "designation",
                "mustChangePassword",
                "erp_last_user_activity",
            ].forEach((key) => localStorage.removeItem(key));

            window.location.replace("/");
        }

        return Promise.reject(error);
    }
);

export default api;