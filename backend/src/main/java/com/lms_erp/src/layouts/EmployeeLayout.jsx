import { Outlet } from "react-router-dom";

import Sidebar from "../shared/components/Sidebar";
import Navbar from "../shared/components/Navbar";

function EmployeeLayout() {

    const role =
        localStorage.getItem("role") || "EMPLOYEE";


    return (

        <div className="layout">

            {/* Added by Shweta - Reuse employee layout for Sales roles */}
            <Sidebar role={role} />

            <div className="main-content">

                <Navbar />

                <div className="page-content">

                    <Outlet />

                </div>

            </div>

        </div>
    );
}

export default EmployeeLayout;