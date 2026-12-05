import React,{useEffect,useState}from"react";
import{FiCheck,FiChevronDown,FiChevronUp,FiExternalLink,FiMail,FiPhone,FiMessageSquare,FiUser,FiRefreshCw,FiArrowLeft}from"react-icons/fi";
import{useNavigate}from"react-router-dom";
import PageTitle from"../../shared/components/PageTitle";
import{getPendingFollowups,completeReminder}from"../services/reminderService";

import"../styles/notification.css";
import {
    parseUtcDateTime,
    formatUtcDateTime, formatPhoneNumber
} from "../../shared/utils/formatDate";
// Added by Srishti Nigam - 24 Nov 2026 - isCounsellorRole helper (COUNSELLOR_TEAM_LEAD)
import { isCounsellorRole } from "../../shared/utils/constants";

function PendingFollowupsPage(){
    const navigate=useNavigate();
    const[reminders,setReminders]=useState([]);
    const[loading,setLoading]=useState(true);
    const[refreshing,setRefreshing]=useState(false);
    const[completingId,setCompletingId]=useState(null);
    const[expandedPerson,setExpandedPerson]=useState(null);
    const role=localStorage.getItem("role");

    const loadPendingFollowups=async(background=false)=>{
        try{
            if(background)setRefreshing(true);
            else setLoading(true);
            const data=await getPendingFollowups();
            setReminders(Array.isArray(data)?data:[]);
        }catch(error){
            console.error("Failed to load pending followups:",error);
        }finally{
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(()=>{
        loadPendingFollowups(false);
    },[]);

    useEffect(()=>{
        const interval=setInterval(()=>{
            loadPendingFollowups(true);
        },30000);
        return()=>clearInterval(interval);
    },[]);

    const getFullName=(person)=>{
        return[person?.firstName,person?.middleName,person?.lastName].filter(Boolean).join(" ").trim()||"Unknown Lead";
    };

    const getReminderIcon=(reminderType)=>{
        switch(reminderType?.toUpperCase()){
            case"CALL":return<FiPhone size={15}/>;
            case"EMAIL":return<FiMail size={15}/>;
            case"SMS":return<FiMessageSquare size={15}/>;
            default:return<FiUser size={15}/>;
        }
    };


const formatReminderTime = (dateTime) => {
    if (!dateTime) return "-";

    return formatUtcDateTime(dateTime);
};


const isOverdue = (dateTime) => {
    if (!dateTime) return false;

    const reminderTime = parseUtcDateTime(dateTime);

    if (!reminderTime) return false;

    return reminderTime.getTime() < Date.now();
};

    const togglePerson=(personId)=>{
        setExpandedPerson(current=>current===personId?null:personId);
    };

    const handleViewLead=(personId)=>{
        if(!personId)return;
        if(role==="ADMIN"){
            navigate(`/admin/lead/${personId}`);
            return;
        }
        // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD has same access as COUNSELLOR
        if(isCounsellorRole(role)){
            navigate(`/COUNSELLOR/lead/${personId}`);
            return;
        }
        navigate(`/lead/${personId}`);
    };

    const handleComplete=async(reminderId)=>{
        if(!reminderId)return;
        try{
            setCompletingId(reminderId);
            await completeReminder(reminderId);
            await loadPendingFollowups(true);
            setExpandedPerson(null);
        }catch(error){
            console.error("Failed to complete reminder:",error);
            alert("Failed to complete reminder.");
        }finally{
            setCompletingId(null);
        }
    };

    if(loading){
        return(
            <div className="notifications-page">
                <div className="notifications-card-wrapper">
                    <div className="empty-state">
                        <h3>Loading Pending Followups...</h3>
                    </div>
                </div>
            </div>
        );
    }

    return(
        <div className="notifications-page">
            <div className="notifications-card-wrapper">
                <div className="card-header">
                    <div>
                        <PageTitle title="Pending Followups"/>
                        <p className="subtitle-text">Previous-day missed followups that require attention. Auto-retry continues from the scheduled next followup.</p>
                    </div>
                    <div className="header-actions">
                        <button type="button" className="refresh-btn" onClick={()=>loadPendingFollowups(true)} disabled={refreshing}>
                            <FiRefreshCw size={16}/>
                            {refreshing?"Refreshing...":"Refresh"}
                        </button>
                        <button type="button" className="back-btn" onClick={()=>navigate(-1)}>
                            <FiArrowLeft size={17}/>
                            Back
                        </button>
                    </div>
                </div>

                {reminders.length===0?(
                    <div className="empty-card">
                        <h3>✅ No Pending Followups</h3>
                        <p>Great! There are no pending or overdue followups.</p>
                    </div>
                ):(
                    <div className="table-wrapper">
                        <table className="lead-table">
                            <thead>
                            <tr>
                                <th>Name</th>
                                <th>Phone</th>
                                <th>Email</th>
                                <th>Next Followup</th>
                                <th>Pending</th>
                                <th>Status</th>
                                <th>View</th>
                                <th>Action</th>
                            </tr>
                            </thead>
                            <tbody>
                            {reminders.map(person=>{
                                const pendingFollowups=Array.isArray(person.pendingFollowups)?person.pendingFollowups:[];
                                const pendingCount=person.pendingCount??pendingFollowups.length??0;
                                const expanded=expandedPerson===person.personId;
                                const nextFollowupTime=person.nextFollowupAt||person.highestPriorityReminderTime||person.reminderTime;
                                const overdue=isOverdue(nextFollowupTime);

                                return(
                                    <React.Fragment key={person.personId}>
                                        <tr>
                                            <td><strong>{getFullName(person)}</strong></td>

                                            <td>{formatPhoneNumber(person.phone)}</td>
                                            <td>{person.email||"-"}</td>
                                            <td>
<span className={overdue?"status-overdue":"status-upcoming"}>
{formatReminderTime(nextFollowupTime)}
</span>
                                            </td>
                                            <td>
                                                <button type="button" className="pending-count-btn" onClick={()=>togglePerson(person.personId)}>
                                                    <span>{pendingCount}</span>
                                                    <span>Pending</span>
                                                    {expanded?<FiChevronUp size={15}/>:<FiChevronDown size={15}/>}
                                                </button>
                                            </td>
                                            <td>
<span className={overdue?"status-overdue":"status-upcoming"}>
{overdue?"Overdue":"Pending"}
</span>
                                            </td>
                                            <td>
                                                <button type="button" className="secondary-btn view-lead-btn" onClick={()=>handleViewLead(person.personId)}>
                                                    <FiExternalLink size={15}/>
                                                    View Lead
                                                </button>
                                            </td>
                                            <td>
                                                <button type="button" className="secondary-btn complete-btn" onClick={()=>togglePerson(person.personId)}>
                                                    <FiChevronDown size={15}/>
                                                    Review Pending
                                                </button>
                                            </td>
                                        </tr>

                                        {expanded&&(
                                            <tr>
                                                <td colSpan="8" className="pending-details-cell">
                                                    <div className="pending-followups-list">
                                                        <div className="pending-details-title">
                                                            <strong>Pending Followups</strong>
                                                            <span>{pendingCount} total</span>
                                                        </div>

                                                        {pendingFollowups.length===0?(
                                                            <div className="pending-no-details">No reminder details available.</div>
                                                        ):(
                                                            pendingFollowups.map(followup=>{
                                                                const followupOverdue=isOverdue(followup.reminderTime);
                                                                return(
                                                                    <div key={followup.reminderId} className="pending-followup-item">
                                                                        <div className="pending-followup-type">
                                                                            <span className="notification-type-icon">{getReminderIcon(followup.reminderType)}</span>
                                                                            <span>{followup.reminderType||"GENERAL"}</span>
                                                                        </div>
                                                                        <div className={followupOverdue?"status-overdue":"status-upcoming"}>
                                                                            {formatReminderTime(followup.reminderTime)}
                                                                        </div>
                                                                        <button type="button" className="primary-btn complete-btn" disabled={completingId===followup.reminderId} onClick={()=>handleComplete(followup.reminderId)}>
                                                                            <FiCheck size={15}/>
                                                                            {completingId===followup.reminderId?"Completing...":"Complete"}
                                                                        </button>
                                                                    </div>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default PendingFollowupsPage;