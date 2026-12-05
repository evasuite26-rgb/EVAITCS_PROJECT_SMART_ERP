package com.lms_erp.lead.scheduler;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.lead.enums.ReminderStatus;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.lead.entity.*;
import com.lms_erp.lead.enums.FollowupStatus;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.repository.*;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;


@Component
@RequiredArgsConstructor
public class FollowupRetryScheduler {

    private final ReminderScheduleRepository reminderRepository;
    private final FollowupRepository followupRepository;
    private final LeadRepository leadRepository;
    private final LeadStatusMasterRepository leadStatusMasterRepository;
    private final NotificationRepository notificationRepository;


    // =====================================================
    // AUTO RETRY SWITCH
    //
    // BUSINESS RULE:
    //
    // A MISSED follow-up must NEVER create a new follow-up,
    // a new reminder or a new time by itself.
    //
    // Missed reminder ka sirf ek hi kaam hai:
    //
    //      MISSED  ->  Pending page
    //
    // New follow-up sirf tab banega jab counsellor khud
    // manually next follow-up action leta hai
    // (FollowupService handles that flow).
    //
    // Default = false (no automatic retry).
    //
    // Purani auto-retry chain wapas chahiye ho to
    // application.properties mein:
    //
    //      lead.followup.auto-retry.enabled=true
    // =====================================================

    @Value("${lead.followup.auto-retry.enabled:false}")
    private boolean autoRetryEnabled;

    // =====================================================
    // RUN EVERY 1 MINUTE (testing)
    // =====================================================
    @Scheduled(fixedRate = 60000)
//
//    @Scheduled(fixedRate = 600000)

//    @Scheduled(fixedRate = 1800000)
    public void processMissedFollowups() {

        System.out.println(
                "===== FOLLOWUP RETRY SCHEDULER RUNNING ====="
        );

        LocalDateTime now =
                UtcDateTime.now();


        // =================================================
        // 1. PROCESS CALLBACKS
        // =================================================

        processMissedCallbacks(now);


        // =================================================
        // 2. PROCESS NORMAL RETRIES
        // =================================================

        processNormalRetries(now);
    }


    // =====================================================
    // PROCESS MISSED CALLBACKS
    // =====================================================

    private void processMissedCallbacks(
            LocalDateTime now
    ) {

        List<LeadFollowup> callbacks =
                followupRepository
                        .findPendingCallbacksDue(
                                FollowupStatus.PENDING,
                                now
                        );


        System.out.println(
                "Due callbacks found : "
                        + callbacks.size()
        );


        for (LeadFollowup callback : callbacks) {

            try {

                processMissedCallback(
                        callback,
                        now
                );

            } catch (Exception e) {

                System.err.println(
                        "Error processing callback : "
                                + callback.getFollowupId()
                );

                e.printStackTrace();
            }
        }
    }

