import { Outlet } from "react-router-dom";

import Sidebar from "../shared/components/Sidebar";
import Navbar from "../shared/components/Navbar";

function COUNSELLORLayout() {
  return (
    <div className="layout">
      {/* Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR */}
      <Sidebar role={localStorage.getItem("role") || "COUNSELLOR"} />

      <div className="main-content">
        <Navbar />

        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default COUNSELLORLayout;
