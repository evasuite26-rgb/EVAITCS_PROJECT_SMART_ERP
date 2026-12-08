import { useEffect, useMemo, useState } from "react";
import LeadTable from "../components/LeadTable";
import { getMyLeads } from "../services/leadService";
import FollowupModal from "../components/FollowupModal";
import { createFollowup } from "../services/followupService";
import { completeReminder } from "../services/reminderService";
import { useToast } from "../../shared/components/ToastContext";
import api from "../../api/axios";
import "../styles/lead.css";
import { parseUtcDateTime } from "../../shared/utils/formatDate";
function MyLeadsPage() {
    // Added by Shweta - 2026-11-02
const getUtcDateBoundary = (dateValue, endOfDay = false) => {
    if (!dateValue) return null;

    const date = new Date(
        `${dateValue}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`
    );

    return Number.isNaN(date.getTime()) ? null : date;
};

const getCreatedAtDate = (value) => {
    return parseUtcDateTime(value);
};

const getUtcDefaultDate = (daysOffset = 0, endOfDay = false) => {
    const date = new Date();

    date.setUTCDate(date.getUTCDate() + daysOffset);

    if (endOfDay) {
        date.setUTCHours(23, 59, 59, 999);
    } else {
        date.setUTCHours(0, 0, 0, 0);
    }

    return date.toISOString().slice(0, 10);
};
    const { showToast } = useToast();

    // =====================================
    // FOLLOWUP MODAL STATE
    // =====================================

    const [openFollowup, setOpenFollowup] = useState(false);
    const [selectedLead, setSelectedLead] = useState(null);
    const [selectedLeadReminders, setSelectedLeadReminders] = useState([]);

    // =====================================
    // STATE
    // =====================================

    const [leads, setLeads] = useState([]);
    const [filteredLeads, setFilteredLeads] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // =====================================
    // DEFAULT DATE RANGE
    // LAST 7 DAYS
    // =====================================

const getDefaultFromDate = () => getUtcDefaultDate(-7);

const getDefaultToDate = () => getUtcDefaultDate(0);
    // =====================================
    // FILTER STATE
    // =====================================

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");

    // Default filter = last 7 days
    const [fromDate, setFromDate] = useState(
        getDefaultFromDate()
    );

    const [toDate, setToDate] = useState(
        getDefaultToDate()
    );

    // =====================================
    // SEARCH PANEL STATE
    // =====================================

    const [showSearch, setShowSearch] = useState(false);

    // =====================================
    // LEAD SECTION EXPAND / COLLAPSE STATE
    // =====================================

    const [expandedSections, setExpandedSections] = useState({
        newLeads: true,
        followUp: false,
        interested: false,
        converted: false,
        notInterested: false
    });

    // =====================================
    // LOAD MY LEADS
    // =====================================

    useEffect(() => {
        fetchMyLeads();
    }, []);

    // =====================================
    // ADD FOLLOWUP
    // =====================================

    const handleAddFollowup = async (lead) => {
        setSelectedLead(lead);
        setOpenFollowup(true);

        try {
            const response = await api.get(
                `/api/reminders/lead/${lead.personId}`
            );

            setSelectedLeadReminders(
                Array.isArray(response.data)
                    ? response.data
                    : []
            );
        } catch (error) {
            console.error(
                "Failed to load lead reminders:",
                error
            );

            setSelectedLeadReminders([]);
        }
    };

    // =====================================
    // FETCH MY LEADS
    // =====================================

    const fetchMyLeads = async () => {
        setLoading(true);
        setError("");

        const start = performance.now();

        try {
            const data = await getMyLeads();

            const end = performance.now();

            console.log(
                `getMyLeads API time: ${(
                    end - start
                ).toFixed(0)} ms`
            );

            const result = Array.isArray(data)
                ? data
                : [];

            console.log(
                "My Leads count:",
                result.length
            );

            setLeads(result);

            
            // =====================================
            // DEFAULT VIEW = LAST 7 DAYS
            // =====================================

         // Added by Shweta - 2026-11-02
const defaultFromDate = getUtcDateBoundary(
    getUtcDefaultDate(-7)
);

const defaultToDate = getUtcDateBoundary(
    getUtcDefaultDate(0),
    true
);

const lastWeekLeads = result.filter((lead) => {
    const createdDate = getCreatedAtDate(lead.createdAt);

    return (
        createdDate &&
        createdDate >= defaultFromDate &&
        createdDate <= defaultToDate
    );
});

lastWeekLeads.sort((a, b) => {
    const dateA = getCreatedAtDate(a.createdAt)?.getTime() ?? 0;
    const dateB = getCreatedAtDate(b.createdAt)?.getTime() ?? 0;

    return dateB - dateA;
});

setFilteredLeads(lastWeekLeads);

        } catch (err) {
            console.error(
                "Failed to load my leads:",
                err
            );

            setLeads([]);
            setFilteredLeads([]);

            setError(
                "Failed to load My Leads"
            );
        } finally {
            setLoading(false);
        }
    };

    // =====================================
    // GET SEARCHABLE VALUE
    // =====================================

    const getLeadSearchText = (lead) => {
        const person = lead.person || {};

        const firstName =
            lead.firstName ||
            person.firstName ||
            "";

        const middleName =
            lead.middleName ||
            person.middleName ||
            "";

        const lastName =
            lead.lastName ||
            person.lastName ||
            "";

        const email =
            lead.email ||
            person.email ||
            "";

        const phone =
            lead.phone ||
            person.phone ||
            "";

        const status =
            lead.leadStatus ||
            lead.status ||
            "";

        const priority =
            lead.leadPriority ||
            lead.priority ||
            "";

        return [
            firstName,
            middleName,
            lastName,
            email,
            phone,
            status,
            priority,
            lead.candidateId,
            lead.leadId
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
    };

    // =====================================
    // GET LEAD STATUS
    // =====================================

    const getLeadStatus = (lead) =>
        String(
            lead.leadStatus ||
            lead.status ||
            ""
        ).toUpperCase();

    // =====================================
    // FILTER LEADS
    // =====================================

    const filterLeads = () => {
        const keyword =
            search
                .trim()
                .toLowerCase();

        let updatedLeads = [...leads];

        // =====================================
        // SEARCH
        // =====================================

        if (keyword) {
            updatedLeads =
                updatedLeads.filter(
                    (lead) =>
                        getLeadSearchText(
                            lead
                        ).includes(keyword)
                );
        }

        // =====================================
        // STATUS
        // =====================================

        if (statusFilter) {
            updatedLeads =
                updatedLeads.filter(
                    (lead) => {
                        const status =
                            lead.leadStatus ||
                            lead.status ||
                            "";

                        return (
                            status ===
                            statusFilter
                        );
                    }
                );
        }

        // =====================================
        // PRIORITY
        // =====================================

        if (priorityFilter) {
            updatedLeads =
                updatedLeads.filter(
                    (lead) => {
                        const priority =
                            lead.leadPriority ||
                            lead.priority ||
                            "";

                        return (
                            priority ===
                            priorityFilter
                        );
                    }
                );
        }

        // =====================================
        // FROM DATE
        // =====================================

 // Added by Shweta - 2026-11-02
if (fromDate) {
    const startDate = getUtcDateBoundary(fromDate);

    updatedLeads = updatedLeads.filter((lead) => {
        const createdDate = getCreatedAtDate(lead.createdAt);

        return createdDate && startDate && createdDate >= startDate;
    });
}

        // =====================================
        // TO DATE
        // =====================================

       // Added by Shweta - 2026-11-02
if (toDate) {
    const endDate = getUtcDateBoundary(toDate, true);

    updatedLeads = updatedLeads.filter((lead) => {
        const createdDate = getCreatedAtDate(lead.createdAt);

        return createdDate && endDate && createdDate <= endDate;
    });
}

        // =====================================
        // SORT NEWEST FIRST
        // =====================================

  
updatedLeads.sort((a, b) => {
    const dateA = getCreatedAtDate(a.createdAt)?.getTime() ?? 0;
    const dateB = getCreatedAtDate(b.createdAt)?.getTime() ?? 0;

    return dateB - dateA;
});

        setFilteredLeads(
            updatedLeads
        );
    };

    // =====================================
    // RESET FILTERS
    // DEFAULT = LAST 7 DAYS
    // =====================================

    const resetFilters = () => {
        setSearch("");
        setStatusFilter("");
        setPriorityFilter("");

      // Added by Shweta - 2026-11-02
const defaultFromDate = getUtcDateBoundary(
    getUtcDefaultDate(-7)
);

const defaultToDate = getUtcDateBoundary(
    getUtcDefaultDate(0),
    true
);

const fromDateString = getUtcDefaultDate(-7);
const toDateString = getUtcDefaultDate(0);

setFromDate(fromDateString);
setToDate(toDateString);

const lastWeekLeads = leads.filter((lead) => {
    const createdDate = getCreatedAtDate(lead.createdAt);

    return (
        createdDate &&
        createdDate >= defaultFromDate &&
        createdDate <= defaultToDate
    );
});

lastWeekLeads.sort((a, b) => {
    const dateA = getCreatedAtDate(a.createdAt)?.getTime() ?? 0;
    const dateB = getCreatedAtDate(b.createdAt)?.getTime() ?? 0;

    return dateB - dateA;
});

setFilteredLeads(lastWeekLeads);
    };

    // =====================================
    // TOGGLE LEAD SECTION
    // =====================================

    const toggleSection = (section) => {
        setExpandedSections(
            (prev) => ({
                ...prev,
                [section]:
                    !prev[section]
            })
        );
    };

    // =====================================
    // GROUP LEADS BY STATUS
    // =====================================

    const groupedLeads = useMemo(() => {
        const groups = {
            newLeads: [],
            followUpLeads: [],
            interestedLeads: [],
            convertedLeads: [],
            notInterestedLeads: []
        };

        filteredLeads.forEach(
            (lead) => {
                const status =
                    getLeadStatus(
                        lead
                    );

                if (
                    status === "NEW"
                ) {
                    groups.newLeads.push(
                        lead
                    );
                }
                else if (
                    [
                        "NO_RESPONSE",
                        "CALLBACK_REQUESTED",
                        "CALLBACK",
                        "EMAIL_SENT",
                        "CONTACTED"

                    ].includes(status)
                ) {
                    groups.followUpLeads.push(
                        lead
                    );
                }

                else if (
                    status ===
                    "INTERESTED"
                ) {
                    groups.interestedLeads.push(
                        lead
                    );
                }

                else if (
                    status ===
                    "CONVERTED"
                ) {
                    groups.convertedLeads.push(
                        lead
                    );
                }

                else if (
                    status ===
                    "NOT_INTERESTED"
                ) {
                    groups.notInterestedLeads.push(
                        lead
                    );
                }
            }
        );

        return groups;
    }, [filteredLeads]);

    const {
        newLeads,
        followUpLeads,
        interestedLeads,
        convertedLeads,
        notInterestedLeads
    } = groupedLeads;

    // =====================================
    // CLOSE FOLLOWUP MODAL
    // =====================================

    const handleCloseFollowup = () => {
        setOpenFollowup(false);
        setSelectedLead(null);
        setSelectedLeadReminders([]);
    };

    // =====================================
    // PAGE HEADER
    // =====================================

    const pageHeader = (
        <div
            className="page-header"
            style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "flex-start",
                width: "100%"
            }}
        >
            {/* LEFT */}

            <h1
                style={{
                    margin: 0,
                    padding: 0,
                    textAlign: "left",
                    fontSize: "36px",
                    fontWeight: "700"
                }}
            >
                My Leads
            </h1>

            {/* RIGHT */}

            <button
                type="button"
                className="search-candidate-btn"
                style={{
                    marginLeft: "auto"
                }}
                onClick={() =>
                    setShowSearch(
                        (prev) =>
                            !prev
                    )
                }
            >
                {showSearch
                    ? "Close Search"
                    : "Search Candidate"}
            </button>
        </div>
    );

    // =====================================
    // LOADING
    // =====================================

    if (loading) {
        return (
            <div className="my-leads-page">

                {pageHeader}

                <div className="empty-state">
                    Loading My Leads...
                </div>

            </div>
        );
    }

    // =====================================
    // ERROR
    // =====================================

    if (error) {
        return (
            <div className="my-leads-page">

                {pageHeader}

                <div className="empty-state">

                    <h3>
                        {error}
                    </h3>

                    <button
                        type="button"
                        className="primary-btn"
                        onClick={
                            fetchMyLeads
                        }
                    >
                        Retry
                    </button>

                </div>

            </div>
        );
    }

    // =====================================
    // UI
    // =====================================

    return (
        <div className="my-leads-page">

            {/* =====================================
                PAGE HEADER
            ===================================== */}

            {pageHeader}

            {/* =====================================
                SEARCH / FILTER PANEL
            ===================================== */}

            {showSearch && (
                <div className="lead-filters">

                    {/* SEARCH */}

                    <input
                        type="text"
                        placeholder="Search by Name, Email, Phone or Status"
                        value={search}
                        onChange={(e) =>
                            setSearch(
                                e.target.value
                            )
                        }
                    />

                    {/* STATUS */}

                    <select
                        value={
                            statusFilter
                        }
                        onChange={(e) =>
                            setStatusFilter(
                                e.target.value
                            )
                        }
                    >

                            <option value="">
                                All Status
                            </option>

                            <option
                                value="NEW"
                                style={{ color: "#00897B", fontWeight: "600" }}
                            >
                                NEW
                            </option>

                            <option
                                value="CONTACTED"
                                style={{ color: "#1565C0", fontWeight: "600" }}
                            >
                                CONTACTED
                            </option>

                            <option
                                value="INTERESTED"
                                style={{ color: "#F57C00", fontWeight: "600" }}
                            >
                                INTERESTED
                            </option>

                            <option
                                value="CALLBACK"
                                style={{ color: "#8E24AA", fontWeight: "600" }}
                            >
                                CALLBACK
                            </option>

                            <option
                                value="NO_RESPONSE"
                                style={{ color: "#6D4C41", fontWeight: "600" }}
                            >
                                NO RESPONSE
                            </option>

                            <option
                                value="NOT_INTERESTED"
                                style={{ color: "#D32F2F", fontWeight: "600" }}
                            >
                                NOT_INTERESTED
                            </option>

                            <option
                                value="CONVERTED"
                                style={{ color: "#2E7D32", fontWeight: "600" }}
                            >
                                CONVERTED
                            </option>
                        </select>

                    {/* PRIORITY */}

                    <select
                        value={
                            priorityFilter
                        }
                        onChange={(e) =>
                            setPriorityFilter(
                                e.target.value
                            )
                        }
                    >
                        <option value="">
                            All Priority
                        </option>

                        <option value="HOT">
                            HOT
                        </option>

                        <option value="WARM">
                            WARM
                        </option>

                        <option value="COLD">
                            COLD
                        </option>

                    </select>

                    {/* FROM DATE */}

                    <input
                        type="date"
                        value={fromDate}
                        onChange={(e) =>
                            setFromDate(
                                e.target.value
                            )
                        }
                    />

                    {/* TO DATE */}

                    <input
                        type="date"
                        value={toDate}
                        onChange={(e) =>
                            setToDate(
                                e.target.value
                            )
                        }
                    />

                    {/* SEARCH BUTTON */}

                    <button
                        type="button"
                        className="primary-btn"
                        onClick={
                            filterLeads
                        }
                    >
                        Search
                    </button>

                    {/* RESET */}

                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={
                            resetFilters
                        }
                    >
                        Reset
                    </button>

                </div>
            )}

            {/* =====================================
                RESULT COUNT
            ===================================== */}

            <p className="result-count">
                Total Results:{" "}
                {filteredLeads.length}
            </p>

            {/* =====================================
                TABLE
            ===================================== */}

            {filteredLeads.length === 0 ? (
                <div className="empty-state">

                    <h3>
                        No Leads Found
                    </h3>

                    <p>
                        You currently have no active
                        leads matching the selected
                        filters.
                    </p>

                </div>
            ) : (
                <div className="lead-sections">

                    {/* =====================================
                        NEW LEADS
                    ===================================== */}

                    <div className="lead-section">

                        <button
                            type="button"
                            className="lead-section-header"
                            onClick={() =>
                                toggleSection(
                                    "newLeads"
                                )
                            }
                        >
                            <span>
                                {expandedSections.newLeads
                                    ? "▼"
                                    : "▶"}
                            </span>

                            <span>
                                New Leads (
                                {
                                    newLeads.length
                                }
                                )
                            </span>

                        </button>

                        {expandedSections.newLeads && (
                            <div className="lead-section-content">

                                {newLeads.length > 0 ? (
                                    <LeadTable
                                        leads={
                                            newLeads
                                        }
                                        onAddFollowup={
                                            handleAddFollowup
                                        }
                                    />
                                ) : (
                                    <div className="section-empty">
                                        No New Leads
                                    </div>
                                )}

                            </div>
                        )}

                    </div>

                    {/* =====================================
                        FOLLOW UP
                    ===================================== */}

                    <div className="lead-section">

                        <button
                            type="button"
                            className="lead-section-header"
                            onClick={() =>
                                toggleSection(
                                    "followUp"
                                )
                            }
                        >
                            <span>
                                {expandedSections.followUp
                                    ? "▼"
                                    : "▶"}
                            </span>

                            <span>
                                Follow Up (
                                {
                                    followUpLeads.length
                                }
                                )
                            </span>

                        </button>

                        {expandedSections.followUp && (
                            <div className="lead-section-content">

                                {followUpLeads.length > 0 ? (
                                    <LeadTable
                                        leads={
                                            followUpLeads
                                        }
                                        onAddFollowup={
                                            handleAddFollowup
                                        }
                                    />
                                ) : (
                                    <div className="section-empty">
                                        No Follow Up Leads
                                    </div>
                                )}

                            </div>
                        )}

                    </div>

                    {/* =====================================
                        INTERESTED
                    ===================================== */}

                    <div className="lead-section">

                        <button
                            type="button"
                            className="lead-section-header"
                            onClick={() =>
                                toggleSection(
                                    "interested"
                                )
                            }
                        >
                            <span>
                                {expandedSections.interested
                                    ? "▼"
                                    : "▶"}
                            </span>

                            <span>
                                Interested (
                                {
                                    interestedLeads.length
                                }
                                )
                            </span>

                        </button>

                        {expandedSections.interested && (
                            <div className="lead-section-content">

                                {interestedLeads.length > 0 ? (
                                    <LeadTable
                                        leads={
                                            interestedLeads
                                        }
                                        onAddFollowup={
                                            handleAddFollowup
                                        }
                                    />
                                ) : (
                                    <div className="section-empty">
                                        No Interested Leads
                                    </div>
                                )}

                            </div>
                        )}

                    </div>

                    {/* =====================================
                        CONVERTED
                    ===================================== */}

                    <div className="lead-section">

                        <button
                            type="button"
                            className="lead-section-header"
                            onClick={() =>
                                toggleSection(
                                    "converted"
                                )
                            }
                        >
                            <span>
                                {expandedSections.converted
                                    ? "▼"
                                    : "▶"}
                            </span>

                            <span>
                                Converted (
                                {
                                    convertedLeads.length
                                }
                                )
                            </span>

                        </button>

                        {expandedSections.converted && (
                            <div className="lead-section-content">

                                {convertedLeads.length > 0 ? (
                                    <LeadTable
                                        leads={
                                            convertedLeads
                                        }
                                        onAddFollowup={
                                            handleAddFollowup
                                        }
                                    />
                                ) : (
                                    <div className="section-empty">
                                        No Converted Leads
                                    </div>
                                )}

                            </div>
                        )}

                    </div>

                    {/* =====================================
                        NOT INTERESTED
                    ===================================== */}

                    <div className="lead-section">

                        <button
                            type="button"
                            className="lead-section-header"
                            onClick={() =>
                                toggleSection(
                                    "notInterested"
                                )
                            }
                        >
                            <span>
                                {expandedSections.notInterested
                                    ? "▼"
                                    : "▶"}
                            </span>

                            <span>
                                Not Interested (
                                {
                                    notInterestedLeads.length
                                }
                                )
                            </span>

                        </button>

                        {expandedSections.notInterested && (
                            <div className="lead-section-content">

                                {notInterestedLeads.length > 0 ? (
                                    <LeadTable
                                        leads={
                                            notInterestedLeads
                                        }
                                        onAddFollowup={
                                            handleAddFollowup
                                        }
                                    />
                                ) : (
                                    <div className="section-empty">
                                        No Not Interested Leads
                                    </div>
                                )}

                            </div>
                        )}

                    </div>

                </div>
            )}

            {/* =====================================
                FOLLOWUP MODAL
            ===================================== */}

            {openFollowup &&
                selectedLead && (

                    <FollowupModal
                        onClose={
                            handleCloseFollowup
                        }

                        onSubmit={
                            async (
                                followupData
                            ) => {

                                try {

                                    const payload = {
                                        personId:
                                            Number(
                                                selectedLead.personId
                                            ),

                                        employeePersonId:
                                            Number(
                                                localStorage.getItem(
                                                    "personId"
                                                )
                                            ),

                                        followupType:
                                        followupData.actionType,

                                        actionResult:
                                        followupData.actionResult,

                                        remarks:
                                        followupData.note,

                                        callbackScheduledAt:
                                            followupData.actionResult ===
                                            "CALLBACK_REQUESTED"
                                                ? followupData.callbackScheduledAt
                                                : null,

                                        nextFollowupAt:
                                            followupData.actionResult ===
                                            "SMS_REPLIED"
                                                ? followupData.nextFollowupAt
                                                : null
                                    };

                                    // =====================================
                                    // CREATE FOLLOWUP
                                    // =====================================

                                    await createFollowup(
                                        payload
                                    );

                                    // =====================================
                                    // COMPLETE EXISTING REMINDERS
                                    // =====================================

                                    const openReminders =
                                        selectedLeadReminders.filter(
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

                                    // =====================================
                                    // SUCCESS
                                    // =====================================

                                    showToast(
                                        "Followup Added Successfully",
                                        "success"
                                    );

                                    // =====================================
                                    // CLOSE MODAL
                                    // =====================================

                                    setOpenFollowup(
                                        false
                                    );

                                    setSelectedLead(
                                        null
                                    );

                                    setSelectedLeadReminders(
                                        []
                                    );

                                    // =====================================
                                    // REFRESH MY LEADS
                                    // =====================================

                                    await fetchMyLeads();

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
                            }
                        }
                    />

                )}

        </div>
    );
}

export default MyLeadsPage;