    // =====================================================
// PROCESS SINGLE MISSED CALLBACK
// =====================================================
    private void processMissedCallback(
            LeadFollowup callback,
            LocalDateTime now
    ) {

        if (callback == null) {
            return;
        }

        // =====================================================
        // SAFETY CHECK
        // =====================================================

        if (callback.getFollowupStatus()
                != FollowupStatus.PENDING) {
            return;
        }

        if (callback.getCallbackScheduledAt() == null) {
            return;
        }

        if (callback.getCallbackScheduledAt().isAfter(now)) {
            return;
        }


        // =====================================================
        // GET LEAD
        // =====================================================

        Lead lead = callback.getLead();

        if (lead == null) {
            System.out.println(
                    "Callback skipped: Lead is null | Followup = "
                            + callback.getFollowupId()
            );
            return;
        }


        // =====================================================
        // GET EMPLOYEE
        // =====================================================

        Employee employee = callback.getEmployee();

        if (employee == null) {
            System.out.println(
                    "Callback skipped: Employee is null | Followup = "
                            + callback.getFollowupId()
            );
            return;
        }


        System.out.println(
                "===== MISSED CALLBACK PROCESSING ====="
        );

        System.out.println(
                "Followup ID : "
                        + callback.getFollowupId()
        );

        System.out.println(
                "Lead ID : "
                        + lead.getPersonId()
        );

        System.out.println(
                "Callback Time : "
                        + callback.getCallbackScheduledAt()
        );

        System.out.println(
                "Current Time : "
                        + now
        );

        System.out.println(
                "Current Retry : "
                        + callback.getRetryCount()
        );


        // =====================================================
        // 1. CALLBACK DUE NOTIFICATION
        // =====================================================

        boolean dueNotificationExists =
                notificationRepository
                        .existsByFollowup_FollowupIdAndNotificationType(
                                callback.getFollowupId(),
                                NotificationType.CALLBACK_DUE
                        );


        if (!dueNotificationExists) {

            LeadNotification notification =
                    LeadNotification.builder()

                            .employee(employee)

                            .lead(lead)

                            .followup(callback)

                            .title(
                                    "Callback Due"
                            )

                            .message(
                                    "Callback is due now. Please contact the lead."
                            )

                            .notificationType(
                                    NotificationType.CALLBACK_DUE
                            )

                            .isRead(false)

                            .build();

            notificationRepository.save(notification);

            System.out.println(
                    "CALLBACK DUE NOTIFICATION CREATED | Followup = "
                            + callback.getFollowupId()
            );
        }


        // =====================================================
        // 2. CREATE AUTOMATIC RETRY FIRST
        //
        // IMPORTANT:
        // Retry creation is done BEFORE changing old callback.
        // =====================================================

        if (autoRetryEnabled) {

            System.out.println(
                    "Creating automatic retry..."
            );

            createAutomaticRetry(
                    callback,
                    lead
            );

        } else {

            System.out.println(
                    "AUTO RETRY DISABLED | "
                            + "Missed callback will only move to Pending. "
                            + "Followup = "
                            + callback.getFollowupId()
            );

            clearStaleNextFollowupDate(
                    lead,
                    callback.getCallbackScheduledAt()
            );
        }


        // =====================================================
        // 3. MARK OLD CALLBACK AS MISSED
        // =====================================================

        callback.setFollowupStatus(
                FollowupStatus.COMPLETED
        );

        callback.setActionResult(
                "NO_RESPONSE"
        );

        callback.setActionPerformedAt(
                now
        );

        callback.setCompletedAt(
                now
        );

        callback.setNextFollowupAt(
                null
        );

        followupRepository.save(callback);


        // =====================================================
        // 4. COMPLETE OLD CALLBACK REMINDERS
        // =====================================================

        List<ReminderSchedule> callbackReminders =
                reminderRepository
                        .findByFollowup_FollowupId(
                                callback.getFollowupId()
                        );


        for (ReminderSchedule reminder :
                callbackReminders) {

            // Keep the reminder in history as MISSED, but close it so the
            // retry scheduler can never process it again.
            reminder.setIsCompleted(true);

            reminder.setReminderStatus(
                    ReminderStatus.MISSED
            );

            reminder.setSentAt(now);

            reminderRepository.save(reminder);
        }


        // =====================================================
        // 5. UPDATE LEAD STATUS
        //
        // IMPORTANT:
        // NO_RESPONSE missing ho to retry rollback nahi hoga.
        // =====================================================

        if (lead.getLeadStatus() != null) {

            leadStatusMasterRepository
                    .findByStatusName("NO_RESPONSE")
                    .ifPresentOrElse(

                            lead::setLeadStatus,

                            () -> System.out.println(
                                    "WARNING: NO_RESPONSE status not found. "
                                            + "Retry already created. "
                                            + "Lead = "
                                            + lead.getPersonId()
                            )
                    );
        }


        // =====================================================
        // 6. SAVE LEAD
        // =====================================================

        leadRepository.save(lead);


        System.out.println(
                "================================================="
        );

        System.out.println(
                "CALLBACK MISSED -> AUTO RETRY CREATED"
        );

        System.out.println(
                "Lead       : "
                        + lead.getPersonId()
        );

        System.out.println(
                "Old Retry  : "
                        + callback.getRetryCount()
        );

        System.out.println(
                "================================================="
        );
    }

    // =====================================================
    // NORMAL RETRY PROCESSING
    // =====================================================

    private void processNormalRetries(
            LocalDateTime now
    ) {

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findAllPendingReminders(
                                FollowupStatus.PENDING,
                                now
                        );
        System.out.println(
                "Normal missed reminders found : "
                        + reminders.size()
        );


        for (ReminderSchedule reminder :
                reminders) {

            try {

                processRetry(
                        reminder
                );

            } catch (Exception e) {

                System.err.println(
                        "Error processing reminder : "
                                + reminder.getReminderId()
                );

                e.printStackTrace();
            }
        }
    }


    // =====================================================
    // PROCESS NORMAL MISSED FOLLOW-UP
    // =====================================================

