import api from "../../api/axios";

// Sales Team Lead dashboard API service
export const getSalesDashboard = () => {
    return api.get("/api/sales/team-lead/dashboard");
};

// - Sales Employee dashboard API service
export const getSalesEmployeeDashboard = () => {
    return api.get("/api/sales/employee/dashboard");
};

// Sales eligible students API service
export const getSalesStudents = (
    page = 0,
    size = 20,
    search = ""
) => {
    return api.get(
        "/api/sales/team-lead/students",
        {
            params: {
                page,
                size,
                search: search || undefined
            }
        }
    );
};

//Sales team capacity API service
export const getSalesTeam = () => {
    return api.get("/api/sales/team-lead/team");
};

export const assignSalesStudents = (payload) => {
    return api.post(
        "/api/sales/team-lead/assignments",
        payload
    );

};

export const getSalesStudentProfile = (
    studentPersonId
) => {
    return api.get(
        `/api/sales/employee/students/${studentPersonId}/profile`
    );
};


export const createSalesStudentProfile = (
    studentPersonId,
    profile,
    resume
) => {

    const formData =
        new FormData();

    formData.append(
        "profile",
        new Blob(
            [
                JSON.stringify(profile)
            ],
            {
                type: "application/json"
            }
        )
    );

    // formData.append(
    //     "resume",
    //     resume
    // );

    if (resume) {
        formData.append(
            "resume",
            resume
        );
    }

    return api.post(
        `/api/sales/employee/students/${studentPersonId}/profile`,
        formData
    );
};


// Added by Shweta - 02 Oct 2026
export const updateSalesStudentProfile = (
    studentPersonId,
    profile,
    resume
) => {

    const formData =
        new FormData();

    formData.append(
        "profile",
        new Blob(
            [
                JSON.stringify(profile)
            ],
            {
                type: "application/json"
            }
        )
    );

    if (resume) {
        formData.append(
            "resume",
            resume
        );
    }

    return api.put(
        `/api/sales/employee/students/${studentPersonId}/profile`,
        formData
    );
};

// ineterview scheduler code
// Added by Shweta - 03 Oct 2026
export const getSalesInterviewAvailability = (date) => {
    return api.get(
        "/api/sales/employee/interviews/availability",
        {
            params: {
                date
            }
        }
    );
};

// Added by Shweta - 03 Oct 2026
export const scheduleSalesInterview = (payload) => {
    return api.post(
        "/api/sales/employee/interviews",
        payload
    );
};

export const getStudentInterviewHistory = (
    studentPersonId
) => {
    return api.get(
        `/api/sales/employee/students/${studentPersonId}/interviews`
    );
};


export const completeSalesInterview = (
    interviewId,
    result
) => {
    return api.put(
        `/api/sales/employee/interviews/${interviewId}/complete`,
        null,
        {
            params: {
                result
            }
        }
    );
};


export const cancelSalesInterview = (
    interviewId
) => {
    return api.put(
        `/api/sales/employee/interviews/${interviewId}/cancel`
    );
};

// Upload Sales Student ID Proof
// Added by Shweta - Sales ID proof upload
export const uploadSalesStudentIdProof = async (
    studentPersonId,
    file
) => {
    const formData = new FormData();

    formData.append("file", file);

    return await api.post(
        `/api/sales/employee/students/${studentPersonId}/id-proof`,
        formData
    );
};

export const viewSalesStudentIdProof = (studentPersonId) =>
    api.get(
        `/api/sales/employee/students/${studentPersonId}/id-proof`,
        { responseType: "blob" }
    );

// Added by Shweta - Sales candidate contact-only update
export const updateSalesStudentContact = (
    studentPersonId,
    contactData
) => {
    return api.patch(
        `/api/sales/employee/students/${studentPersonId}/contact`,
        contactData
    );
};

export const getSchedulerClients = () =>
    api.get("/api/sales/employee/scheduler/clients");

export const createSchedulerClient = (payload) =>
    api.post("/api/sales/employee/scheduler/clients", payload);

export const getSchedulerContacts = (clientId) =>
    api.get(`/api/sales/employee/scheduler/clients/${clientId}/contacts`);

