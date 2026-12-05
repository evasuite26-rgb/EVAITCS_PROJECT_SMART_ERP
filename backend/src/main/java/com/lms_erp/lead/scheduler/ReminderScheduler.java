package com.lms_erp.lead.scheduler;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.entity.ReminderSchedule;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.repository.LeadActivityRepository;
import com.lms_erp.lead.repository.NotificationRepository;
import com.lms_erp.lead.repository.ReminderScheduleRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;


@Component
@RequiredArgsConstructor
public class ReminderScheduler {

    private final ReminderScheduleRepository reminderRepository;

    private final NotificationRepository notificationRepository;

    private final LeadActivityRepository leadActivityRepository;

    private final EmployeeRepository employeeRepository;

    // Added by Srishti Nigam - 26 Nov 2026 - used to confirm the follow-up owner is still the lead's active counsellor
    private final com.lms_erp.lead.repository.LeadAssignmentRepository leadAssignmentRepository;

//    @Scheduled(fixedRate = 1800000)


    public void processPendingReminders() {

        System.out.println(
                "===== REMINDER SCHEDULER RUNNING ====="
        );

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findPendingNotificationReminders(
                                UtcDateTime.now()
                        );

        System.out.println(
                "Pending reminders found : "
                        + reminders.size()
        );

        for (ReminderSchedule reminder : reminders) {

            try {

                if (reminder == null) {
                    continue;
                }
                if (Boolean.TRUE.equals(
                        reminder.getIsCompleted()
                )) {

                    continue;
                }
                if (Boolean.TRUE.equals(
                        reminder.getNotificationSent()
                )) {

                    continue;
                }
                if (reminder.getFollowup() == null) {
                    continue;
                }


                if (reminder
                        .getFollowup()
                        .getLead() == null) {

                    continue;
                }


                System.out.println(
                        "Creating notification for Reminder : "
                                + reminder.getReminderId()
                );

                LeadNotification notification =
                        new LeadNotification();


                notification.setEmployee(
                        reminder
                                .getFollowup()
                                .getEmployee()
                );


                notification.setLead(
                        reminder
                                .getFollowup()
                                .getLead()
                );


                notification.setTitle(
                        "Follow-Up Reminder"
                );


                notification.setMessage(
                        "Follow-up pending for lead: "
                                + reminder
                                .getFollowup()
                                .getLead()
                                .getPerson()
                                .getFirstName()
                );


                notification.setNotificationType(
                        NotificationType.FOLLOWUP
                );


                notification.setIsRead(false);


                notificationRepository.save(
                        notification
                );
                reminder.setNotificationSent(true);


                reminder.setSentAt(
                        UtcDateTime.now()
                );


                reminderRepository.save(
                        reminder
                );


                System.out.println(
                        "Reminder notification saved : "
                                + reminder.getReminderId()
                );


            } catch (Exception e) {

                System.err.println(
                        "Error processing reminder : "
                                + (
                                reminder != null
                                        ? reminder.getReminderId()
                                        : null
                        )
                );

                e.printStackTrace();
            }
        }
    }



