import { useEffect, useState } from "react";
import LeadTable from "../components/LeadTable";
import { getMyLeads } from "../services/leadService";
import FollowupModal from "../components/FollowupModal";
import { createFollowup } from "../services/followupService";
import { completeReminder } from "../services/reminderService";
import { useToast } from "../../shared/components/ToastContext";
import api from "../../api/axios";
import "../styles/lead.css";

function MyLeadsPage() {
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
    // FILTER STATE
    // =====================================

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");

    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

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
        notInterested: false,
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

        try {
            const data = await getMyLeads();

            console.log("========== MY LEADS ==========");

            console.log(
                "Total My Leads:",
                Array.isArray(data)
                    ? data.length
                    : 0
            );

            console.log(
                "My Leads:",
                data
            );

            const result = Array.isArray(data)
                ? data
                : [];

            setLeads(result);
            setFilteredLeads(result);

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
                        getLeadSearchText(lead)
                            .includes(keyword)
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
                            status === statusFilter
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
                            priority === priorityFilter
                        );
                    }
                );
        }

        // =====================================
        // FROM DATE
        // =====================================

        if (fromDate) {
            const startDate =
                new Date(
                    `${fromDate}T00:00:00`
                );

            updatedLeads =
                updatedLeads.filter(
                    (lead) => {
                        if (!lead.createdAt) {
                            return false;
                        }

                        const createdDate =
                            new Date(
                                lead.createdAt
                            );

                        return (
                            createdDate >=
                            startDate
                        );
                    }
                );
        }

        // =====================================
        // TO DATE
        // =====================================

        if (toDate) {
            const endDate =
                new Date(
                    `${toDate}T23:59:59.999`
                );

            updatedLeads =
                updatedLeads.filter(
                    (lead) => {
                        if (!lead.createdAt) {
                            return false;
                        }

                        const createdDate =
                            new Date(
                                lead.createdAt
                            );

                        return (
                            createdDate <=
                            endDate
                        );
                    }
                );
        }

        // =====================================
        // SORT NEWEST FIRST
        // =====================================

        updatedLeads.sort(
            (a, b) => {
                const dateA =
                    new Date(
                        a.createdAt || 0
                    );

                const dateB =
                    new Date(
                        b.createdAt || 0
                    );

                return dateB - dateA;
            }
        );

        setFilteredLeads(
            updatedLeads
        );
    };

    // =====================================
    // RESET FILTERS
    // =====================================

    const resetFilters = () => {
        setSearch("");
        setStatusFilter("");
        setPriorityFilter("");
        setFromDate("");
        setToDate("");

        const sortedLeads =
            [...leads].sort(
                (a, b) =>
                    new Date(
                        b.createdAt || 0
                    ) -
                    new Date(
                        a.createdAt || 0
                    )
            );

        setFilteredLeads(
            sortedLeads
        );
    };

    // =====================================
// TOGGLE LEAD SECTION
// =====================================

    const toggleSection = (section) => {
        setExpandedSections((prev) => ({
            ...prev,
            [section]: !prev[section],
        }));
    };
// =====================================
// GROUP LEADS BY STATUS
// =====================================

    const newLeads = filteredLeads.filter(
        (lead) =>
            getLeadStatus(lead) === "NEW"
    );

    const followUpLeads = filteredLeads.filter(
        (lead) =>
            [
                "NO_RESPONSE",
                "CALLBACK_REQUESTED",
                "CALLBACK",
                "EMAIL_SENT",
                "CONTACTED",
            ].includes(getLeadStatus(lead))
    );

    const interestedLeads = filteredLeads.filter(
        (lead) =>
            getLeadStatus(lead) === "INTERESTED"
    );

    const convertedLeads = filteredLeads.filter(
        (lead) =>
            getLeadStatus(lead) === "CONVERTED"
    );

    const notInterestedLeads = filteredLeads.filter(
        (lead) =>
            getLeadStatus(lead) === "NOT_INTERESTED"
    );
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
                    setShowSearch((prev) => !prev)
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
                        onClick={fetchMyLeads}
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
                        value={statusFilter}
                        onChange={(e) =>
                            setStatusFilter(
                                e.target.value
                            )
                        }
                    >
                        <option value="">
                            All Status
                        </option>

                        <option value="NEW">
                            NEW
                        </option>

                        <option value="CONTACTED">
                            CONTACTED
                        </option>

                        <option value="INTERESTED">
                            INTERESTED
                        </option>

                        <option value="CALLBACK">
                            CALLBACK
                        </option>

                        <option value="NO_RESPONSE">
                            NO RESPONSE
                        </option>

                        <option value="NOT_INTERESTED">
                            NOT_INTERESTED
                        </option>

                        <option value="CONVERTED">
                            CONVERTED
                        </option>


                    </select>

                    {/* PRIORITY */}

                    <select
                        value={priorityFilter}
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
                        onClick={filterLeads}
                    >
                        Search
                    </button>

                    {/* RESET */}

                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={resetFilters}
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
                    <h3>No Leads Found</h3>
                    <p>
                        You currently have no active
                        leads matching the selected filters.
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
                                toggleSection("newLeads")
                            }
                        >
                <span>
                    {expandedSections.newLeads
                        ? "▼"
                        : "▶"}
                </span>

                            <span>
                    New Leads ({newLeads.length})
                </span>
                        </button>

                        {expandedSections.newLeads && (
                            <div className="lead-section-content">
                                {newLeads.length > 0 ? (
                                    <LeadTable
                                        leads={newLeads}
                                        onAddFollowup={handleAddFollowup}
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
                                toggleSection("followUp")
                            }
                        >
                <span>
                    {expandedSections.followUp
                        ? "▼"
                        : "▶"}
                </span>

                            <span>
                    Follow Up ({followUpLeads.length})
                </span>
                        </button>

                        {expandedSections.followUp && (
                            <div className="lead-section-content">
                                {followUpLeads.length > 0 ? (
                                    <LeadTable
                                        leads={followUpLeads}
                                        onAddFollowup={handleAddFollowup}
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
                                toggleSection("interested")
                            }
                        >
                <span>
                    {expandedSections.interested
                        ? "▼"
                        : "▶"}
                </span>

                            <span>
                    Interested ({interestedLeads.length})
                </span>
                        </button>

                        {expandedSections.interested && (
                            <div className="lead-section-content">
                                {interestedLeads.length > 0 ? (
                                    <LeadTable
                                        leads={interestedLeads}
                                        onAddFollowup={handleAddFollowup}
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
                                toggleSection("converted")
                            }
                        >
                <span>
                    {expandedSections.converted
                        ? "▼"
                        : "▶"}
                </span>

                            <span>
                    Converted ({convertedLeads.length})
                </span>
                        </button>

                        {expandedSections.converted && (
                            <div className="lead-section-content">
                                {convertedLeads.length > 0 ? (
                                    <LeadTable
                                        leads={convertedLeads}
                                        onAddFollowup={handleAddFollowup}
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
                                toggleSection("notInterested")
                            }
                        >
                <span>
                    {expandedSections.notInterested
                        ? "▼"
                        : "▶"}
                </span>

                            <span>
                    Not Interested ({notInterestedLeads.length})
                </span>
                        </button>

                        {expandedSections.notInterested && (
                            <div className="lead-section-content">
                                {notInterestedLeads.length > 0 ? (
                                    <LeadTable
                                        leads={notInterestedLeads}
                                        onAddFollowup={handleAddFollowup}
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
                            async (followupData) => {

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