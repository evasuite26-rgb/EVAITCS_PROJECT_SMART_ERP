import api from "../../api/axios";

// Added by Shweta - 2026-11-13
const BASE_URL = "/api/employee-attendance";

const employeeAttendanceService = {
    getMyAttendance: () => api.get(`${BASE_URL}/me`),

    markPresent: () =>
        api.post(`${BASE_URL}/mark`, {
            attendanceStatus: "PRESENT"
        })
};

export default employeeAttendanceService;