    @Transactional
    @Scheduled(fixedRate = 60000)
    public void processAdminEscalations() {

        System.out.println(
                "===== ADMIN ESCALATION CHECK ====="
        );


        LocalDateTime now =
                UtcDateTime.now();


        // =================================================
        // 48 HOURS CUTOFF
        // =================================================

        LocalDateTime cutoff =
                now.minusHours(48);


        // =================================================
        // FIND REMINDERS WHICH:
        //
        // 1. Are incomplete
        // 2. Reminder time is at least 48 hours old
        // 3. Admin escalation has not been sent
        // =================================================

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findRemindersForAdminEscalation(
                                cutoff
                        );


        System.out.println(
                "48-hour escalation candidates : "
                        + reminders.size()
        );


        if (reminders.isEmpty()) {
            return;
        }


        // =================================================
        // GET ALL ADMINS
        // =================================================

        List<Employee> admins =
                employeeRepository.findAllAdmins();


        if (admins.isEmpty()) {

            System.out.println(
                    "No ADMIN employee found for escalation."
            );

            return;
        }


        // =================================================
        // PROCESS EACH REMINDER
        // =================================================

        for (ReminderSchedule reminder : reminders) {

            try {

                if (reminder == null) {
                    continue;
                }


                // =========================================
                // COMPLETED REMINDER
                // =========================================

                if (Boolean.TRUE.equals(
                        reminder.getIsCompleted()
                )) {

                    continue;
                }


                // =========================================
                // ALREADY ESCALATED
                //
                // IMPORTANT:
                //
                // This is the duplicate protection.
                //
                // It belongs to the reminder itself.
                // =========================================

                if (Boolean.TRUE.equals(
                        reminder.getAdminEscalationSent()
                )) {

                    continue;
                }


                // =========================================
                // FOLLOW-UP VALIDATION
                // =========================================

                if (reminder.getFollowup() == null) {
                    continue;
                }


                if (reminder
                        .getFollowup()
                        .getLead() == null) {

                    continue;
                }


                // =========================================
                // GET FOLLOW-UP
                // =========================================

                var followup =
                        reminder.getFollowup();


                var lead =
                        followup.getLead();


                var employee =
                        followup.getEmployee();


                if (employee == null) {
                    continue;
                }


                Long employeePersonId =
                        employee.getPersonId();


                Long personId =
                        lead.getPersonId();


                // =========================================
                // Added by Srishti Nigam - 26 Nov 2026
                //
                // SKIP (and close) escalation when it is no longer valid:
                //  1. lead is archived / CONVERTED / NOT_INTERESTED / CLOSED
                //  2. lead was reassigned - the follow-up owner is no longer
                //     the active counsellor (works for COUNSELLOR and
                //     COUNSELLOR_TEAM_LEAD, no role check is needed)
                //  3. an unresolved escalation for this lead already exists
                //     (avoids duplicate admin notifications from retry chain)
                // =========================================
                String escalationLeadStatus =
                        lead.getLeadStatus() != null
                                && lead.getLeadStatus().getStatusName() != null
                                ? lead.getLeadStatus().getStatusName()
                                : "";

                boolean leadClosed =
                        Boolean.TRUE.equals(lead.getIsArchived())
                                || "CONVERTED".equalsIgnoreCase(escalationLeadStatus)
                                || "NOT_INTERESTED".equalsIgnoreCase(escalationLeadStatus)
                                || "CLOSED".equalsIgnoreCase(escalationLeadStatus);

                boolean stillAssignedToOwner =
                        leadAssignmentRepository
                                .existsByLead_PersonIdAndEmployee_PersonIdAndIsActiveTrue(
                                        personId,
                                        employeePersonId
                                );

                boolean openEscalationExists =
                        !notificationRepository
                                .findByLead_PersonIdAndNotificationTypeAndIsReadFalse(
                                        personId,
                                        NotificationType.FOLLOWUP_ESCALATED
                                )
                                .isEmpty();

                if (leadClosed || !stillAssignedToOwner || openEscalationExists) {

                    reminder.setAdminEscalationSent(true);

                    reminderRepository.save(reminder);

                    continue;
                }

                // =========================================
                // CHECK COUNSELLOR ACTION
                //
                // Only action AFTER reminderTime counts.
                //
                // If counsellor performed ANY activity
                // after reminder time:
                //
                // NO ADMIN ESCALATION.
                // =========================================

                boolean employeeTookAction =
                        leadActivityRepository
                                .existsEmployeeActionAfterReminder(
                                        personId,
                                        employeePersonId,
                                        reminder.getReminderTime()
                                );


                if (employeeTookAction) {

                    // Added by Srishti Nigam - 26 Nov 2026 - handled, so stop re-checking this reminder every minute
                    reminder.setAdminEscalationSent(true);

                    reminderRepository.save(reminder);

                    System.out.println(
                            "Counsellor already acted. "
                                    + "Skipping escalation. Lead = "
                                    + personId
                                    + " | Reminder = "
                                    + reminder.getReminderId()
                    );

                    continue;
                }


                // =========================================
                // LEAD NAME
                // =========================================

                String leadName =
                        lead.getPerson() != null
                                ? (
                                (
                                        lead.getPerson()
                                                .getFirstName() != null
                                        ? lead.getPerson()
                                                .getFirstName()
                                        : ""
                                )
                                + " "
                                +
                                (
                                        lead.getPerson()
                                                .getLastName() != null
                                        ? lead.getPerson()
                                                .getLastName()
                                        : ""
                                )
                        ).trim()
                                : "Lead";


                // =========================================
                // COUNSELLOR NAME
                // =========================================

                String counsellorName =
                        employee.getPerson() != null
                                ? (
                                (
                                        employee.getPerson()
                                                .getFirstName() != null
                                        ? employee.getPerson()
                                                .getFirstName()
                                        : ""
                                )
                                + " "
                                +
                                (
                                        employee.getPerson()
                                                .getLastName() != null
                                        ? employee.getPerson()
                                                .getLastName()
                                        : ""
                                )
                        ).trim()
                                : "Counsellor";


                // =========================================
                // CREATE ADMIN NOTIFICATION
                //
                // IMPORTANT:
                //
                // We DO NOT check:
                //
                // ADMIN + LEAD + FOLLOWUP_ESCALATED
                //
                // because the same lead may have another
                // reminder cycle later.
                //
                // adminEscalationSent on THIS reminder
                // already prevents duplicates.
                // =========================================

                for (Employee admin : admins) {

                    LeadNotification notification =
                            new LeadNotification();


                    notification.setEmployee(
                            admin
                    );


                    notification.setLead(
                            lead
                    );


                    notification.setTitle(
                            "Follow-Up Escalation"
                    );


                    notification.setMessage(
                            "Lead "
                                    + leadName
                                    + " has been pending with "
                                    + counsellorName
                                    + " for more than 48 hours "
                                    + "without any counsellor action."
                    );


                    notification.setNotificationType(
                            NotificationType.FOLLOWUP_ESCALATED
                    );


                    notification.setIsRead(false);


                    notificationRepository.save(
                            notification
                    );
                }


                // =========================================
                // MARK ESCALATION SENT
                //
                // This reminder can now NEVER be escalated
                // again.
                //
                // A new follow-up/new reminder will start
                // with adminEscalationSent = false.
                // =========================================

                reminder.setAdminEscalationSent(
                        true
                );


                reminderRepository.save(
                        reminder
                );


                System.out.println(
                        "ADMIN ESCALATION SENT | Lead = "
                                + personId
                                + " | Reminder = "
                                + reminder.getReminderId()
                );


            } catch (Exception e) {

                System.err.println(
                        "Error processing admin escalation | Reminder = "
                                + (
                                reminder != null
                                        ? reminder.getReminderId()
                                        : null
                        )
                );

                e.printStackTrace();
            }
        }
    }