export const createSchedulerContact = (payload) =>
    api.post("/api/sales/employee/scheduler/contacts", payload);

export const getSchedulerJobs = (clientId) =>
    api.get(`/api/sales/employee/scheduler/clients/${clientId}/jobs`);

export const createSchedulerJob = (payload) =>
    api.post("/api/sales/employee/scheduler/jobs", payload);

export const createSchedulerInterview = (payload) =>
    api.post("/api/sales/employee/scheduler/interviews", payload);

export const getSchedulerCalendar = (from, to, timeZone) =>
    api.get("/api/sales/employee/scheduler/calendar", { params: { from, to, timeZone } });

export const createSchedulerSlotHold = (payload) =>
    api.post("/api/sales/employee/scheduler/holds", payload);

// One request that holds up to 3 alternate slots (max 2 same day + 1 next day)
export const createSchedulerSlotHoldBatch = (payload) =>
    api.post("/api/sales/employee/scheduler/holds/batch", payload);

export const getActiveSchedulerHolds = () =>
    api.get("/api/sales/employee/scheduler/holds/active");

export const requestSchedulerHoldRelease = (holdId, reason) =>
    api.post(`/api/sales/employee/scheduler/holds/${holdId}/request-release`, { reason });

export const releaseSchedulerHold = (holdId, reason) =>
    api.put(`/api/sales/team-lead/scheduler/holds/${holdId}/release`, { reason });

export const getTeamLeadActiveSchedulerHolds = () =>
    api.get("/api/sales/team-lead/scheduler/holds/active");

export const confirmSchedulerHold = (
    holdId,
    coordinatorPersonId
) =>
    api.post(
        `/api/sales/employee/scheduler/holds/${holdId}/confirm`,
        { coordinatorPersonId }
    );

export const getSchedulerStudentInterviewHistory = (studentPersonId) =>
    api.get(
        `/api/sales/employee/scheduler/students/${studentPersonId}/interviews`
    );


/* Added by Shweta - View Sales student resume */
export const viewSalesStudentResume = (studentPersonId) => {
    return api.get(
        `/api/sales/employee/students/${studentPersonId}/resume`,
        {
            responseType: "blob"
        }
    );
};
// Added by Shweta - Save interview feedback from Sales dashboard
export const updateSchedulerInterviewFeedback = (
    interviewId,
    payload
) => {
    return api.put(
        `/api/sales/employee/interviews/${interviewId}/feedback`,
        payload
    );
};



/* Added by Shweta - Team Lead assigned candidate monitoring */
export const getTeamLeadAssignedCandidates = () =>
    api.get("/api/sales/team-lead/assigned-candidates");

// Added by Shweta - Release only the logged-in Sales employee's own slot
export const releaseOwnSchedulerHold = (holdId, reason) =>
    api.put(
        `/api/sales/employee/scheduler/holds/${holdId}/release`,
        { reason }
    );

// Added by Shweta - 22 Oct 2026
export const getSchedulerCoordinators = () =>
    api.get("/api/sales/employee/scheduler/coordinators");




// Added by Shweta - Admin read-only Sales candidate interview history
export const getAdminSalesEmployees = () =>
    api.get("/api/sales/admin/employees");

export const getAdminAssignedCandidates = (salesPersonId) =>
    api.get(`/api/sales/admin/employees/${salesPersonId}/candidates`);

export const getAdminStudentInterviewHistory = (
    salesPersonId,
    studentPersonId
) =>
    api.get(
        `/api/sales/admin/employees/${salesPersonId}/students/${studentPersonId}/interviews`
    );

export const getAdminSchedulerStudentInterviewHistory = (
    salesPersonId,
    studentPersonId
) =>
    api.get(
        `/api/sales/admin/employees/${salesPersonId}/students/${studentPersonId}/scheduler-interviews`
    );

