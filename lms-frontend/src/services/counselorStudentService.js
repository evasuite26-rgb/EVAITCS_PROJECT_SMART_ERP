import api from "../api/axios";

const counselorStudentService = {

    getMyStudents: (params = {}) =>
        api.get("/api/counselor/my-students", { params }),

    getAvailableBatches: (personId) =>
        api.get(
            `/api/counselor/my-students/${personId}/available-batches`
        ),

    changeBatch: (personId, batchId) =>
        api.put(
            `/api/counselor/my-students/${personId}/batch/${batchId}`
        ),

    dropCandidate: (personId, dropReason) =>
        api.put(
            `/api/counselor/my-students/${personId}/drop`,
            { dropReason }
        )
};

export default counselorStudentService;