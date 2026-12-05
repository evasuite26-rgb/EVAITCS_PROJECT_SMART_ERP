import { Outlet } from "react-router-dom";

import Sidebar from "../shared/components/Sidebar";
import Navbar from "../shared/components/Navbar";

import "../lead/styles/lead.css";
import "../employee/styles/employee.css";

// Added by Shweta - 2026-11-24
// Shared shell for Admin and Management workspaces.
function AdminLayout({ role = "ADMIN" }) {
    return (
        <div className="layout">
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

export default AdminLayout;