// Confirm a SELECTED interview offer.
export const confirmSalesInterviewOffer = (
    interviewId,
    offerReceivedDate
) => {
    return api.post(
        `/api/sales/employee/interviews/${interviewId}/confirm-offer`,
        null,
        {
            params: {
                offerReceivedDate
            }
        }
    );
};
// Fetch SELECTED interviews that are awaiting offer confirmation.
export const getPendingSalesOfferConfirmations = () => {
    return api.get(
        "/api/sales/employee/interviews/pending-offers"
    );
};
// Confirmed offers for logged-in Sales employee.
export const getSalesConfirmedOffers = () =>
    api.get("/api/sales/employee/interviews/confirmed-offers");


// Confirmed offers for selected Sales employee in Admin view.
export const getAdminSalesConfirmedOffers = (salesPersonId) =>
    api.get(
        `/api/sales/admin/employees/${salesPersonId}/confirmed-offers`
    );

// Sales assignment lifecycle APIs.

export const getSalesLifecycleReviews = () =>
    api.get("/api/sales/lifecycle/reviews");

export const getSalesLifecycleHistory = (studentPersonId) =>
    api.get(
        `/api/sales/lifecycle/candidates/${studentPersonId}/history`
    );

export const reassignExpiredSalesCandidate = (
    assignmentId,
    salesEmployeePersonId
) =>
    api.post(
        `/api/sales/lifecycle/${assignmentId}/reassign`,
        null,
        { params: { salesEmployeePersonId } }
    );

export const markSalesCandidateInactive = (assignmentId) =>
    api.post(
        `/api/sales/lifecycle/${assignmentId}/inactive`
    );

export const restartSalesCandidateCycle = (
    assignmentId,
    salesEmployeePersonId
) =>
    api.post(
        `/api/sales/lifecycle/${assignmentId}/restart`,
        null,
        { params: { salesEmployeePersonId } }
    );

export const getAdminInactiveCandidates = (salesPersonId) =>
    api.get(
        `/api/sales/admin/employees/${salesPersonId}/inactive-candidates`
    );

export const getAdminAssignmentInterviewHistory = (
    salesPersonId,
    assignmentId
) =>
    api.get(
        `/api/sales/admin/employees/${salesPersonId}/assignments/${assignmentId}/interviews`
    );

export const getPendingUnscheduledCompletions = () =>
    api.get(
        "/api/sales/employee/interviews/pending-completion"
    );

export const completeUnscheduledInterview = (
    interviewId,
    completedAt,
    feedbackRequest
) =>
    api.put(
        `/api/sales/employee/interviews/${interviewId}/complete-unscheduled`,
        feedbackRequest,
        {
            params: { completedAt }
        }
    );

/*
 * Added by Shweta - 2026-11-17
 * Interview Coordinator APIs
 */

// Fetch pending feedback assigned to logged-in Interview Coordinator.
export const getCoordinatorPendingFeedback = () =>
    api.get(
        "/api/sales/interview-coordinator/interviews/pending-feedback"
    );

// Submit mandatory feedback for an assigned interview.
export const updateCoordinatorInterviewFeedback = (
    interviewId,
    payload
) =>
    api.put(
        `/api/sales/interview-coordinator/interviews/${interviewId}/feedback`,
        payload
    );

// Team Lead: interviews awaiting coordinator assignment.
export const getPendingCoordinatorAssignments = () =>
    api.get(
        "/api/sales/team-lead/interviews/pending-coordinator-assignment"
    );

// Team Lead: assign selected Interview Coordinator.
export const assignInterviewCoordinator = (
    interviewId,
    coordinatorPersonId
) =>
    api.put(
        `/api/sales/team-lead/interviews/${interviewId}/coordinator`,
        null,
        {
            params: {
                coordinatorPersonId: Number(coordinatorPersonId)
            }
        }
    );

// Team Lead: only active Interview Coordinator options.
export const getTeamLeadInterviewCoordinators = () =>
    api.get(
        "/api/sales/team-lead/scheduler/coordinators"
    );
// Added by Shweta - 2026-11-17
// Fetch upcoming interviews assigned to the logged-in coordinator.
export const getCoordinatorUpcomingInterviews = () =>
    api.get(
        "/api/sales/interview-coordinator/interviews/upcoming"
    );