    private void processRetry(
            ReminderSchedule reminder
    ) {

        LeadFollowup currentFollowup =
                reminder.getFollowup();


        if (currentFollowup == null) {
            return;
        }


        // =================================================
        // CALLBACK REMINDERS ARE HANDLED SEPARATELY
        // =================================================

        if ("CALLBACK_REQUESTED"
                .equalsIgnoreCase(
                        currentFollowup.getActionResult()
                )) {

            return;
        }


        Lead lead =
                currentFollowup.getLead();


        if (lead == null) {
            return;
        }


        // =================================================
        // ONLY PENDING FOLLOW-UPS
        // =================================================

        if (currentFollowup.getFollowupStatus()
                != FollowupStatus.PENDING) {

            return;
        }


        // =================================================
        // CHECK LEAD STATUS
        // =================================================

        String status =
                lead.getLeadStatus() != null
                        ? lead.getLeadStatus()
                        .getStatusName()
                        : "";


        // =================================================
        // STOP RETRY FOR CLOSED LEADS
        // =================================================

        if (
                "INTERESTED".equalsIgnoreCase(status)
                        || "CONVERTED".equalsIgnoreCase(status)
                        || "NOT_INTERESTED".equalsIgnoreCase(status)
                        || "CLOSED".equalsIgnoreCase(status)
        ) {

            System.out.println(
                    "Retry stopped for Lead "
                            + lead.getPersonId()
                            + " | Status = "
                            + status
            );

            return;
        }


        // =================================================
        // CREATE AUTOMATIC RETRY
        //
        // IMPORTANT:
        //
        // Ye sirf tab chalega jab auto-retry explicitly
        // enable kiya gaya ho.
        //
        // Default behaviour:
        //
        //      NO new follow-up
        //      NO new reminder
        //      NO new time
        //      NO new nextFollowupDate
        //
        // Old reminder simply MISSED -> Pending page.
        // =================================================

        if (autoRetryEnabled) {

            createAutomaticRetry(
                    currentFollowup,
                    lead
            );

        } else {

            System.out.println(
                    "AUTO RETRY DISABLED | "
                            + "Missed follow-up will only move to Pending. "
                            + "Lead = "
                            + lead.getPersonId()
                            + " | Reminder = "
                            + reminder.getReminderId()
            );

            clearStaleNextFollowupDate(
                    lead,
                    reminder.getReminderTime()
            );
        }

        // -------------------------------------------------
        // CLOSE THE OLD REMINDER AS MISSED
        // -------------------------------------------------
        // isCompleted=true prevents the old reminder from being picked
        // again by the retry scheduler. reminderStatus=MISSED keeps it
        // available for Today's/Pending history and counting.
        reminder.setIsCompleted(true);
        reminder.setReminderStatus(ReminderStatus.MISSED);
        reminder.setSentAt(UtcDateTime.now());

        reminderRepository.save(reminder);

        // -------------------------------------------------
        // CLOSE THE OLD FOLLOW-UP CYCLE
        // -------------------------------------------------
        currentFollowup.setFollowupStatus(FollowupStatus.COMPLETED);
        currentFollowup.setActionResult("NO_RESPONSE");
        currentFollowup.setActionPerformedAt(UtcDateTime.now());
        currentFollowup.setCompletedAt(UtcDateTime.now());
        currentFollowup.setNextFollowupAt(null);

        followupRepository.save(currentFollowup);
    }


    // =====================================================
    // CLEAR STALE NEXT FOLLOW-UP DATE
    // =====================================================
    //
    // Jab ek follow-up miss ho jata hai to lead par koi
    // planned next action nahi bacha.
    //
    // Isliye lead.nextFollowupDate ko null karna zaroori hai,
    // warna Today's card par ek phantom time dikhta rehta hai
    // (ReminderService nextFollowupAt isi column se leta hai).
    //
    // SAFETY:
    //
    // Agar counsellor ne is lead par pehle se koi FUTURE
    // follow-up manually bana rakha hai, to use touch nahi
    // karenge. Sirf past/missed wala time clear hoga.
    // =====================================================

    private void clearStaleNextFollowupDate(
            Lead lead,
            LocalDateTime missedTime
    ) {

        if (lead == null) {
            return;
        }

        LocalDateTime leadNext =
                lead.getNextFollowupDate();

        if (leadNext == null) {
            return;
        }

        LocalDateTime now =
                UtcDateTime.now();

        // Future manual follow-up -> keep it.
        if (leadNext.isAfter(now)) {
            return;
        }

        // Past/missed time -> clear it.
        lead.setNextFollowupDate(null);

        leadRepository.save(lead);

        System.out.println(
                "Stale nextFollowupDate cleared | Lead = "
                        + lead.getPersonId()
                        + " | Missed time = "
                        + missedTime
        );
    }


    // =====================================================
    // CREATE AUTOMATIC RETRY
    //
    // NOTE:
    //
    // Ye method ab sirf autoRetryEnabled=true hone par
    // call hota hai. Code intentionally hataya nahi gaya
    // taki purana behaviour ek property se wapas aa sake.
    // =====================================================

