import {
    Fragment,
    useEffect,
    useState
} from "react";

// Added by Srishti Nigam - 25 Nov 2026 - Global toast notifications
import { useToast } from "../../shared/components/ToastContext";
import {
    parseUtcDateTime,
    formatUtcDateTime,formatPhoneNumber
} from "../../shared/utils/formatDate";

import { useNavigate } from "react-router-dom";

import {
    FiPhone,
    FiMail,
    FiMessageSquare,
    FiUser,
    FiExternalLink,
    FiCheck,
    FiChevronDown,
    FiChevronUp,
    FiArrowLeft
} from "react-icons/fi";

import {
    todayReminders,
    completeReminder
} from "../services/reminderService";

import PageTitle from "../../shared/components/PageTitle";

import "../styles/lead.css";
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../../shared/utils/constants";


function TodayFollowupsPage() {

    const navigate = useNavigate();
    const { showToast } = useToast();


    // =====================================
    // STATE
    // =====================================

    const [reminders, setReminders] =
        useState([]);

    const [expandedPerson, setExpandedPerson] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const role =
        localStorage.getItem("role");


    // =====================================
    // TODAY BOUNDARY GUARD
    // =====================================
    //
    // BUSINESS RULE:
    //
    // Today's Followups page par sirf AAJ ka reminder
    // dikhna chahiye.
    //
    // Ek missed reminder (e.g. 17 Sep 6:00 PM) 18 Sep ko
    // SIRF Pending page ka item hai - Today ka nahi.
    //
    // Backend already isi rule par filter karta hai.
    // Ye client-side guard purane/galat data ke liye hai
    // taki aisa koi card Today par render hi na ho.
    // =====================================

    const isTodayCard =
        (item) => {

            if (!item) {
                return false;
            }

            const todayStart = new Date();
            todayStart.setUTCHours(0, 0, 0, 0);

            const tomorrowStart = new Date(todayStart);
            tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);

            const fallsToday =
                (value) => {

                    if (!value) {
                        return false;
                    }

                    const parsedDate = parseUtcDateTime(value);

                    if (!parsedDate) {
                        return false;
                    }

                    const time = parsedDate.getTime();

                    return (
                        time >= todayStart.getTime()
                        &&
                        time < tomorrowStart.getTime()
                    );
                };

            // Primary / display reminder of the card
            if (fallsToday(item.reminderTime)) {
                return true;
            }

            if (fallsToday(item.highestPriorityReminderTime)) {
                return true;
            }

            // Any reminder inside this lead's own history
            if (Array.isArray(item.pendingFollowups)) {

                return item.pendingFollowups.some(
                    (entry) =>
                        fallsToday(entry?.reminderTime)
                );
            }

            return false;
        };


    // =====================================
    // LOAD TODAY FOLLOWUPS
    // =====================================

    useEffect(() => {

        fetchReminders();

        let midnightTimer;

        const scheduleMidnightRefresh = () => {

            const now = new Date();

            const nextMidnight = new Date(now);
            nextMidnight.setUTCHours(24, 0, 0, 0);

            const delay = nextMidnight.getTime() - now.getTime();

            midnightTimer = setTimeout(async () => {

                console.log(
                    "===== MIDNIGHT: REFRESHING TODAY FOLLOWUPS ====="
                );

                await fetchReminders();

                // Schedule next midnight
                scheduleMidnightRefresh();

            }, delay);
        };

        scheduleMidnightRefresh();

        return () => {

            clearTimeout(
                midnightTimer
            );

        };

    }, []);


    // =====================================
    // FETCH
    // =====================================

    const fetchReminders = async () => {

        try {

            setLoading(true);
            setError("");


            const data =
                await todayReminders(role);


            console.log(
                "TODAY FOLLOWUPS DATA =",
                data
            );


            const list =
                Array.isArray(data)
                    ? data
                    : [];

            // Backend already returns ONE CARD PER LEAD with the business
            // rules applied: missed reminders are counted separately and
            // the next future reminder is selected as the primary reminder.
            // Do not regroup/re-sort here; doing it in React was causing an
            // old missed reminder to replace the actual next follow-up.
            //
            // Sirf ek safety filter: card ka koi bhi reminder AAJ ka hona
            // chahiye. Purane missed reminders Pending page ka kaam hain.
            const todayOnly =
                list.filter(isTodayCard);

            if (todayOnly.length !== list.length) {

                console.log(
                    "TODAY GUARD: non-today cards skipped =",
                    list.length - todayOnly.length
                );
            }

            setReminders(todayOnly);

        } catch (error) {

            console.error(
                "Error fetching today's followups:",
                error
            );


            setError(
                "Failed to load today's followups"
            );


        } finally {

            setLoading(false);

        }

    };


    // =====================================
    // TOGGLE PERSON
    // =====================================

    const togglePending =
        (personId) => {

            setExpandedPerson(
                (previous) =>
                    previous === personId
                        ? null
                        : personId
            );

        };


    // =====================================
    // COMPLETE REMINDER
    // =====================================

    const handleComplete =
        async (reminderId) => {

            try {

                await completeReminder(
                    reminderId
                );


                // Added by Srishti Nigam - 25 Nov 2026
                // Show success feedback using the global toast.
                showToast("Reminder Completed", "success");


                await fetchReminders();


            } catch (error) {

                console.error(
                    "Error completing reminder:",
                    error
                );


                // Added by Srishti Nigam - 25 Nov 2026
                // Show failure feedback using the global toast.
                showToast("Failed to complete reminder", "error");

            }

        };


    // =====================================
    // VIEW LEAD
    // =====================================

    const handleViewLead =
        (personId) => {

            if (!personId) {

                console.error(
                    "Person ID missing"
                );

                return;

            }


            const currentRole =
                localStorage.getItem(
                    "role"
                );


            if (
                currentRole ===
                "ADMIN"
            ) {

                navigate(
                    `/admin/lead/${personId}`
                );

                return;

            }


            if (
                // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
                isCounsellorRole(currentRole)
            ) {

                navigate(
                    `/COUNSELLOR/lead/${personId}`
                );

                return;

            }


            navigate(
                `/lead/${personId}`
            );

        };


    // =====================================
    // FORMAT REMINDER TIME
    // =====================================

    const formatReminderTime =
        (reminderTime) => {

            if (!reminderTime) {

                return "-";

            }


            const reminderDate = parseUtcDateTime(reminderTime);

            if (!reminderDate) {
                return "-";
            }

            const now = new Date();
            const diff = reminderDate.getTime() - now.getTime();


            // =================================
            // OVERDUE
            // =================================

            if (diff < 0) {

                const totalMinutes =
                    Math.floor(
                        Math.abs(diff)
                        /
                        (1000 * 60)
                    );


                const days =
                    Math.floor(
                        totalMinutes / 1440
                    );


                const hours =
                    Math.floor(
                        (totalMinutes % 1440)
                        /
                        60
                    );


                const minutes =
                    totalMinutes % 60;


                if (days > 0) {

                    return (
                        `Overdue by ${days} ` +
                        `Day${days > 1 ? "s" : ""}`
                    );

                }


                if (hours > 0) {

                    return (
                        `Overdue by ${hours} ` +
                        `Hour${hours > 1 ? "s" : ""}`
                    );

                }


                return (
                    `Overdue by ${minutes} ` +
                    `Minute${minutes !== 1 ? "s" : ""}`
                );

            }


            // =================================
            // TODAY UPCOMING
            // =================================

            return `Today • ${formatUtcDateTime(reminderTime, {
                hour: "2-digit",
                minute: "2-digit",
                day: undefined,
                month: undefined,
                year: undefined
            })}`;

        };


    // =====================================
    // GET MISSED/PENDING HISTORY FOR A LEAD
    // =====================================

    const getPendingList =
        (item) => {

            if (!Array.isArray(item?.pendingFollowups)) {
                return [];
            }

            // Backend sends only missed/overdue reminders here.
            // Keep the order supplied by the backend (oldest first).
            return item.pendingFollowups;
        };


    // =====================================
    // ICON
    // =====================================

    const getReminderIcon =
        (type) => {

            switch (type) {

                case "CALL":

                    return (
                        <FiPhone
                            size={16}
                        />
                    );


                case "EMAIL":

                    return (
                        <FiMail
                            size={16}
                        />
                    );


                case "SMS":

                    return (
                        <FiMessageSquare
                            size={16}
                        />
                    );


                default:

                    return (
                        <FiUser
                            size={16}
                        />
                    );

            }

        };


    // =====================================
    // LOADING
    // =====================================

    if (loading) {

        return (

            <div className="today-followup-page">

                <div className="followup-card-wrapper">

                    <div className="pending-loading">

                        <h2>
                            Loading Today's Followups...
                        </h2>

                    </div>

                </div>

            </div>

        );

    }


    // =====================================
    // ERROR
    // =====================================

    if (error) {

        return (

            <div className="today-followup-page">

                <div className="followup-card-wrapper">

                    <div className="pending-error">

                        <h2>
                            {error}
                        </h2>

                    </div>

                </div>

            </div>

        );

    }


    // =====================================
    // PAGE
    // =====================================

    return (

        <div className="today-followup-page">

            <div className="followup-card-wrapper">


                {/* ================================= */}
                {/* HEADER */}
                {/* ================================= */}

                <div className="card-header">

                    <div>

                        <PageTitle
                            title="Today's Followups"
                        />

                        <p className="pending-subtitle">

                            Followups scheduled
                            for today.

                        </p>

                    </div>


                    <button
                        type="button"
                        className="back-btn"
                        onClick={() =>
                            navigate(-1)
                        }
                    >

                        <FiArrowLeft
                            size={16}
                        />

                        Back

                    </button>

                </div>


                {/* ================================= */}
                {/* EMPTY */}
                {/* ================================= */}

                {reminders.length === 0 ? (

                    <div className="empty-state">

                        <h3>
                            No Followups Today
                        </h3>

                        <p>
                            There are no followups
                            scheduled for today.
                        </p>

                    </div>

                ) : (

                    /* =================================
                       TABLE
                    ================================= */

                    <div className="table-wrapper">

                        <table className="lead-table">

                            <thead>

                            <tr>

                                <th>
                                    Name
                                </th>

                                <th>
                                    Email
                                </th>

                                <th>
                                    Status
                                </th>

                                <th>
                                    Next Followup
                                </th>

                                <th>
                                    Pending
                                </th>

                                <th>
                                    Reminder Status
                                </th>

                                <th>
                                    View
                                </th>

                                <th>
                                    Action
                                </th>

                            </tr>

                            </thead>


                            <tbody>

                            {reminders.map(
                                (item) => {

                                    const reminderDate = item.reminderTime
                                        ? parseUtcDateTime(item.reminderTime)
                                        : null;

                                    const isOverdue =
                                        reminderDate != null &&
                                        reminderDate.getTime() < Date.now();

                                    const pendingList =
                                        getPendingList(
                                            item
                                        );


                                    const pendingCount =
                                        item.pendingCount
                                        ??
                                        pendingList.length;


                                    const isExpanded =
                                        expandedPerson
                                        ===
                                        item.personId;


                                    /*
                                     * IMPORTANT:
                                     *
                                     * The Fragment itself is
                                     * the direct child of map().
                                     *
                                     * Therefore the key MUST
                                     * be on Fragment, not on
                                     * the <tr>.
                                     */

                                    return (

                                        <Fragment
                                            key={
                                                item.personId
                                            }
                                        >

                                            {/* ================================= */}
                                            {/* MAIN ROW */}
                                            {/* ================================= */}

                                            <tr>

                                                {/* NAME */}

                                                <td>

                                                    <strong>

                                                        {[
                                                                item.firstName,
                                                                item.middleName,
                                                                item.lastName
                                                            ]
                                                                .filter(Boolean)
                                                                .join(" ")
                                                            ||
                                                            "-"
                                                        }

                                                    </strong>

                                                </td>


                                                {/* EMAIL */}

                                                <td>

                                                    {
                                                        item.email
                                                        ||
                                                        "-"
                                                    }

                                                </td>


                                                {/* LEAD STATUS */}

                                                <td>

                                                        <span
                                                            className="status-badge"
                                                        >

                                                            {
                                                                item.leadStatus
                                                                ||
                                                                "-"
                                                            }

                                                        </span>

                                                </td>


                                                {/* NEXT FOLLOWUP */}

                                                <td>

                                                    <strong
                                                        className={
                                                            isOverdue
                                                                ? "status-overdue"
                                                                : "status-upcoming"
                                                        }
                                                    >

                                                        {
                                                            formatReminderTime(
                                                                item.reminderTime
                                                            )
                                                        }

                                                    </strong>

                                                </td>


                                                {/* PENDING COUNT */}

                                                <td>

                                                    <button
                                                        type="button"
                                                        className="pending-count-btn"
                                                        onClick={() =>
                                                            togglePending(
                                                                item.personId
                                                            )
                                                        }
                                                    >

                                                            <span>
                                                                {
                                                                    pendingCount
                                                                }
                                                            </span>

                                                        <span>
                                                                Pending
                                                            </span>

                                                        {
                                                            isExpanded

                                                                ? (

                                                                    <FiChevronUp
                                                                        size={15}
                                                                    />

                                                                )

                                                                : (

                                                                    <FiChevronDown
                                                                        size={15}
                                                                    />

                                                                )
                                                        }

                                                    </button>

                                                </td>


                                                {/* REMINDER STATUS */}

                                                <td>

                                                        <span
                                                            className={
                                                                isOverdue
                                                                    ? "status-overdue"
                                                                    : "status-upcoming"
                                                            }
                                                        >

                                                            {
                                                                isOverdue
                                                                    ? "Overdue"
                                                                    : "Upcoming"
                                                            }

                                                        </span>

                                                </td>


                                                {/* VIEW LEAD */}

                                                <td>

                                                    <button
                                                        type="button"
                                                        className="secondary-btn view-lead-btn"
                                                        onClick={() =>
                                                            handleViewLead(
                                                                item.personId
                                                            )
                                                        }
                                                    >

                                                        <FiExternalLink
                                                            size={15}
                                                        />

                                                        View Lead

                                                    </button>

                                                </td>


                                                {/* COMPLETE NEXT FOLLOW-UP */}

                                                <td>

                                                    {item.reminderStatus === "MISSED" || item.completed ? (
                                                        <span className="status-overdue">
                                                                Missed
                                                            </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="primary-btn complete-btn"
                                                            onClick={() =>
                                                                handleComplete(
                                                                    item.reminderId
                                                                )
                                                            }
                                                        >
                                                            <FiCheck size={15} />
                                                            Complete
                                                        </button>
                                                    )}

                                                </td>

                                            </tr>


                                            {/* ================================= */}
                                            {/* EXPANDED FOLLOWUPS */}
                                            {/* ================================= */}

                                            {isExpanded && (

                                                <tr>

                                                    <td
                                                        colSpan="8"
                                                        className="pending-details-cell"
                                                    >

                                                        <div className="pending-followups-list">


                                                            {/* =================================
                                                                   TITLE
                                                                ================================= */}

                                                            <div className="pending-details-title">

                                                                <strong>

                                                                    {
                                                                        pendingCount
                                                                    }

                                                                    {" "}

                                                                    Followups for

                                                                    {" "}

                                                                    {[
                                                                            item.firstName,
                                                                            item.middleName,
                                                                            item.lastName
                                                                        ]
                                                                            .filter(Boolean)
                                                                            .join(" ")
                                                                        ||
                                                                        "-"
                                                                    }

                                                                </strong>

                                                            </div>


                                                            {/* =================================
                                                                   LIST
                                                                ================================= */}

                                                            {pendingList.length === 0 ? (

                                                                <div>

                                                                    No missed
                                                                    followups.

                                                                </div>

                                                            ) : (

                                                                pendingList.map(
                                                                    (
                                                                        followup,
                                                                        index
                                                                    ) => {

                                                                        const followupDate = followup.reminderTime
                                                                            ? parseUtcDateTime(followup.reminderTime)
                                                                            : null;

                                                                        const overdue =
                                                                            followupDate != null &&
                                                                            followupDate.getTime() < Date.now();
                                                                        return (

                                                                            <div
                                                                                className="pending-followup-item"
                                                                                key={
                                                                                    followup.reminderId
                                                                                }
                                                                            >


                                                                                {/* NUMBER */}

                                                                                <div>

                                                                                    <strong>

                                                                                        #
                                                                                        {
                                                                                            index + 1
                                                                                        }

                                                                                    </strong>

                                                                                </div>


                                                                                {/* TYPE */}

                                                                                <div className="pending-followup-type">

                                                                                        <span className="pending-type-icon">

                                                                                            {
                                                                                                getReminderIcon(
                                                                                                    followup.reminderType
                                                                                                )
                                                                                            }

                                                                                        </span>

                                                                                    <span>

                                                                                            {
                                                                                                followup.reminderType
                                                                                            }

                                                                                        </span>

                                                                                </div>


                                                                                {/* TIME */}

                                                                                <span
                                                                                    className={
                                                                                        overdue
                                                                                            ? "status-overdue"
                                                                                            : "status-upcoming"
                                                                                    }
                                                                                >

                                                                                        {
                                                                                            formatReminderTime(
                                                                                                followup.reminderTime
                                                                                            )
                                                                                        }

                                                                                    </span>


                                                                                {/* VIEW */}

                                                                                <button
                                                                                    type="button"
                                                                                    className="secondary-btn view-lead-btn"
                                                                                    onClick={() =>
                                                                                        handleViewLead(
                                                                                            item.personId
                                                                                        )
                                                                                    }
                                                                                >

                                                                                    <FiExternalLink
                                                                                        size={15}
                                                                                    />

                                                                                    View Lead

                                                                                </button>


                                                                                {/* MISSED STATUS */}

                                                                                <span className="status-overdue">
                                                                                        {followup.reminderStatus || "MISSED"}
                                                                                    </span>

                                                                            </div>

                                                                        );

                                                                    }
                                                                )

                                                            )}

                                                        </div>

                                                    </td>

                                                </tr>

                                            )}

                                        </Fragment>

                                    );

                                }
                            )}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>

    );

}


export default TodayFollowupsPage;
