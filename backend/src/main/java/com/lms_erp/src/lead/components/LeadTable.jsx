import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../shared/styles/sidebar.css";
import api from "../../api/axios";
import "../styles/lead.css";
import {
    parseUtcDateTime,
    formatUtcDateTime
} from "../../shared/utils/formatDate";
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../../shared/utils/constants";
function LeadTable({ leads, onAddFollowup }) {

  // =====================================
  // NAVIGATION
  // =====================================

  const navigate = useNavigate();


  // =====================================
  // NEXT FOLLOWUP TIMES
  // =====================================

  const [nextFollowups, setNextFollowups] = useState({});


  // =====================================
  // FETCH REMINDERS FOR ALL LEADS
  // =====================================

  useEffect(() => {

    const fetchNextFollowups = async () => {

      if (!Array.isArray(leads) || leads.length === 0) {

        setNextFollowups({});
        return;

      }

      try {

        const results = await Promise.all(

            leads.map(async (lead) => {

              if (!lead.personId) {

                return {
                  personId: lead.personId,
                  reminderTime: null
                };

              }

              try {

                const response =
                    await api.get(
                        `/api/reminders/lead/${lead.personId}`
                    );

                const reminders =
                    Array.isArray(response.data)
                        ? response.data
                        : [];


                // =====================================
                // ONLY PENDING REMINDERS
                // =====================================

                const pendingReminders =
                    reminders
                        .filter(
                            (reminder) =>
                                !reminder.completed &&
                                reminder.reminderTime
                        )
                       .sort(
    (a, b) =>
        (parseUtcDateTime(a.reminderTime)?.getTime() ?? 0) -
        (parseUtcDateTime(b.reminderTime)?.getTime() ?? 0)
);


                // =====================================
                // NEXT REMINDER
                // =====================================

                return {
                  personId: lead.personId,
                  reminderTime:
                      pendingReminders[0]?.reminderTime
                      || null
                };

              } catch (error) {

                console.error(
                    `Failed to load reminders for lead ${lead.personId}:`,
                    error
                );

                return {
                  personId: lead.personId,
                  reminderTime: null
                };

              }

            })

        );


        // =====================================
        // CONVERT TO MAP
        // =====================================

        const reminderMap = {};

        results.forEach((item) => {

          if (item.personId) {

            reminderMap[item.personId] =
                item.reminderTime;

          }

        });


        console.log(
            "========== MY LEADS NEXT FOLLOWUPS =========="
        );

        console.log(reminderMap);


        setNextFollowups(reminderMap);

      } catch (error) {

        console.error(
            "Failed to load lead reminders:",
            error
        );

        setNextFollowups({});

      }

    };


    fetchNextFollowups();

  }, [leads]);


  // =====================================
  // OPEN LEAD
  // =====================================

  const handleOpenLead = (personId) => {

    if (!personId) {

      console.error("Person ID missing");

      return;

    }


    const role =
        localStorage.getItem("role");


    // =====================================
    // ADMIN
    // =====================================

    if (role === "ADMIN") {

      navigate(
          `/admin/lead/${personId}`
      );

      return;

    }


    // =====================================
    // COUNSELLOR
    // =====================================

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
    if (isCounsellorRole(role)) {

      navigate(
          `/COUNSELLOR/lead/${personId}`
      );

      return;

    }


    // =====================================
    // DEFAULT
    // =====================================

    navigate(
        `/lead/${personId}`
    );

  };


  // =====================================
  // FORMAT NEXT FOLLOWUP
  // =====================================
// Added by Shweta - 2026-11-02
const formatNextFollowup = (reminderTime) => {
    if (!reminderTime) {
        return "No Followup";
    }

    return formatUtcDateTime(reminderTime);
};

  // =====================================
  // UI
  // =====================================

  return (

      <div className="table-wrapper">

        <table className="lead-table">

          <thead>
          <tr>
            <th>Name</th>
            <th>Next Followup</th>
            <th>Email</th>
            <th>Status</th>
            <th>Add Followup</th>
            <th>Open</th>
          </tr>
          </thead>


          <tbody>

          {!Array.isArray(leads)
          || leads.length === 0 ? (

              <tr>

                <td colSpan="6">
                  No Leads Found
                </td>

              </tr>

          ) : (

              leads.map((lead) => (

                  <tr
                      key={lead.personId}
                  >

                    {/* ================================= */}
                    {/* NAME */}
                    {/* ================================= */}

                    <td>

                      {[
                            lead.firstName,
                            lead.middleName,
                            lead.lastName
                          ]
                              .filter(Boolean)
                              .join(" ")
                          || "-"}

                    </td>


                    {/* ================================= */}
                    {/* NEXT FOLLOWUP */}
                    {/* ================================= */}

                    <td>

                      {formatNextFollowup(
                          nextFollowups[
                              lead.personId
                              ]
                      )}

                    </td>


                    {/* ================================= */}
                    {/* EMAIL */}
                    {/* ================================= */}

                    <td>

                      {lead.email || "-"}

                    </td>


                    {/* ================================= */}
                    {/* STATUS */}
                    {/* ================================= */}

                    <td>

                  <span
                      className={
                        `status-badge ${
                            lead.leadStatus
                                ?.toLowerCase()
                            || ""
                        }`
                      }
                  >

                    {lead.leadStatus || "-"}

                  </span>

                    </td>


                    {/* ================================= */}
                    {/* ACTION */}
                    {/* ================================= */}

                    <td>
                      <button
                          type="button"
                          className="add-followup-table-btn"
                          onClick={() => onAddFollowup(lead)}
                      >
                        Add Followup
                      </button>
                    </td>

                    <td>
                      <button
                          type="button"
                          className="open-lead-table-btn"
                          onClick={() => handleOpenLead(lead.personId)}
                      >
                        Open
                      </button>
                    </td>

                  </tr>

              ))

          )}

          </tbody>

        </table>

      </div>

  );

}


export default LeadTable;