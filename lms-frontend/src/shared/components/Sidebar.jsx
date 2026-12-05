// export default Sidebar;
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import api from "../../api/axios";
// Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../utils/constants";
import "../styles/sidebar.css";

function Sidebar({ role }) {
  const navigate = useNavigate();
  // Added by Srishti Nigam - 27 Nov 2026 - on phones (<= 768px) the sidebar starts closed
  // so it does not cover the page; on bigger screens it starts open as before.
  const [sidebarOpen, setSidebarOpen] = useState(
      () => typeof window === "undefined" || window.innerWidth > 768
  );

  // Added by Srishti Nigam - 27 Nov 2026 - close on phone width / reopen on desktop width
  // only when the screen size crosses the 768px breakpoint (rotation / resize).
  useEffect(() => {
    let wasMobile = window.innerWidth <= 768;

    const handleResize = () => {
      const isMobile = window.innerWidth <= 768;

      if (isMobile !== wasMobile) {
        setSidebarOpen(!isMobile);
        wasMobile = isMobile;
      }
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);
  const [openMenu, setOpenMenu] = useState(null);
  const location = useLocation();
  const isManagementWorkspace =
      role === "MANAGEMENT" &&
      location.pathname.startsWith("/management/workspace");

  const isSidebarPathActive = (path) => {
    if (!path) return false;

    return location.pathname === path ||
        (
            ![
              "/admin",
              "/management",
              "/management/workspace"
            ].includes(path) &&
            location.pathname.startsWith(`${path}/`)
        );
  };

// Added by Shweta - 2026-11-24
// Nested menu links: keep parent item active on detail pages.
  const isMenuPathActive = (path) => {
    if (!path) return false;

    return (
        location.pathname === path ||
        location.pathname.startsWith(`${path}/`)
    );
  };
  const [openSubMenu, setOpenSubMenu] = useState(null);
  const username = localStorage.getItem("username") || "User";



  // Added by Shweta - 2026-11-23
  // Reusable self-service navigation for all employee-based roles.
  const getMyAccountMenu = (basePath) => ({
    title: "My Account",
    subMenus: [
      {
        title: "Profile Settings",
        links: [
          {
            name: "My Profile",
            path: `${basePath}/profile`
          },
          {
            name: "Change Password",
            path: `${basePath}/change-password`
          }
        ]
      },
      {
        title: "Employee Leave Management",
        links: [
          {
            name: "My Leaves",
            path: `${basePath}/leaves`
          },
          {
            name: "Apply Leave",
            path: `${basePath}/apply-leave`
          }
        ]
      },
      {
        title: "Holiday Calendar",
        links: [
          {
            name: "View Calendar",
            path: `${basePath}/holidays`
          }
        ]
      }
    ]
  });

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.log(e);
    } finally {
      localStorage.clear();

      navigate("/");
    }
  };

  const adminLinks = [

    {
      title: "Dashboard",
      path: "/admin",
    },
    {
      title: "My Meetings",
      path: "/admin/my-meetings",
    },
    // =====================================
    // LEAD MANAGEMENT
    // =====================================

    {
      title: "Lead Management",

      links: [

        { name: "All Leads", path: "/admin/all-leads" },



        { name: "Add Lead", path: "/admin/add-lead" },



        { name: "Notifications", path: "/admin/notifications" },

        { name: "Interested Leads", path: "/admin/interested" },

        { name: "Converted Leads", path: "/admin/converted" },

        { name: "Re-Engagement Leads", path: "/admin/re-engagement" },

      ],

    },

    // =====================================
    // LEAD ANALYTICS
    // =====================================

    {
      title: "Lead Analytics",
      path: "/admin/lead-analytics",
    },
    {
      title: "Assessment Results",
      path: "/admin/assessment-results",
    },
    // =====================================
    // LEAD IMPORT
    // =====================================

    {
      title: "Lead Import",
      path: "/admin/lead-import",
    },

    // =====================================
    // STUDENT MANAGEMENT
    // =====================================

    {
      title: "Student Management",

      links: [

        // {
        //   name: "Student Applications",
        //   path: "/admin/applications",
        // },

        {
          name: "Enrolled Students",
          path: "/admin/students",
        },


        {
          name: "Profile Change Requests",
          path: "/admin/profile-change-requests",
        },

        {
          name: "Contracts",
          path: "/admin/contracts",
        },
        {
          name: "Student Support",
          path: "/admin/student-support",
        },



        // {
        //   name: "Student Credentials",
        //   path: "/admin/student-credentials",
        // },

      ],

    },

    // =====================================
    // PROGRAM MANAGEMENT
    // =====================================



    {
      title: "Project Builder",
      path: "/admin/resource/industry-capstone",
    },

    {
      title: "Resume Generator",
      path: "/admin/resource/resume-generator",
    },

    // Added by Shweta - 2026-10-27
    {
      title: "Sales Handover",
      path: "/admin/batch-sales-assignment",

    },

    {
      title: "Candidate Interview History",
      path: "/admin/sales-candidate-history",
    },
    {
      title: "Program Management",

      links: [

        {
          name: "All Programs",
          path: "/admin/programs",
        },

        {
          name: "Add Program",
          path: "/admin/programs/create",
        },

      ],

    },

    // =====================================
    // BATCH MANAGEMENT
    // =====================================

    {
      title: "Batch Management",

      links: [



        {
          name: "All Batches",
          path: "/admin/batches/list",
        },

        {
          name: "Create Batch",
          path: "/admin/batches/create",
        },

      ],

    },

    // =====================================
    // OPERATIONS
    // =====================================

    {
      title: "Operations",

      subMenus: [

        {

          title: "Employee Management",

          links: [

            {
              name: "Employees",
              path: "/admin/employees",
            },

            // {
            //   name: "Add Employee",
            //   path: "/admin/employees/add",
            // },

            {
              name: "Departments",
              path: "/admin/departments",
            },

            {
              name: "Designations",
              path: "/admin/designations",
            },

            {
              name: "Locked Users",
              path: "/admin/locked-users",
            },

          ],

        },

        {

          title: "Leave Management",

          links: [

            {
              name: "Employee Leaves",
              path: "/admin/employee-leaves",
            },

            {
              name: "Leave Types",
              path: "/admin/leave-types",
            },

          ],

        },

        {

          title: "Others",

          links: [



            {
              name: "Locations",
              path: "/admin/locations",
            },

            {
              name: "Work Modes",
              path: "/admin/work-modes",
            },

            {
              name: "Holidays",
              path: "/admin/holidays",
            },

          ],

        },

      ],

    },

    // =====================================
    // TRAINER MANAGEMENT
    // =====================================

    {
      title: "Trainer Management",

      links: [

        {
          name: "Drop Requests",
          path: "/admin/drop-requests",
        },

        {
          name: "Counsellor Reviewed Requests",
          path: "/admin/counsellor-reviewed-drop-requests",
        },

      ],

    },


    // =====================================
    // MY ACCOUNT
    // =====================================

    {
      title: "My Account",

      links: [

        {
          name: "Change Password",
          path: "/admin/change-password",
        },

      ],

    },

  ];

  // Added by Shweta - 2026-11-24
// Reuse Admin navigation definitions under Management's operational workspace.
  const toManagementWorkspacePath = (path) => {
    if (!path) return path;

    return path.replace(
        /^\/admin(?=\/|$)/,
        "/management/workspace"
    );
  };

  const managementWorkspaceLinks = adminLinks.map((section) => ({
    ...section,

    path: toManagementWorkspacePath(section.path),

    links: section.links?.map((link) => ({
      ...link,
      path: toManagementWorkspacePath(link.path),
    })),

    subMenus: section.subMenus?.map((subMenu) => ({
      ...subMenu,

      path: toManagementWorkspacePath(subMenu.path),

      links: subMenu.links?.map((link) => ({
        ...link,
        path: toManagementWorkspacePath(link.path),
      })),
    })),
  }));

  const COUNSELLORLinks = [

    // =====================================
    // DASHBOARD
    // =====================================

    {
      title: "Dashboard",
      path: "/COUNSELLOR",
    },
    {
      title: "My Meetings",
      path: "/COUNSELLOR/my-meetings",
    },
    // =====================================
    // LEAD MANAGEMENT
    // =====================================

    {
      title: "Lead Management",

      links: [

        {
          name: "My Leads",
          path: "/COUNSELLOR/my-leads",
        },

        {
          name: "Add Lead",
          path: "/COUNSELLOR/add-lead",
        },

        {
          name: "Today's Followups",
          path: "/COUNSELLOR/today-followups",
        },

        {
          name: "Pending Followups",
          path: "/COUNSELLOR/pending-followups",
        },

        {
          name: "Notifications",
          path: "/COUNSELLOR/notifications",
        },

        {
          name: "Interested Leads",
          path: "/COUNSELLOR/interested",
        },

        {
          name: "Converted Leads",
          path: "/COUNSELLOR/converted",
        },

        {
          name: "Re-Engagement Leads",
          path: "/COUNSELLOR/re-engagement",
        },

      ],

    },

    // =====================================
    // STUDENT MANAGEMENT
    // =====================================

    {
      title: "Student Management",

      links: [

        {
          name: "My Students",
          path: "/COUNSELLOR/my-students",
        },

        {
          name: "Profile Change Requests",
          path: "/COUNSELLOR/profile-change-requests",
        },

        {
          name: "Student Credentials",
          path: "/COUNSELLOR/student-credentials",
        },

        {
          name: "Student Support",
          path: "/COUNSELLOR/student-support",
        },

      ],

    },

    // =====================================
    // DROP REQUESTS
    // =====================================

    {
      title: "Drop Requests Management",

      path: "/COUNSELLOR/drop-requests",

    },

    // =====================================
    // REVIEW SUMMARY
    // =====================================

    {
      title: "Review Summary",

      path: "/COUNSELLOR/lead-analytics",

    },

    // =====================================
    // MY ACCOUNT
    // =====================================

    {
      title: "My Account",

      subMenus: [

        {

          title: "Profile Settings",

          links: [

            {
              name: "My Profile",
              path: "/COUNSELLOR/profile",
            },

            {
              name: "Change Password",
              path: "/COUNSELLOR/change-password",
            },

          ],

        },

        {

          title: "Employee Leave Management",

          links: [

            {
              name: "My Leaves",
              path: "/COUNSELLOR/leaves",
            },

            {
              name: "Apply Leave",
              path: "/COUNSELLOR/apply-leave",
            },

          ],

        },

        // {
        //
        //   title: "Holiday Calendar",
        //
        //   links: [
        //
        //     {
        //       name: "View Calendar",
        //       path: "/COUNSELLOR/holidays",
        //     },
        //
        //   ],
        //
        // },

      ],

    },

  ];

  const employeeLinks = [
    getMyAccountMenu("/employee")
    // {
    //     title: "Attendance",
    //     links: [{ name: "Attendance", path: "/employee/attendance" }]
    // },
    // {
    //   title: "Holidays",
    //   links: [{ name: "Holiday Calendar", path: "/employee/holidays" }],
    // },
  ];

  const trainerLinks = [
    {
      title: "Dashboard",
      path: "/trainer"
    },
    {
      title: "Training Management",
      links: [
        {
          name: "My Batches",
          path: "/trainer/batches"
        }
        // {
        //   name: "Student Attendance",
        //   path: "/trainer/attendance",
        // },
        // {
        //   name: "Assessments",
        //   path: "/trainer/assessments",
        // },

      ]
    },
    // {
    //   title: "Task Management",
    //   links: [
    //     {
    //       name: "Create Task",
    //       path: "/trainer/CreateTasks",
    //     },
    //     {
    //       name: "View Tasks",
    //       path: "/trainer/ViewTasks",
    //     },
    //   ],
    // },
    // {
    //   title: "Holiday Calendar",
    //   path: "/trainer/holidays",
    // },
    getMyAccountMenu("/trainer")
  ];

  const externalTrainerLinks = [
    {
      title: "Assessments",
      path: "/external-trainer/assessments"
    },
    {
      title: "Assessment Management",
      path: "/external-trainer/assessment-management"
    },
    getMyAccountMenu("/external-trainer")
  ];

// Added by Shweta - 2026-11-28
  const projectCoordinatorLinks = [
    {
      title: "Dashboard",
      path: "/project-coordinator"
    },
    {
      title: "My Meetings",
      path: "/project-coordinator/my-meetings"
    },

    getMyAccountMenu("/project-coordinator")
  ];

  // Added by Shweta - Sales Team Lead sidebar navigation
  const salesTeamLeadLinks = [
    {
      title: "Dashboard",
      path: "/sales/team-lead"
    },
    {
      title: "Assign Candidates",
      path: "/sales/team-lead/assign-students"
    },
    {
      title: "Slot Holds",
      path: "/sales/team-lead/interview-scheduler"
    },
    getMyAccountMenu("/sales/team-lead")
  ];

  // Added by Shweta - Sales Employee sidebar navigation
  const salesEmployeeLinks = [
    {
      title: "Dashboard",
      path: "/sales/employee"
    },
    {
      title: "Interview Scheduler",
      path: "/sales/employee/interview-scheduler"
    },
    {
      title: "Candidate History",
      path: "/sales/employee/candidate-history"
    },
    getMyAccountMenu("/sales/employee")
  ];

  // Added by Shweta - 2026-11-17
  // Dedicated Interview Coordinator navigation.
  const interviewCoordinatorLinks = [
    {
      title: "Dashboard",
      path: "/interview-coordinator"
    },
    getMyAccountMenu("/interview-coordinator")
  ];


// Added by Shweta - 2026-11-26
// Candidate Coordinator workspace navigation.

  const candidateCoordinatorLinks = [
    {
      title: "Dashboard",
      path: "/candidate-coordinator"
    },
    {
      title: "Candidate Management",
      links: [
        {
          name: "My Candidates",
          path: "/candidate-coordinator/candidates"
        },
        {
          name: "In-Class Follow-ups",
          path: "/candidate-coordinator/in-class"
        },
        {
          name: "Sales Follow-ups",
          path: "/candidate-coordinator/sales"
        },
        {
          name: "Placed Candidates",
          path: "/candidate-coordinator/placed"
        },
        {
          name: "Today's Calls",
          path: "/candidate-coordinator/today-calls"
        },
        {
          name: "Call History",
          path: "/candidate-coordinator/call-history"
        },
        {
          name: "Escalations",
          path: "/candidate-coordinator/escalations"
        }
      ]
    },
    getMyAccountMenu("/candidate-coordinator")
  ];


// Added by Shweta - 2026-11-24
// Executive navigation shown immediately after Management login.
  const managementLinks = [
    {
      title: "Executive Dashboard",
      path: "/management",
    },
    {
      title: "Employee Intelligence",
      path: "/management/employee-analytics",
    },
    {
      title: "Candidate Intelligence",
      path: "/management/candidate-analytics",

    },
    getMyAccountMenu("/management"),
  ];
  const links =
      role === "ADMIN"
          ? adminLinks
          : role === "MANAGEMENT"
              ? (
                  isManagementWorkspace
                      ? managementWorkspaceLinks
                      : managementLinks
              )
              // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
              // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
              : isCounsellorRole(role)
                  ? COUNSELLORLinks
                  : role === "TRAINER"
                      ? trainerLinks
                      : role === "PROJECT_COORDINATOR"
                          ? projectCoordinatorLinks
                          : role === "TEAMLEAD"
                              ? salesTeamLeadLinks
                              : role === "TEAMSALES"
                                  ? salesEmployeeLinks
                                  : role === "INTERVIEW_COORDINATOR"
                                      ? interviewCoordinatorLinks
                                      : role === "CANDIDATE_COORDINATOR"
                                          ? candidateCoordinatorLinks
                                          : role === "EXTERNAL_TRAINER"
                                              ? externalTrainerLinks
                                              : role === "EMPLOYEE"
                                                  ? employeeLinks
                                                  : [];

  return (
      <>
        {/* Menu Toggle Button available globally over layouts */}
        <button
            className="menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle Sidebar"
        >
          ☰
        </button>

        <div className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
          <div
              className={`sidebar-header ${
                  role === "MANAGEMENT"
                      ? "management-sidebar-header"
                      : ""
              }`}
          >
            <h2>Evatics ERP</h2>

            <p>
              {(role || "User Dashboard").replace(/_/g, " ")}

            </p>

            {role === "MANAGEMENT" && (
                <button
                    type="button"
                    className="sidebar-workspace-switch"
                    onClick={() => {
                      setOpenMenu(null);
                      setOpenSubMenu(null);

                      navigate(
                          isManagementWorkspace
                              ? "/management"
                              : "/management/workspace"
                      );
                    }}
                >
            <span>
                {isManagementWorkspace
                    ? "Executive Dashboard"
                    : "Admin Dashbaord"}
            </span>

                  <span aria-hidden="true">
                {isManagementWorkspace ? "↗" : "→"}
            </span>
                </button>
            )}
          </div>

          <nav className="sidebar-menu">
            {links.map((section, index) => {
              const isExpanded = openMenu === index;

              return (
                  <div
                      key={index}
                      className={`sidebar-group ${isExpanded ? "expanded" : ""}`}
                  >
                    {/* Direct Link Sections */}
                    {section.path ? (
                        <Link
                            to={section.path}
                            className={`sidebar-title ${
                                (
                                    section.title === "Dashboard"
                                        ? location.pathname === section.path
                                        : isSidebarPathActive(section.path)
                                ) ? "active" : ""
                            }`}
                            style={{
                              textDecoration: "none",
                              color: "inherit",
                            }}
                        >
                          <span>{section.title}</span>
                        </Link>
                    ) : (
                        <>
                          {/* Main Dropdown */}
                          <div
                              className="sidebar-title"
                              onClick={() => setOpenMenu(isExpanded ? null : index)}
                          >
                            <span>{section.title}</span>

                            <span className="arrow-indicator">
                        {isExpanded ? "▼" : "▶"}
                      </span>
                          </div>

                          {isExpanded && (
                              <div className="sidebar-group-items">
                                {/* Section Links */}
                                {section.links?.map((link) => (
                                    <Link
                                        key={link.path}
                                        to={link.path}
                                        className={
                                          isMenuPathActive(link.path)? "active" : ""
                                        }
                                    >
                                      {link.name}
                                    </Link>
                                ))}

                                {/* Sub Menus */}
                                {section.subMenus?.map((subMenu, subIndex) => {
                                  const subKey = `${index}-${subIndex}`;

                                  const isSubExpanded = openSubMenu === subKey;

                                  return (
                                      <div key={subKey}>
                                        {/* Direct Submenu Link */}
                                        {subMenu.path ? (
                                            <Link
                                                to={subMenu.path}
                                                className={`sidebar-title ${
                                                    (
                                                        section.title === "Dashboard"
                                                            ? location.pathname === section.path
                                                            : isSidebarPathActive(section.path)
                                                    ) ? "active" : ""
                                                }`}
                                                style={{
                                                  marginLeft: "15px",
                                                  fontSize: "13px",
                                                  textDecoration: "none",
                                                  color: "inherit",
                                                }}
                                            >
                                              {subMenu.title}
                                            </Link>
                                        ) : (
                                            <>
                                              {/* Dropdown Submenu */}
                                              <div
                                                  className="sidebar-title"
                                                  style={{
                                                    marginLeft: "15px",
                                                    fontSize: "13px",
                                                  }}
                                                  onClick={() =>
                                                      setOpenSubMenu(
                                                          isSubExpanded ? null : subKey,
                                                      )
                                                  }
                                              >
                                                <span>{subMenu.title}</span>

                                                <span>{isSubExpanded ? "▼" : "▶"}</span>
                                              </div>

                                              {isSubExpanded && (
                                                  <div
                                                      style={{
                                                        marginLeft: "20px",
                                                      }}
                                                  >
                                                    {subMenu.links?.map((link) => (
                                                        <Link
                                                            key={link.path}
                                                            to={link.path}
                                                            className={
                                                              isMenuPathActive(link.path)
                                                                  ? "active"
                                                                  : ""
                                                            }
                                                        >
                                                          {link.name}
                                                        </Link>
                                                    ))}
                                                  </div>
                                              )}
                                            </>
                                        )}
                                      </div>
                                  );
                                })}
                              </div>
                          )}
                        </>
                    )}
                  </div>
              );
            })}
          </nav>

          <div className="sidebar-footer">
            <button className="logout-btn" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </>
  );
}

export default Sidebar;