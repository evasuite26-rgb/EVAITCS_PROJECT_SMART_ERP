
package com.lms_erp.lead.service;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.lead.enums.ReminderStatus;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.dto.FollowupRequest;
import com.lms_erp.lead.dto.FollowupResponse;
import com.lms_erp.lead.entity.Lead;
import com.lms_erp.lead.entity.LeadActivity;
import com.lms_erp.lead.entity.LeadAssignment;
import com.lms_erp.lead.entity.LeadFollowup;
import com.lms_erp.lead.entity.LeadStatusHistory;
import com.lms_erp.lead.entity.LeadStatusMaster;
import com.lms_erp.lead.entity.ReminderSchedule;
import com.lms_erp.lead.enums.FollowupStatus;
import com.lms_erp.lead.enums.FollowupType;
import com.lms_erp.lead.repository.FollowupRepository;
import com.lms_erp.lead.repository.LeadActivityRepository;
import com.lms_erp.lead.repository.LeadAssignmentRepository;
import com.lms_erp.lead.repository.LeadRepository;
import com.lms_erp.lead.repository.LeadStatusHistoryRepository;
import com.lms_erp.lead.repository.LeadStatusMasterRepository;
import com.lms_erp.lead.repository.ReminderScheduleRepository;
import com.lms_erp.lead.enums.LeadPriority;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonContact;
import com.lms_erp.security.CurrentUserService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FollowupService {

    private final FollowupRepository followupRepository;
    private final LeadRepository leadRepository;
    private final EmployeeRepository employeeRepository;
    private final LeadAssignmentRepository leadAssignmentRepository;
    private final LeadAssignmentService leadAssignmentService;
    private final LeadStatusHistoryRepository leadStatusHistoryRepository;
    private final LeadStatusMasterRepository leadStatusMasterRepository;
    private final LeadActivityRepository leadActivityRepository;
    private final ReminderScheduleRepository reminderRepository;
    private final CurrentUserService currentUserService;

// =====================================================
// ADD FOLLOW-UP
// =====================================================

    @Transactional
    public void addFollowup(FollowupRequest request) {

        // =====================================================
        // LOAD LEAD
        // =====================================================

        Lead lead =
                leadRepository.findById(
                                request.getPersonId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Lead not found"
                                )
                        );


        // =====================================================
        // LOAD EMPLOYEE
        // =====================================================

        Employee employee =
                employeeRepository.findById(
                                request.getEmployeePersonId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Employee not found"
                                )
                        );


        // =====================================================
        // CURRENT TIME
        // =====================================================

        LocalDateTime now =
                UtcDateTime.now();


        // =====================================================
        // CHECK CALLBACK
        // =====================================================

        boolean isCallbackRequested =
                "CALLBACK_REQUESTED".equalsIgnoreCase(
                        request.getActionResult()
                );


        // =====================================================
        // CHECK SMS REPLIED
        // =====================================================

        boolean isSmsReplied =
                "SMS_REPLIED".equalsIgnoreCase(
                        request.getActionResult()
                );


        // =====================================================
        // CALLBACK TIME
        // =====================================================

        LocalDateTime callbackScheduledAt = null;


        if (isCallbackRequested) {

            // -------------------------------------------------
            // CALLBACK DATE/TIME REQUIRED
            // -------------------------------------------------

            if (request.getCallbackScheduledAt() == null) {

                throw new RuntimeException(
                        "Callback date and time are required."
                );
            }


            // -------------------------------------------------
            // CALLBACK MUST BE FUTURE
            // -------------------------------------------------

            if (!request.getCallbackScheduledAt()
                    .isAfter(now)) {

                throw new RuntimeException(
                        "Callback date and time must be in the future."
                );
            }


            callbackScheduledAt =
                    request.getCallbackScheduledAt();
        }


        // =====================================================
        // SMS REPLIED NEXT FOLLOW-UP TIME
        // =====================================================

        LocalDateTime nextFollowupAt = null;


        if (isSmsReplied) {

            // -------------------------------------------------
            // TIME IS REQUIRED FOR SCHEDULED SMS REPLY
            // -------------------------------------------------

            if (request.getNextFollowupAt() == null) {

                throw new RuntimeException(
                        "Next follow-up date and time are required."
                );
            }


            // -------------------------------------------------
            // MUST BE FUTURE
            // -------------------------------------------------

            if (!request.getNextFollowupAt()
                    .isAfter(now)) {

                throw new RuntimeException(
                        "Next follow-up date and time must be in the future."
                );
            }


            nextFollowupAt =
                    request.getNextFollowupAt();
        }


        // =====================================================
        // RETRY COUNT
        // =====================================================

        int retryCount =
                followupRepository
                        .findTopByLead_PersonIdAndFollowupStatusOrderByCreatedAtDesc(
                                lead.getPersonId(),
                                FollowupStatus.PENDING
                        )
                        .map(previousFollowup ->
                                previousFollowup.getRetryCount() + 1
                        )
                        .orElse(0);


        // =====================================================
        // FOLLOW-UP STATUS
        // =====================================================

        FollowupStatus followupStatus =
                getFollowupStatus(
                        request.getActionResult()
                );


        // =====================================================
        // SMS REPLIED WITH NEXT FOLLOW-UP
        // =====================================================
        //
        // SMS reply action has happened,
        // but a new follow-up is scheduled.
        //
        // Therefore keep this follow-up PENDING.
        //
        // =====================================================

        if (isSmsReplied) {

            followupStatus =
                    FollowupStatus.PENDING;
        }


        // =====================================================
        // CREATE FOLLOW-UP
        // =====================================================

        LeadFollowup.LeadFollowupBuilder followupBuilder =
                LeadFollowup.builder()

                        .lead(
                                lead
                        )

                        .employee(
                                employee
                        )

                        .followupType(
                                request.getFollowupType()
                        )

                        .followupStatus(
                                followupStatus
                        )

                        .actionResult(
                                request.getActionResult()
                        )

                        .remarks(
                                request.getRemarks()
                        )

                        // Record creation time
                        .scheduledAt(
                                now
                        )

                        // Callback time
                        .callbackScheduledAt(
                                callbackScheduledAt
                        )

                        // Next scheduled follow-up
                        .nextFollowupAt(
                                isSmsReplied
                                        ? nextFollowupAt
                                        : null
                        )

                        .retryCount(
                                retryCount
                        );


        // =====================================================
        // CALLBACK REQUESTED
        // =====================================================

        if (isCallbackRequested) {

            followupBuilder

                    .actionPerformedAt(
                            null
                    )

                    .completedAt(
                            null
                    )

                    .nextFollowupAt(
                            callbackScheduledAt
                    );
        }


        // =====================================================
        // SMS REPLIED
        // =====================================================

        else if (isSmsReplied) {

            // -------------------------------------------------
            // SMS reply itself happened NOW
            // -------------------------------------------------

            followupBuilder

                    .actionPerformedAt(
                            now
                    )

                    .completedAt(
                            null
                    )

                    .nextFollowupAt(
                            nextFollowupAt
                    );
        }


        // =====================================================
        // NORMAL FOLLOW-UP
        // =====================================================

        else {

            followupBuilder
                    .actionPerformedAt(
                            now
                    );


            if (followupStatus ==
                    FollowupStatus.COMPLETED) {

                followupBuilder
                        .completedAt(
                                now
                        );
            }
        }


        // =====================================================
        // BUILD
        // =====================================================

        LeadFollowup followup =
                followupBuilder.build();


        // =====================================================
        // SAVE FOLLOW-UP
        // =====================================================

        followup =
                followupRepository.save(
                        followup
                );


        // =====================================================
        // CALLBACK REMINDER
        // =====================================================

        if (isCallbackRequested) {

            ReminderSchedule reminder =
                    ReminderSchedule.builder()

                            .followup(
                                    followup
                            )

                            .reminderTime(
                                    callbackScheduledAt
                            )

                            .reminderType(
                                    request.getFollowupType()
                                            .name()
                            )

                            .reminderStatus(
                                    ReminderStatus.PENDING
                            )

                            .isCompleted(
                                    false
                            )

                            .notificationSent(
                                    false
                            )

                            .adminEscalationSent(
                                    false
                            )

                            .build();


            reminderRepository.save(
                    reminder
            );


            // -------------------------------------------------
            // UPDATE LEAD NEXT FOLLOW-UP
            // -------------------------------------------------

            lead.setNextFollowupDate(
                    callbackScheduledAt
            );
        }


        // =====================================================
        // SMS REPLIED SCHEDULED FOLLOW-UP
        // =====================================================

        else if (
                isSmsReplied
                        && nextFollowupAt != null
        ) {

            LocalDateTime reminderTime =
                    nextFollowupAt;


            // -------------------------------------------------
            // UPDATE FOLLOW-UP
            // -------------------------------------------------

            followup.setNextFollowupAt(
                    reminderTime
            );

            followupRepository.save(
                    followup
            );


            // -------------------------------------------------
            // CREATE REMINDER
            // -------------------------------------------------

            ReminderSchedule reminder =
                    ReminderSchedule.builder()

                            .followup(
                                    followup
                            )

                            .reminderTime(
                                    reminderTime
                            )

                            .reminderType(
                                    request.getFollowupType()
                                            .name()
                            )

                            .reminderStatus(
                                    ReminderStatus.PENDING
                            )

                            .isCompleted(
                                    false
                            )

                            .notificationSent(
                                    false
                            )

                            .adminEscalationSent(
                                    false
                            )

                            .build();


            reminderRepository.save(
                    reminder
            );


            // -------------------------------------------------
            // UPDATE LEAD NEXT FOLLOW-UP
            // -------------------------------------------------

            lead.setNextFollowupDate(
                    reminderTime
            );
        }


        // =====================================================
        // NORMAL PENDING FOLLOW-UP
        // =====================================================

        else if (
                followup.getFollowupStatus()
                        == FollowupStatus.PENDING
        ) {

            LocalDateTime reminderTime =
                    calculateNextReminder(
                            retryCount
                    );


            if (reminderTime != null) {

                followup.setNextFollowupAt(
                        reminderTime
                );

                followupRepository.save(
                        followup
                );


                ReminderSchedule reminder =
                        ReminderSchedule.builder()

                                .followup(
                                        followup
                                )

                                .reminderTime(
                                        reminderTime
                                )

                                .reminderType(
                                        request.getFollowupType()
                                                .name()
                                )

                                .reminderStatus(
                                        ReminderStatus.PENDING
                                )

                                .isCompleted(
                                        false
                                )

                                .notificationSent(
                                        false
                                )

                                .adminEscalationSent(
                                        false
                                )

                                .build();


                reminderRepository.save(
                        reminder
                );


                lead.setNextFollowupDate(
                        reminderTime
                );
            }
        }


        // =====================================================
        // CREATE LEAD ACTIVITY
        // =====================================================

        LeadActivity activity =
                LeadActivity.builder()

                        .lead(
                                lead
                        )

                        .employee(
                                employee
                        )

                        .communicationType(
                                request.getFollowupType()
                                        .name()
                        )

                        .communicationStatus(
                                request.getActionResult()
                        )

                        .remarks(
                                request.getRemarks()
                        )

                        .build();


        leadActivityRepository.save(
                activity
        );


        // =====================================================
        // OLD STATUS
        // =====================================================

        LeadStatusMaster oldStatus =
                lead.getLeadStatus();


        // =====================================================
        // NEW STATUS
        // =====================================================

        LeadStatusMaster newStatus =
                switch (
                        request.getActionResult()
                        ) {

                    case "INTERESTED" ->
                            getLeadStatus(
                                    "INTERESTED"
                            );


                    case "CONNECTED",
                         "EMAIL_SENT",
                         "SMS_SENT",
                         "SMS_REPLIED" ->
                            getLeadStatus(
                                    "CONTACTED"
                            );


                    case "NOT_INTERESTED" ->
                            getLeadStatus(
                                    "NOT_INTERESTED"
                            );


                    case "CALLBACK_REQUESTED" ->
                            getLeadStatus(
                                    "CALLBACK"
                            );


                    case "NO_RESPONSE" ->
                            getLeadStatus(
                                    "NO_RESPONSE"
                            );


                    default ->
                            oldStatus;
                };


        // =====================================================
        // UPDATE STATUS HISTORY
        // =====================================================

        if (oldStatus != null
                && newStatus != null
                && !oldStatus.getLeadStatusId()
                .equals(
                        newStatus.getLeadStatusId()
                )) {

            lead.setLeadStatus(
                    newStatus
            );


            saveStatusHistory(
                    lead,
                    oldStatus,
                    newStatus,
                    employee
            );
        }


        // =====================================================
        // NOT INTERESTED
        // =====================================================

        if ("NOT_INTERESTED".equalsIgnoreCase(
                request.getActionResult()
        )) {

            LocalDateTime reEngagementDate =
                    now.plusMonths(6);


            handleNotInterestedLead(
                    lead,
                    reEngagementDate
            );
        }


        // =====================================================
        // SAVE LEAD
        // =====================================================

        leadRepository.save(
                lead
        );


    }
