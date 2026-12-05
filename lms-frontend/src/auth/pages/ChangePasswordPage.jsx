import { useNavigate } from "react-router-dom";
import ChangePasswordCard from "../components/ChangePasswordCard";
import "../styles/Password.css";

function ChangePasswordPage() {

  const navigate = useNavigate();


  // =====================================================
  // AFTER SUCCESSFUL PASSWORD CHANGE
  // =====================================================

  const handlePasswordChanged = () => {

    // Make sure local state is updated
    localStorage.setItem(
        "mustChangePassword",
        "false"
    );

    const role =
        localStorage.getItem("role");


    // =================================================
    // ROLE BASED DASHBOARD
    // =================================================

    switch (role) {

      case "ADMIN":

        navigate(
            "/admin",
            { replace: true }
        );

        break;


        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
      case "COUNSELLOR":
      case "COUNSELLOR_TEAM_LEAD":

        navigate(
            "/COUNSELLOR",
            { replace: true }
        );

        break;


      case "EMPLOYEE":

        navigate(
            "/employee",
            { replace: true }
        );

        break;

      case "CANDIDATE_COORDINATOR":

        navigate(
            "/candidate-coordinator",
            { replace: true }
        );

        break;

        // Added by Shweta - 2026-11-18
      case "MANAGEMENT":

        navigate(
            "/management",
            { replace: true }
        );

        break;


      case "TRAINER":

        navigate(
            "/trainer",
            { replace: true }
        );

        break;


      case "EXTERNAL_TRAINER":

        navigate(
            "/external-trainer",
            { replace: true }
        );

        break;


      case "TEAMLEAD":

        navigate(
            "/sales/team-lead",
            { replace: true }
        );

        break;


      case "TEAMSALES":

        navigate(
            "/sales/employee",
            { replace: true }
        );

        break;

      case "INTERVIEW_COORDINATOR":

        navigate(
            "/interview-coordinator",
            { replace: true }
        );

        break;


      case "STUDENT":

        navigate(
            "/student/dashboard",
            { replace: true }
        );

        break;


      case "CANDIDATE":

        navigate(
            "/candidate/dashboard",
            { replace: true }
        );

        break;

        // Added by Shweta - 2026-11-28
      case "PROJECT_COORDINATOR":
        navigate(
            "/project-coordinator",
            { replace: true }
        );
        break;


      default:

        navigate(
            "/",
            { replace: true }
        );

    }

  };


  // =====================================================
  // PAGE
  // =====================================================

  return (

      <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "center",
            padding: "40px 20px"
          }}
      >

        <ChangePasswordCard
            onSuccess={handlePasswordChanged}
        />

      </div>

  );

}

export default ChangePasswordPage;