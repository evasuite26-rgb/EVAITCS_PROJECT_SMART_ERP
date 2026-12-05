
import api from "../../api/axios";

const studentPolicyService = {

    getActivePolicies: async () => {
        return api.get("/student/policies/active");
    },
    // Added by Shweta - 2026-12-04
recordReview: async (policyVersionId, contentSha256) => {
    return api.post("/student/policies/review", {
        policyVersionId,
        contentSha256
    });
},

    submitWithConsent: async (policyAcceptances) => {
        return api.put("/student/final-submit", {
            policyAcceptances
        });
    }
};

export default studentPolicyService;