// =====================================================
// HANDLE NOT INTERESTED
// =====================================================

    private void handleNotInterestedLead(
            Lead lead,
            LocalDateTime reEngagementDate
    ) {

        // -------------------------------------------------
        // DO NOT ARCHIVE
        // -------------------------------------------------

        lead.setIsArchived(false);

        // -------------------------------------------------
        // STATUS
        // -------------------------------------------------

        LeadStatusMaster notInterestedStatus =
                getLeadStatus("NOT_INTERESTED");

        lead.setLeadStatus(notInterestedStatus);

        // -------------------------------------------------
        // RE-ENGAGEMENT DATE
        // -------------------------------------------------

        lead.setReEngagementDate(
                reEngagementDate
        );

        // -------------------------------------------------
        // CLEAR NORMAL FOLLOW-UP
        // -------------------------------------------------

        lead.setNextFollowupDate(null);
    }
// =====================================================
// FOLLOW-UP STATUS
// =====================================================

    private FollowupStatus getFollowupStatus(
            String actionResult) {

        return switch (actionResult) {

            // =============================================
            // AUTOMATIC RETRY
            // =============================================

            case "CALLBACK_REQUESTED",
                 "NO_RESPONSE" ->

                    FollowupStatus.PENDING;


            // =============================================
            // COMPLETED / CONTACTED
            // =============================================

            case "CONNECTED",
                 "EMAIL_SENT",
                 "SMS_SENT",
                 "SMS_REPLIED",
                 "INTERESTED",
                 "NOT_INTERESTED" ->

                    FollowupStatus.COMPLETED;


            default ->
                    FollowupStatus.COMPLETED;
        };
    }

    // =====================================================
    // GET LEAD FOLLOW-UPS
    // =====================================================

    public List<FollowupResponse> getLeadFollowups(
            Long personId) {

        return followupRepository
                .findLeadFollowups(personId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // GET EMPLOYEE FOLLOW-UPS
    // =====================================================

    public List<FollowupResponse> getEmployeeFollowups(
            Long employeePersonId) {

        return followupRepository
                .findEmployeeFollowups(
                        employeePersonId
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // GET MY FOLLOW-UPS
    // =====================================================

    public List<LeadFollowup> getMyFollowups() {

        Employee employee =
                currentUserService.getCurrentEmployee();

        return followupRepository
                .findEmployeeFollowups(
                        employee.getPersonId()
                );
    }


    // =====================================================
    // GET PENDING FOLLOW-UPS
    // =====================================================

    public List<LeadFollowup> getPendingFollowups() {

        Employee employee =
                currentUserService.getCurrentEmployee();

        return followupRepository.findPendingFollowups(
                employee.getPersonId(),
                FollowupStatus.PENDING,
                UtcDateTime.now()
        );
    }


    // =====================================================
    // SAVE STATUS HISTORY
    // =====================================================

    private void saveStatusHistory(
            Lead lead,
            LeadStatusMaster oldStatus,
            LeadStatusMaster newStatus,
            Employee employee) {

        LeadStatusHistory history =
                LeadStatusHistory.builder()
                        .lead(lead)
                        .oldStatus(oldStatus)
                        .newStatus(newStatus)
                        .changedByPerson(
                                employee.getPerson()
                        )
                        .remarks(
                                "Status updated through follow-up"
                        )
                        .build();

        leadStatusHistoryRepository.save(history);
    }

    // =====================================================
// CALCULATE NEXT REMINDER
// =====================================================
    private LocalDateTime calculateNextReminder(
            int retryCount
    ) {

        LocalDateTime now =
                UtcDateTime.now();


        return switch (retryCount) {

            // =============================================
            // FIRST RETRY
            // =============================================
            case 0 ->
                    now.plusMinutes(1);


            // =============================================
            // SECOND RETRY
            // =============================================

            case 1 ->
                    now.plusMinutes(4);

            // =============================================
            // THIRD RETRY
            // =============================================

            case 2 ->
                    now.plusMinutes(8);



            // =============================================
            // FOURTH RETRY
            // =============================================

            case 3 ->
                    now.plusMinutes(16);


            // =============================================
            // FIFTH RETRY
            // =============================================

            case 4 ->
                    now.plusHours(24);


            // =============================================
            // SIXTH RETRY
            // =============================================

            case 5 ->
                    now.plusHours(36);


            // =============================================
            // SEVENTH RETRY
            // =============================================

            case 6 ->
                    now.plusHours(48);


            // =============================================
            // EIGHTH RETRY
            // =============================================

            case 7 ->
                    now.plusHours(56);


            // =============================================
            // NINTH RETRY
            // =============================================

            case 8 ->
                    now.plusWeeks(1);


            // =============================================
            // TENTH RETRY
            // =============================================

            case 9 ->
                    now.plusWeeks(2);


            // =============================================
            // RETRY CHAIN FINISHED
            // =============================================

            default ->
                    null;
        };
    }

    // =====================================================
    // GET STATUS
    // =====================================================

    private LeadStatusMaster getLeadStatus(
            String statusName) {

        return leadStatusMasterRepository
                .findByStatusName(statusName)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Lead Status not found : "
                                        + statusName
                        ));
    }


    // =====================================================
    // MAP RESPONSE
    // =====================================================

    private FollowupResponse mapToResponse(
            LeadFollowup followup) {

        Person person =
                followup.getLead().getPerson();

        Employee employee =
                followup.getEmployee();

        return FollowupResponse.builder()

                .followupId(
                        followup.getFollowupId()
                )

                .personId(
                        person.getPersonId()
                )

                .firstName(
                        person.getFirstName()
                )

                .middleName(
                        person.getMiddleName()
                )

                .lastName(
                        person.getLastName()
                )

                .email(
                        getPrimaryEmail(person)
                )

                .phone(
                        getPrimaryPhone(person)
                )

                .leadStatus(
                        followup.getLead().getLeadStatus() != null
                                ? followup.getLead()
                                .getLeadStatus()
                                .getStatusName()
                                : null
                )

                .followupType(
                        followup.getFollowupType() != null
                                ? followup.getFollowupType().name()
                                : null
                )

                .followupStatus(
                        followup.getFollowupStatus() != null
                                ? followup.getFollowupStatus().name()
                                : null
                )

                .actionResult(
                        followup.getActionResult()
                )

                .remarks(
                        followup.getRemarks()
                )

                .scheduledAt(
                        followup.getScheduledAt()
                )
                .actionPerformedAt(
                        followup.getActionPerformedAt()
                )

                .completedAt(
                        followup.getCompletedAt()
                )

                .nextFollowupAt(
                        followup.getNextFollowupAt()
                )

                .retryCount(
                        followup.getRetryCount()
                )

                .employeePersonId(
                        employee != null
                                ? employee.getPersonId()
                                : null
                )

                .employeeName(
                        employee != null
                                && employee.getPerson() != null
                                ? employee.getPerson()
                                .getFirstName()
                                  + " "
                                  + employee.getPerson()
                                .getLastName()
                                : "Unassigned"
                )

                .createdAt(
                        followup.getCreatedAt()
                )

                .build();
    }


    // =====================================================
    // PRIMARY EMAIL
    // =====================================================

    private String getPrimaryEmail(
            Person person) {

        if (person == null
                || person.getContacts() == null) {

            return "";
        }

        return person.getContacts()
                .stream()
                .filter(contact ->
                        Boolean.TRUE.equals(
                                contact.getIsPrimary()
                        ))
                .filter(contact ->
                        contact.getContactType() != null
                                && "PRIMARY_EMAIL"
                                .equalsIgnoreCase(
                                        contact.getContactType()
                                                .getContactTypeName()
                                ))
                .map(PersonContact::getContactValue)
                .findFirst()
                .orElse("");
    }


    // =====================================================
    // PRIMARY PHONE
    // =====================================================

    private String getPrimaryPhone(
            Person person) {

        if (person == null
                || person.getContacts() == null) {

            return "";
        }

        return person.getContacts()
                .stream()
                .filter(contact ->
                        Boolean.TRUE.equals(
                                contact.getIsPrimary()
                        ))
                .filter(contact ->
                        contact.getContactType() != null
                                && "PRIMARY_PHONE"
                                .equalsIgnoreCase(
                                        contact.getContactType()
                                                .getContactTypeName()
                                ))
                .map(PersonContact::getContactValue)
                .findFirst()
                .orElse("");
    }

// =====================================================
// CREATE AUTOMATIC RE-ENGAGEMENT FOLLOW-UP
// =====================================================

    @Transactional
    public void createReEngagementFollowup(Lead lead) {

        // =====================================================
        // DUPLICATE PROTECTION
        // =====================================================

        String remarks =
                "Automatic Re-Engagement Follow-up";

        boolean exists =
                followupRepository
                        .existsByLead_PersonIdAndFollowupStatusAndRemarks(
                                lead.getPersonId(),
                                FollowupStatus.PENDING,
                                remarks
                        );

        if (exists) {
            return;
        }


        // =====================================================
        // FIND ACTIVE ASSIGNMENT
        // =====================================================

        LeadAssignment assignment =
                leadAssignmentRepository
                        .findByLead_PersonIdAndIsActiveTrue(
                                lead.getPersonId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "No active assignment found for re-engagement lead."
                                )
                        );


        // =====================================================
        // ASSIGNED EMPLOYEE
        // =====================================================

        Employee employee =
                assignment.getEmployee();


        // =====================================================
        // RE-ENGAGEMENT ACTION TIME
        // =====================================================

        LocalDateTime actionPerformedAt =
                UtcDateTime.now();

        LocalDateTime followupTime =
                actionPerformedAt.plusDays(2);


        // =====================================================
        // CREATE FOLLOW-UP
        // =====================================================
        LeadFollowup followup =
                LeadFollowup.builder()
                        .lead(lead)
                        .employee(employee)
                        .followupType(FollowupType.CALL)
                        .followupStatus(FollowupStatus.PENDING)

                        // Automatic re-engagement follow-up
                        .actionResult("RE_ENGAGEMENT")

                        .remarks(remarks)

                        // Follow-up created/scheduled now
                        .scheduledAt(UtcDateTime.now())

                        // Actual action has NOT been performed yet
                        .actionPerformedAt(null)

                        .nextFollowupAt(followupTime)

                        .retryCount(0)

                        .build();

        // =====================================================
        // CREATE REMINDER
        // =====================================================

        ReminderSchedule reminder =
                ReminderSchedule.builder()

                        .followup(
                                followup
                        )

                        .reminderTime(
                                followupTime
                        )

                        .reminderType(
                                FollowupType.CALL.name()
                        )

                        .isCompleted(false)

                        .notificationSent(false)

                        .build();


        reminderRepository.save(
                reminder
        );


        // =====================================================
        // UPDATE NEXT FOLLOW-UP
        // =====================================================

        lead.setNextFollowupDate(
                followupTime
        );

        leadRepository.save(
                lead
        );
    }


}

