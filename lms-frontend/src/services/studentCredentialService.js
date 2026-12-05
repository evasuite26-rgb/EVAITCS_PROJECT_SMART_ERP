import api from "../api/axios";

const studentCredentialService = {

    getAll: () =>
        api.get("/api/counselor/student-credentials"),

    // Added by Shweta - 29 September 2026
    reactivateInvitation: (personId) =>
        api.post(
            `/api/counselor/student-credentials/${personId}/reactivate`
        )

};

export default studentCredentialService;