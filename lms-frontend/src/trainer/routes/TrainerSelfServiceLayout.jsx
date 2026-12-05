import { Outlet } from "react-router-dom";

import Sidebar from "../../shared/components/Sidebar";
import Navbar from "../../shared/components/Navbar";

import "../../shared/styles/sidebar.css";
import "../styles/TrainerSelfServiceLayout.css";

export default function TrainerSelfServiceLayout() {
    return (
        <div className="trainer-self-service-layout">

            <Sidebar role="TRAINER" />

            <div className="trainer-self-service-main">

                <Navbar />

                <main className="trainer-self-service-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
}