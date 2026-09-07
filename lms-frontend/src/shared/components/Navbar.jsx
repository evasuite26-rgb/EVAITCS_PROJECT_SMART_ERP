import { useState } from "react";
import NotificationBell from "../../lead/components/NotificationBell";

function Navbar() {
  const role = localStorage.getItem("role") || "USER";

  const username =
      localStorage.getItem("fullName") ||
      localStorage.getItem("firstName") ||
      localStorage.getItem("email") ||
      "User";

  return (
      <nav className="navbar">

        {/* LEFT - Welcome Message */}
        <div className="nav-left">
          <h2>
            Welcome Back,{" "}
            <span>
            {localStorage.getItem("firstName") || username}
          </span>
          </h2>
        </div>

        {/* RIGHT - Profile Card */}
        <div className="nav-right">

          <NotificationBell />

          <div className="user-card">

            <div className="user-avatar">
              {username.charAt(0).toUpperCase()}
            </div>

            <div className="user-details">
              <h4>{username}</h4>
              <span>{role}</span>
            </div>

          </div>

        </div>

      </nav>
  );
}

export default Navbar;