import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiCalendar, FiClock, FiFileText, FiRefreshCw, FiBell, FiArrowUpRight } from "react-icons/fi";
import { getMyNotifications, markNotificationAsRead } from "../../lead/services/notificationService";
import "../style/external-trainer-notifications.css"
import { formatUtcDateTime, parseUtcDateTime } from "../../shared/utils/formatDate";
const text = (v) => String(v ?? "").trim();
const typeOf = (n) => text(n?.notificationType ?? n?.notification_type ?? n?.type).toUpperCase();
const titleOf = (n) => text(n?.title);
const isDocument = (n) => titleOf(n).toLowerCase().includes("upload required documents");
const isRelevant = (n) => {
  const type = typeOf(n);
  const title = titleOf(n).toLowerCase();
  return isDocument(n) || ["MEETING_SCHEDULED", "MEETING_REMINDER", "ASSESSMENT_REQUIRED", "BATCH_ASSESSMENT_SCHEDULED"].includes(type)
      || title.includes("assessment scheduled") || title.includes("meeting scheduled") || title.includes("assessment reminder");
};

export default function ExternalTrainerNotificationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await getMyNotifications();
      const data = Array.isArray(response) ? response : response?.content || response?.notifications || response?.data || [];

      setItems(
          data
              .filter(isRelevant)
              .sort(
                  (a, b) =>
                      (parseUtcDateTime(b.createdAt)?.getTime() ?? 0) -
                      (parseUtcDateTime(a.createdAt)?.getTime() ?? 0)
              )
      );
    } catch (e) {
      setError(e?.response?.data?.message || "Notifications could not be loaded. Please try again.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNotification = async (n) => {
    try { if (n.notificationId && !n.isRead) await markNotificationAsRead(n.notificationId); } catch (e) { /* keep navigation usable if read marking fails */ }
    window.dispatchEvent(new Event("notification-read"));
    if (isDocument(n)) navigate("/external-trainer/documents");
    else navigate("/external-trainer/assessments");
  };

  return <main className="et-notifications-page">
    <header className="et-notifications-header">
      <div className="et-notifications-heading-icon"><FiBell /></div>
      <div className="et-notifications-heading-copy"><p>EXTERNAL TRAINER</p><h1>Notifications</h1><span>Assessment schedules and your required document reminders.</span></div>
      <button className="et-notifications-refresh" onClick={load} disabled={loading}><FiRefreshCw className={loading ? "et-spin" : ""}/> Refresh</button>
    </header>
    <section className="et-notifications-summary"><span className="et-notifications-summary-icon"><FiBell /></span><div><strong>{items.length} relevant {items.length === 1 ? "notification" : "notifications"}</strong><p>Only assessment and document-related updates are shown here.</p></div></section>
    {error && <div className="et-notifications-error">{error}</div>}
    {loading ? <div className="et-notifications-empty">Loading notifications…</div> : !error && items.length === 0 ? <div className="et-notifications-empty"><FiBell /><strong>You're all caught up</strong><span>New assessment or document notifications will appear here.</span></div> : <div className="et-notifications-list">
      {items.map((n, index) => {
        const document = isDocument(n);
        const dateText = n.createdAt
            ? formatUtcDateTime(n.createdAt)
            : "Recent";
        return <article className={`et-notification-card ${n.isRead ? "is-read" : "is-unread"}`} key={n.notificationId || `${titleOf(n)}-${index}`}>
          <div className={`et-notification-icon ${document ? "is-document" : "is-assessment"}`}>{document ? <FiFileText /> : <FiCalendar />}</div>
          <div className="et-notification-content"><div className="et-notification-topline"><span className="et-notification-category">{document ? "DOCUMENTS REQUIRED" : "ASSESSMENT UPDATE"}</span>{!n.isRead && <span className="et-notification-unread">New</span>}</div>
            <h2>{titleOf(n) || (document ? "Upload Required Documents" : "Assessment scheduled")}</h2>
            <p>{text(n.message) || (document ? "Please upload your required documents." : "An assessment meeting has been scheduled. Open the assessment page to view details.")}</p>
            <div className="et-notification-bottom"><span><FiClock /> {dateText}</span><button onClick={() => openNotification(n)}>{document ? "Upload documents" : "View assessment"} <FiArrowUpRight /></button></div>
          </div>
        </article>;
      })}
    </div>}
  </main>;
}