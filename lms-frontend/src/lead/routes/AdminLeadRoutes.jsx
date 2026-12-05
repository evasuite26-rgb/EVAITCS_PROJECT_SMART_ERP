import { Route } from "react-router-dom";
import RejectedLeadsReportPage
    from "../pages/RejectedLeadsReportPage";
import BatchToSalesAssignmentPage
    from "../../sales/pages/BatchToSalesAssignmentPage";
import SalesInterviewHistory
    from "../../sales/components/SalesInterviewHistory";
import LeadsPage from "../pages/LeadsPage";
import AddLeadPage from "../pages/AddLeadPage";
import InterestedLeadsPage from "../pages/InterestedLeadsPage";
import ReEngagementPage from "../pages/ReEngagementPage";
import ConvertedLeadsPage from "../pages/ConvertedLeadsPage";
import AdminContractPage from "../../student/pages/AdminContractPage";
import LeadImportPage from "../pages/LeadImportPage";
import LeadDetailPage from "../pages/LeadDetailsPage";
import LeadAnalyticsPage from "../pages/LeadAnalyticsPage";
import AdminDropRequestsPage from "../../trainer/pages/AdminDropRequestsPage";
import StudentSupportPage from "../pages/StudentSupportPage";
import AdminCounsellorReviewedRequestsPage
    from "../../trainer/pages/AdminCounsellorReviewedRequestsPage";
import ProgramRoutes from "../../program/routes/ProgramRoutes";
import BatchRoutes from "../../batch/routes/BatchRoutes";

import AdminApplicationList from "../pages/AdminApplicationList";
import AdminApplicationDetails from "../pages/AdminApplicationDetails";
import AdminStudentList from "../pages/AdminStudentList";
import ProfileChangeRequestsPage from "../../student/pages/ProfileChangeRequestsPage";

import CounselorStudentApplicationForm from "../pages/CounselorStudentApplicationForm";
import StudentCredentials from "../pages/StudentCredentials";
import MyStudents from "../pages/MyStudents";
import CounselorApplicationDetails from "../pages/CounselorApplicationDetails";

import ChangePasswordPage from "../../auth/pages/ChangePasswordPage";
import LockedUsersPage from "../../security/pages/LockedUsersPage";
import NotificationsPage from "../pages/NotificationsPage";
import MyMeetingsPage from "../../shared/pages/MyMeetingsPage";
import TechnicalAssessmentPage
    from "../../student/pages/TechnicalAssessmentPage";
import AssessmentResultsPage from "../pages/AssessmentResultsPage";
const AdminLeadRoutes = (
    <>



        {/* Leads */}
        <Route
            path="all-leads"
            element={<LeadsPage />}
        />

        <Route
            path="add-lead"
            element={<AddLeadPage />}
        />

        <Route
            path="interested"
            element={<InterestedLeadsPage />}
        />

        <Route
            path="re-engagement"
            element={<ReEngagementPage />}
        />
        <Route
            path="batch-sales-assignment"
            element={<BatchToSalesAssignmentPage />}
        />
        <Route
            path="counsellor-reviewed-drop-requests"
            element={<AdminCounsellorReviewedRequestsPage />}
        />
        <Route
            path="converted"
            element={<ConvertedLeadsPage />}
        />

        <Route
            path="lead/:id"
            element={<LeadDetailPage />}
        />



        {/* Applications */}
        <Route
            path="applications"
            element={<AdminApplicationList />}
        />
        <Route
            path="notifications"
            element={<NotificationsPage />}
        />
        <Route
            path="applications/:id"
            element={<AdminApplicationDetails />}
        />
        <Route
            path="drop-requests"
            element={<AdminDropRequestsPage />}
        />
        {/* Programs */}
        <Route
            path="programs/*"
            element={<ProgramRoutes />}
        />

        {/* Batches */}
        <Route
            path="batches/*"
            element={<BatchRoutes />}
        />

        {/* Analytics */}
        <Route
            path="lead-analytics"
            element={<LeadAnalyticsPage />}
        />

        {/* Lead Import */}
        <Route
            path="lead-import"
            element={<LeadImportPage />}
        />

        <Route
            path="lead-import/report/:importJobId"
            element={<RejectedLeadsReportPage />}
        />

        <Route

            path="students"
            element={<AdminStudentList />}
        />

        <Route
            path="profile-change-requests"
            element={<ProfileChangeRequestsPage />}
        />

        <Route
            path="change-password"
            element={<ChangePasswordPage />}
        />

        <Route path="student-application/:candidateId" element={<CounselorStudentApplicationForm />} />
        <Route path="student-support" element={<StudentSupportPage />} />

        <Route path="student-credentials" element={<StudentCredentials />} />

        <Route path="my-students" element={<MyStudents />} />
        <Route
            path="contracts"
            element={<AdminContractPage />}
        />
        <Route path="application/:id" element={<CounselorApplicationDetails />}  />

        <Route
            path="locked-users"
            element={<LockedUsersPage />}
        />

        <Route
            path="assessment-results"
            element={<AssessmentResultsPage />}
        />
        <Route
            path="my-meetings"
            element={<MyMeetingsPage />}
        />
        {/* Added by Shweta - Admin Sales candidate interview history */}
        <Route
            path="sales-candidate-history"
            element={<SalesInterviewHistory adminMode />}
        />
        <Route
            path="meetings/:meetingId/technical-assessment"
            element={<TechnicalAssessmentPage />}
        />
    </>


);

export default AdminLeadRoutes;