    // =====================================================
// 5-MINUTE BEFORE FOLLOW-UP NOTIFICATION
// =====================================================
//
// Example:
//
// Follow-up time = 03:00 PM
//
// 02:55 PM
//      ↓
// Notification created
//
// 03:00 PM
//      ↓
// Existing normal reminder notification
//
// =====================================================
    @Transactional
    @Scheduled(fixedRate = 10000)
    public void processFiveMinuteNotifications() {

        LocalDateTime now =
                UtcDateTime.now();

        LocalDateTime fiveMinutesLater =
                now.plusMinutes(5);


        System.out.println(
                "===== 5-MINUTE FOLLOW-UP CHECK ====="
        );

        System.out.println(
                "Now              : " + now
        );

        System.out.println(
                "Five minutes later: " + fiveMinutesLater
        );


        List<ReminderSchedule> reminders =
                reminderRepository
                        .findRemindersWithinFiveMinutes(
                                now,
                                fiveMinutesLater
                        );


        System.out.println(
                "5-minute reminders found : "
                        + reminders.size()
        );


        for (ReminderSchedule reminder :
                reminders) {

            try {

                // =============================================
                // NULL CHECK
                // =============================================

                if (reminder == null) {
                    continue;
                }


                // =============================================
                // ALREADY COMPLETED
                // =============================================

                if (Boolean.TRUE.equals(
                        reminder.getIsCompleted()
                )) {
                    continue;
                }


                // =============================================
                // ALREADY SENT
                // =============================================

                if (Boolean.TRUE.equals(
                        reminder.getFiveMinuteNotificationSent()
                )) {
                    continue;
                }


                // =============================================
                // FOLLOW-UP VALIDATION
                // =============================================

                if (reminder.getFollowup() == null) {
                    continue;
                }


                if (reminder
                        .getFollowup()
                        .getLead() == null) {

                    continue;
                }


                Employee employee =
                        reminder
                                .getFollowup()
                                .getEmployee();


                if (employee == null) {
                    continue;
                }
                var lead =
                        reminder
                                .getFollowup()
                                .getLead();
                LeadNotification notification =
                        new LeadNotification();


                notification.setEmployee(
                        employee
                );


                notification.setLead(
                        lead
                );


                notification.setFollowup(
                        reminder.getFollowup()
                );


                notification.setTitle(
                        "Follow-Up Reminder"
                );


                notification.setMessage(
                        "Follow-up scheduled in 5 minutes for lead: "
                                + (
                                lead.getPerson() != null
                                        ? lead.getPerson()
                                        .getFirstName()
                                        : "Lead"
                        )
                );


                notification.setNotificationType(
                        NotificationType.FOLLOWUP
                );


                notification.setIsRead(
                        false
                );


                // =============================================
                // SAVE NOTIFICATION
                // =============================================

                notificationRepository.save(
                        notification
                );


                // =============================================
                // MARK 5-MINUTE NOTIFICATION AS SENT
                // =============================================

                reminder.setFiveMinuteNotificationSent(
                        true
                );


                reminderRepository.save(
                        reminder
                );


                System.out.println(
                        "5-MINUTE NOTIFICATION CREATED | "
                                + "Reminder = "
                                + reminder.getReminderId()
                                + " | Followup = "
                                + reminder
                                .getFollowup()
                                .getFollowupId()
                                + " | Reminder Time = "
                                + reminder.getReminderTime()
                );


            } catch (Exception e) {

                System.err.println(
                        "Error processing 5-minute notification | "
                                + "Reminder = "
                                + (
                                reminder != null
                                        ? reminder.getReminderId()
                                        : null
                        )
                );

                e.printStackTrace();
            }
        }
    }
}