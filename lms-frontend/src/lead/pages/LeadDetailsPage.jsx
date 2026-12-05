import { useEffect, useState } from "react";
import {
    parseUtcDateTime,
    formatUtcDateTime
} from "../../shared/utils/formatDate";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { getLeadById } from "../services/leadService";
import {
  convertLead,
  // insertLead,
  // archiveLeadConversion,
} from "../services/leadConversionService";
import { createFollowup } from "../services/followupService";
import { getLeadFollowups } from "../services/followupService";
import { completeReminder } from "../services/reminderService";
import { useToast } from "../../shared/components/ToastContext";
import api from "../../api/axios";


import FollowupModal from "../components/FollowupModal";
import PageTitle from "../../shared/components/PageTitle";
import { getCounsellors } from "../../user/service/userService";
import "../styles/LeadDetailPage.css";
import { assignLead } from "../services/leadService";

function LeadDetailPage() {
  const role = localStorage.getItem("role");
  const { showToast } = useToast();
  // =====================================
  // PARAMS
  // =====================================

  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  // =====================================
  // STATE
  // =====================================

  const [lead, setLead] = useState(null);

  const [loading, setLoading] = useState(true);

  const [openFollowup, setOpenFollowup] = useState(false);
  const [COUNSELLORs, setCOUNSELLORs] = useState([]);

  const [selectedCOUNSELLOR, setSelectedCOUNSELLOR] = useState("");

  const [followups, setFollowups] = useState([]);
  // =====================================
// DISPLAY FOLLOWUP HISTORY
// =====================================
//
// CALL + NO_RESPONSE ke baad
// UI mein SMS row automatically show hogi.
//
// Ye sirf display row hai.
// Database mein extra SMS record create nahi hoga.
// Existing NO_RESPONSE functionality untouched.
// =====================================

  const displayFollowups =
      followups?.flatMap((item) => {

        const rows = [item];

        // ---------------------------------
        // CALL + NO_RESPONSE
        // ---------------------------------

        if (
            item.followupType === "CALL" &&
            item.actionResult === "NO_RESPONSE"
        ) {

          // Check if actual SMS_SENT
          // already exists
          const actualSmsSentExists =
              followups.some(
                  (smsItem) =>
                      smsItem.followupType === "SMS" &&
                      smsItem.actionResult === "SMS_SENT"
              );

          // ---------------------------------
          // ADD DISPLAY SMS ROW
          // ---------------------------------

          if (!actualSmsSentExists) {

            rows.push({

              followupId:
                  `sms-display-${item.followupId}`,

              followupType:
                  "SMS",

              actionResult:
                  "SMS_SENT",

              remarks: "SMS Sent to Candidate",

              // SAME ACTION TIME AS NO_RESPONSE
              scheduledAt:
              item.scheduledAt,

              // No SMS scheduling
              nextFollowupAt:
                  null,

              // No retry for display SMS row
              retryCount:
                  0,

              isDisplayOnly:
                  true
            });
          }
        }

        return rows;

      }) || [];
  const [activities, setActivities] = useState([]);
  const [statusHistory, setStatusHistory] = useState([]);
  const [assignmentHistory, setAssignmentHistory] = useState([]);
  const [reminders, setReminders] = useState([]);
  const getNextFollowupTime = () => {
    const pending = reminders
        ?.filter(
            (reminder) =>
                !reminder.completed &&
                reminder.reminderTime
        )
        .sort(
    (a, b) =>
        (parseUtcDateTime(a.reminderTime)?.getTime() ?? 0) -
        (parseUtcDateTime(b.reminderTime)?.getTime() ?? 0)
);

    return pending?.[0]?.reminderTime || null;
  };

  const smsSentCount =
      followups?.filter(
          (item) =>
              item.followupType === "SMS" &&
              item.actionResult === "SMS_SENT"
      ).length || 0;


  // =====================================
  // FETCH LEAD
  // =====================================

  const fetchLead = async () => {
    try {
      const data = await getLeadById(id);

      console.log("LEAD RESPONSE =", data);

      setLead(data);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // LOAD
  // =====================================
  const fetchCOUNSELLORs = async () => {
    try {
      const data = await getCounsellors();

      setCOUNSELLORs(data);
    } catch (error) {
      console.log(error);
    }
  };

  // CONST FECT FOLLOWUP

  const fetchFollowups = async () => {
    const data = await getLeadFollowups(id);

    setFollowups(data);
  };
  const fetchActivities = async () => {
    const response = await api.get(`/api/leads/${id}/activities`);

    setActivities(response.data);
  };

  const fetchStatusHistory = async () => {
    const response = await api.get(`/api/leads/${id}/status-history`);

    console.log("STATUS HISTORY =", response.data);

    setStatusHistory(response.data);
  };
  // const fetchAssignmentHistory = async () => {
  //   const response = await api.get(`/api/leads/${id}/assignment-history`);
  //
  //   setAssignmentHistory(response.data);
  // };


  const fetchAssignmentHistory = async () => {
    try {
      const response = await api.get(
          `/api/leads/${id}/assignment-history`
      );

      console.log(
          "========== ASSIGNMENT HISTORY =========="
      );

      console.log(
          JSON.stringify(response.data, null, 2)
      );

      setAssignmentHistory(response.data);

    } catch (error) {
      console.error(
          "Failed to load assignment history:",
          error
      );
    }
  };
  const fetchReminders = async () => {
    const response = await api.get(`/api/reminders/lead/${id}`);

    setReminders(response.data);
  };

  useEffect(() => {
    fetchLead();

    fetchCOUNSELLORs();

    fetchFollowups();

    fetchActivities();

    fetchReminders();

    if (role === "ADMIN") {
      fetchStatusHistory();
      fetchAssignmentHistory();
    }

    // Open Followup Modal when coming from My Leads
    if (location.state?.openFollowup) {
      setOpenFollowup(true);

      navigate(location.pathname, {
        replace: true,
        state: {}
      });
    }
  }, [id, role]);
  // =====================================
  // HANDLE FOLLOWU
  // =====================================

  // =====================================
  // WHEN SHOULD THE NEXT FOLLOWUP BE?
  // Adjust these gaps (in hours) to match your team's process.
  // Any actionResult NOT listed here is treated as "no further
  // action needed" and will not schedule a next followup.
  // =====================================
  //
  // const NEXT_FOLLOWUP_HOURS = {
  //   CALLBACK_REQUESTED: 1,
  //   NO_RESPONSE: 24,
  //   EMAIL_OPENED: 24,
  //   SMS_REPLIED: 4,
  //   INTERESTED: 24,
  // };

  // =====================================
// HANDLE FOLLOWUP SUBMIT
// =====================================

  // =====================================================
// HANDLE FOLLOWUP SUBMIT
// =====================================================

  const handleFollowupSubmit = async (followupData) => {

    try {

      // =================================================
      // CREATE BACKEND PAYLOAD
      // =================================================

      const payload = {

        // -------------------------------------------------
        // LEAD
        // -------------------------------------------------

        personId:
            Number(lead.personId),

        // -------------------------------------------------
        // EMPLOYEE
        // -------------------------------------------------

        employeePersonId:
            Number(
                localStorage.getItem("personId")
            ),

        // -------------------------------------------------
        // FOLLOW-UP TYPE
        // -------------------------------------------------

        followupType:
        followupData.actionType,

        // -------------------------------------------------
        // ACTION RESULT
        // -------------------------------------------------

        actionResult:
        followupData.actionResult,

        // -------------------------------------------------
        // REMARKS
        // -------------------------------------------------

        remarks:
        followupData.note,

        // =================================================
        // CALL CALLBACK
        // =================================================

        callbackScheduledAt:
            followupData.actionResult ===
            "CALLBACK_REQUESTED"
                ? followupData.callbackScheduledAt
                : null,

        // =================================================
        // SMS REPLIED NEXT FOLLOW-UP
        // =================================================

        nextFollowupAt:
            followupData.actionResult ===
            "SMS_REPLIED"
                ? followupData.nextFollowupAt
                : null
      };


      // =================================================
      // DEBUG
      // =================================================

      console.log(
          "FOLLOWUP BACKEND PAYLOAD =",
          payload
      );


      // =================================================
      // SAVE FOLLOW-UP
      // =================================================

      await createFollowup(
          payload
      );


      // =================================================
      // COMPLETE EXISTING OPEN REMINDERS
      // =================================================

      const openReminders =
          reminders.filter(
              (reminder) =>
                  !reminder.completed
          );


      await Promise.all(

          openReminders.map(
              (reminder) =>
                  completeReminder(
                      reminder.reminderId
                  ).catch(
                      (err) => {

                        console.error(
                            "Failed to complete reminder",
                            reminder.reminderId,
                            err
                        );

                      }
                  )
          )

      );


      // =================================================
      // SUCCESS
      // =================================================

      showToast(
          "Followup Added Successfully",
          "success"
      );


      setOpenFollowup(
          false
      );


      // =================================================
      // REFRESH DATA
      // =================================================

      await fetchLead();

      await fetchFollowups();

      await fetchActivities();

      await fetchStatusHistory();

      await fetchAssignmentHistory();

      await fetchReminders();


    } catch (err) {

      console.error(
          "Failed to save followup:",
          err
      );


      showToast(
          "Failed to save followup",
          "error"
      );
    }
  };
  // =====================================
  // CONVERT LEAD
  // =====================================

  const handleConvertLead = async () => {
    try {
      await convertLead(lead.personId);

      showToast("Lead Converted Successfully", "success");

      fetchLead();
    } catch (error) {
      console.log(error);

      showToast("Failed to Convert Lead", "error");
    }
  };

  // =====================================
  // INSERT LEAD
  // =====================================

  // const handleInsertLead = async () => {
  //   try {
  //     await insertLead(lead.personId);
  //     showToast("Lead Inserted Successfully", "success");
  //
  //     fetchLead();
  //   } catch (error) {
  //     console.log(error);
  //     showToast("Failed to Insert Lead", "error");
  //   }
  // };
  // const handleArchiveLead = async () => {
  //   try {
  //     await archiveLeadConversion(lead.personId);
  //
  //     showToast("Lead Archive Successfully", "success");
  //
  //     fetchLead();
  //   } catch (error) {
  //     console.log(error);
  //
  //
  //     showToast("Failed to Archive Lead", "error");
  //   }
  // };
  const handleAssignLead = async () => {
    if (!selectedCOUNSELLOR) {
      showToast("Select COUNSELLOR", "error");

      return;
    }

    try {
      await assignLead(
          lead.personId,

          selectedCOUNSELLOR,
      );

      showToast("Lead Assigned Successfully", "success");

      fetchLead();
    } catch (error) {
      console.log(error);
      showToast("Assignment Failed", "error");
    }
  };

  const formatPhoneNumber = (phone) => {
    if (!phone) return "-";

    // Remove everything except digits
    const digits = phone.replace(/\D/g, "");

    // If number contains country code +1
    const number = digits.length === 11 && digits.startsWith("1")
        ? digits.substring(1)
        : digits;

    // Format: 787-788-8778
    if (number.length === 10) {
      return `+1 ${number.substring(0, 3)}-${number.substring(3, 6)}-${number.substring(6, 10)}`;
    }

    return phone;
  };
  // const fetchAssignmentHistory = async () => {
  //   const response = await api.get(
  //       `/api/leads/${id}/assignment-history`
  //   );
  //
  //   console.log(
  //       "ASSIGNMENT HISTORY =",
  //       response.data
  //   );
  //
  //   setAssignmentHistory(response.data);
  // };
  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return <h2>Loading Lead...</h2>;
  }

  // =====================================
  // NO LEAD
  // =====================================

  if (!lead) {
    return <h2>Lead Not Found</h2>;
  }

  // =====================================
  // UI
  // =====================================

  return (
      <div className="lead-detail-page">
        {/* ===================================== */}
        {/* HEADER */}
        {/* ===================================== */}

        <div className="lead-header">
          <div>
            <h1>
              {[lead.firstName, lead.middleName, lead.lastName]
                  .filter(Boolean)
                  .join(" ")}
            </h1>

            <PageTitle title="Lead Profile Details" />
          </div>

          {/* Lead Action */}

          <div className="lead-actions">
            {role === "ADMIN" && (
                <>
                  <select
                      value={selectedCOUNSELLOR}
                      onChange={(e) => setSelectedCOUNSELLOR(e.target.value)}
                  >
                    <option value="">Assign COUNSELLOR</option>

                    {COUNSELLORs.map((counsellor) => (
                        <option
                            key={counsellor.personId}
                            value={counsellor.personId}
                        >
                          {
                              counsellor.fullName ||
                              counsellor.counsellorName ||
                              `${counsellor.firstName || ""} ${counsellor.lastName || ""}`.trim() ||
                              `Counsellor ${counsellor.personId}`
                          }
                        </option>
                    ))}
                  </select>

                  <button className="assign-btn" onClick={handleAssignLead}>
                    Assign
                  </button>
                </>
            )}

            {/*<button*/}
            {/*  className="followup-btn"*/}
            {/*  onClick={() => setOpenFollowup(true)}*/}
            {/*>*/}
            {/*  Add Followup*/}
            {/*</button>*/}
          </div>

          {role === "ADMIN" && <>{}</>}
        </div>
        {/* ===================================== */}
        {/* INFO GRID */}
        {/* ===================================== */}

        <div className="lead-info-grid">
          <div className="info-card">
            <label>Email</label>
            <p>{lead.email}</p>
          </div>
          <div className="info-card">
            <label>Phone</label>
            <p>{formatPhoneNumber(lead.phone)}</p>
          </div>

          <div className="info-card">
            <label>Status</label>
            <p>{lead.leadStatus}</p>
          </div>

          <div className="info-card">
            <label>Lead Source</label>

            <p>
              {
                lead.customLeadSource &&
                lead.customLeadSource.trim() !== ""
                    ? lead.customLeadSource
                    : lead.leadSourceName
              }
            </p>
          </div>

          <div className="info-card">
            <label>COUNSELLOR</label>
            <p>{lead.assignedEmployeeName || "Unassigned"}</p>
          </div>

          {/*<div className="info-card">*/}
          {/*  <label>Next Followup</label>*/}
          {/*  <p>*/}
          {/*    {lead.nextFollowupAt*/}
          {/*      ? new Date(lead.nextFollowupAt).toLocaleString()*/}
          {/*      : "No Followup Scheduled"}*/}
          {/*  </p>*/}
          {/*</div>*/}

          <div className="info-card">
            <label>Next Followup</label>
            <p>
              {getNextFollowupTime()
                  ? formatUtcDateTime(getNextFollowupTime())
                  : "No Followup Scheduled"}
            </p>
          </div>

          <div className="info-card">
            <label>Created At</label>
            <p>
              {lead.createdAt ? formatUtcDateTime(lead.createdAt) : "-"}
            </p>
          </div>

          <div className="info-card">
            <label>Lead ID</label>
            <p>{lead.personId}</p>
          </div>
        </div>
        {/* ===================================== */}
        {/* TIMELINE */}
        {/* ===================================== */}

        <div className="timeline-section">

          <h2>
            Followup History ({followups?.length || 0})
          </h2>
          {/*<p>*/}
          {/*  SMS Sent: {*/}
          {/*  displayFollowups.filter(*/}
          {/*      (item) =>*/}
          {/*          item.followupType === "SMS" &&*/}
          {/*          item.actionResult === "SMS_SENT"*/}
          {/*  ).length*/}
          {/*}*/}
          {/*</p>*/}
          <table className="lead-table">
            <thead>
            <tr>
              <th>Type</th>
              <th>Notes</th>
              <th>Action Time</th>
              <th>Next Followup</th>

            </tr>
            </thead>

            <tbody>
            {displayFollowups.map((item) => (
                <tr key={item.followupId}>
                  <td>{item.followupType}</td>

                  <td>{item.remarks}</td>

                  <td>
                    {item.scheduledAt
                        ? formatUtcDateTime(item.scheduledAt)
                        : "-"}
                  </td>

                  <td>
                    {item.nextFollowupAt
                        ? formatUtcDateTime(item.nextFollowupAt)
                        : "-"}
                  </td>


                </tr>
            ))}
            </tbody>
          </table>
          <h2>Communication Activity</h2>

          <table className="lead-table">
            <thead>
            <tr>
              <th>Type</th>
              <th>Status</th>
              <th>Remarks</th>
              <th>Date</th>
            </tr>
            </thead>

            <tbody>
            {activities?.map((activity) => (
                <tr key={activity.logId}>
                  <td>
                    {activity.communicationType
                        ? activity.communicationType.replace(/_/g, " ")
                        : "-"}
                  </td>

                  <td>
                    {activity.communicationStatus
                        ? activity.communicationStatus.replace(/_/g, " ")
                        : "-"}
                  </td>

                  <td>{activity.remarks}</td>

                  <td>
                    {activity.communicationTime
                        ? formatUtcDateTime(activity.communicationTime)
                        : "-"}
                  </td>
                </tr>
            ))}
            </tbody>
          </table>

          {role === "ADMIN" && (
              <>
                <h2>Status History</h2>

                <table className="lead-table">
                  <thead>
                  <tr>
                    <th>Old Status</th>
                    <th>New Status</th>
                    <th>Changed At</th>
                  </tr>
                  </thead>

                  <tbody>
                  {statusHistory?.map((history) => (
                      <tr key={history.historyId}>
                        <td>{history.oldStatusName}</td>

                        <td>{history.newStatusName}</td>

                        <td>
                          {history.changedAt
                              ? formatUtcDateTime(history.changedAt)
                              : "-"}
                        </td>
                      </tr>
                  ))}
                  </tbody>
                </table>
              </>
          )}
          {role === "ADMIN" && (
              <>
                <h2>Assignment History</h2>

                <table className="lead-table">
                  <thead>
                  <tr>
                    <th>COUNSELLOR</th>
                    <th>Assigned At</th>
                    <th>Remarks</th>
                  </tr>
                  </thead>

                  <tbody>
                  {assignmentHistory.map((item) => (
                      <tr key={item.assignmentId}>
                        <td>
                          {item.employeeName || "Unassigned"}
                        </td>

                        <td>
                          {item.assignedAt
                              ? formatUtcDateTime(item.assignedAt)
                              : "-"}
                        </td>

                        <td>
                          {item.remarks || "-"}
                        </td>
                      </tr>
                  ))}
                  </tbody>
                </table>
              </>
          )}
          <h2>Reminder Schedule</h2>

          <table className="lead-table">
            <thead>
            <tr>
              <th>Reminder Time</th>
              <th>Type</th>
              <th>Status</th>
            </tr>
            </thead>

            <tbody>
            {reminders?.map((reminder) => (
                <tr key={reminder.reminderId}>
                  <td>
                    {reminder.reminderTime
                        ? formatUtcDateTime(reminder.reminderTime)
                        : "-"}
                  </td>
                  <td>{reminder.reminderType}</td>

                  <td>{reminder.completed ? "Completed" : "Pending"}</td>
                </tr>
            ))}
            </tbody>
          </table>
        </div>

        {/* ===================================== */}
        {/* FOLLOWUP MODAL */}
        {/* ===================================== */}

        {openFollowup && (
            <FollowupModal
                onClose={() => setOpenFollowup(false)}
                onSubmit={handleFollowupSubmit}
            />
        )}
      </div>
  );
}

export default LeadDetailPage;