    private void createAutomaticRetry(
            LeadFollowup currentFollowup,
            Lead lead
    ) {

        int retryCount =
                currentFollowup.getRetryCount() == null
                        ? 0
                        : currentFollowup.getRetryCount();


        // =================================================
        // NEXT RETRY TIME
        // =================================================

        LocalDateTime nextReminder =
                calculateNextReminder(
                        retryCount
                );


        // =================================================
        // MAX RETRY REACHED
        // =================================================

        if (nextReminder == null) {

            // Added by Srishti Nigam - 25 Nov 2026 - After the last retry (2 weeks) the lead
            // is no longer archived and forgotten. It moves to the Re-engagement section
            // (NOT_INTERESTED + re-engagement date = 6 months from now). After 6 months
            // ReEngagementScheduler brings it back to My Leads with the same counsellor.
            LeadStatusMaster notInterestedStatus =
                    leadStatusMasterRepository
                            .findByStatusName("NOT_INTERESTED")
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Lead Status not found: NOT_INTERESTED"
                                    )
                            );

            lead.setIsArchived(false);

            lead.setLeadStatus(notInterestedStatus);

            lead.setReEngagementDate(
                    UtcDateTime.now().plusMonths(6)
            );

            lead.setNextFollowupDate(null);

            leadRepository.save(
                    lead
            );


            System.out.println(
                    "Maximum retries reached. "
                            + "Lead moved to Re-engagement (returns after 6 months) : "
                            + lead.getPersonId()
            );

            return;
        }


        // =================================================
        // DUPLICATE PROTECTION
        // =================================================

        boolean alreadyExists =
                followupRepository
                        .existsByLead_PersonIdAndScheduledAt(
                                lead.getPersonId(),
                                nextReminder
                        );


        if (alreadyExists) {

            System.out.println(
                    "Retry already exists for Lead : "
                            + lead.getPersonId()
            );

            return;
        }


        // =================================================
        // CREATE RETRY FOLLOW-UP
        // =================================================

        LeadFollowup retryFollowup =
                LeadFollowup.builder()

                        .lead(
                                lead
                        )

                        .employee(
                                currentFollowup.getEmployee()
                        )

                        .followupType(
                                currentFollowup
                                        .getFollowupType()
                        )

                        .followupStatus(
                                FollowupStatus.PENDING
                        )

                        .actionResult(
                                "NO_RESPONSE"
                        )

                        .remarks(
                                "AUTO RETRY"
                        )

                        .scheduledAt(
                                nextReminder
                        )

                        .actionPerformedAt(
                                null
                        )

                        .completedAt(
                                null
                        )

                        .callbackScheduledAt(
                                null
                        )

                        .nextFollowupAt(
                                nextReminder
                        )

                        .retryCount(
                                retryCount + 1
                        )

                        .build();


        LeadFollowup savedRetry =
                followupRepository.save(
                        retryFollowup
                );


        // =================================================
        // CREATE REMINDER
        // =================================================

        ReminderSchedule newReminder =
                ReminderSchedule.builder()

                        .followup(
                                savedRetry
                        )

                        .reminderTime(
                                nextReminder
                        )

                        .reminderType(
                                "AUTO_RETRY"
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
                newReminder
        );


        // =================================================
        // UPDATE LEAD
        // =================================================

        lead.setNextFollowupDate(
                nextReminder
        );


        leadRepository.save(
                lead
        );


        System.out.println(
                "AUTO RETRY CREATED | Lead = "
                        + lead.getPersonId()
                        + " | Retry = "
                        + (retryCount + 1)
                        + " | Next = "
                        + nextReminder
        );
    }


    // =====================================================
    // RETRY PATTERN
    // =====================================================

    private LocalDateTime calculateNextReminder(
            int retryCount
    ) {

        LocalDateTime now =
                UtcDateTime.now();


        // Added by Srishti Nigam - 26 Nov 2026 - Follow-up / reminder retry cycle:
        // 4 hr, 8 hr, 16 hr, 24 hr, 36 hr, 48 hr, 1 week, 2 weeks.
        // After the 2 week retry the lead goes to Re-engagement (see createAutomaticRetry).
        return switch (retryCount) {

            // FIRST RETRY (immediate nudge, unchanged)
            case 0 ->
                    now.plusMinutes(1);

            // Case 1 : 4 hours
            case 1 ->
                    now.plusHours(4);

            // Case 2 : 8 hours
            case 2 ->
                    now.plusHours(8);

            // Case 3 : 16 hours
            case 3 ->
                    now.plusHours(16);

            // Case 4 : 24 hours
            case 4 ->
                    now.plusHours(24);

            // Case 5 : 36 hours
            case 5 ->
                    now.plusHours(36);

            // Case 6 : 48 hours
            case 6 ->
                    now.plusHours(48);

            // Case 7 : 1 week
            case 7 ->
                    now.plusWeeks(1);

            // Case 8 : 2 weeks
            case 8 ->
                    now.plusWeeks(2);


            // =============================================
            // RETRY CHAIN FINISHED
            // =============================================

            default ->
                    null;
        };
    }
}