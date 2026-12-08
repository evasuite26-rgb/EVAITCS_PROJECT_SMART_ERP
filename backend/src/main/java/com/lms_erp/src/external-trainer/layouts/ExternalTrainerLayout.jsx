import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../../shared/components/Sidebar";
import Navbar from "../../shared/components/Navbar";

const ExternalTrainerLayout = () => {
    return (
        <div className="trainer-layout">
            <Sidebar role="EXTERNAL_TRAINER" />

            <div className="trainer-main">
                <Navbar />

                <div className="trainer-content">
                    <Outlet />
                </div>
            </div>
        </div>
    );
};

export default ExternalTrainerLayout;
