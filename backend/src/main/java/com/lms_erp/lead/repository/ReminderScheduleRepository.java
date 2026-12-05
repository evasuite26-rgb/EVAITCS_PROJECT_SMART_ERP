package com.lms_erp.lead.repository;

import com.lms_erp.lead.entity.LeadFollowup;
import com.lms_erp.lead.entity.ReminderSchedule;
import com.lms_erp.lead.enums.FollowupStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReminderScheduleRepository
        extends JpaRepository<ReminderSchedule, Long> {

    // =====================================================
    // ALL INCOMPLETE REMINDERS
    // =====================================================

    List<ReminderSchedule> findByIsCompletedFalse();


    // =====================================================
    // TODAY - ADMIN
    //
    // Today only:
    // 00:00 <= reminderTime < tomorrow 00:00
    //
    // Today's overdue reminders also remain here.
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        LEFT JOIN FETCH f.employee e
        LEFT JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE r.reminderTime >= :start
          AND r.reminderTime < :end
          AND (r.isCompleted = false OR r.reminderStatus = com.lms_erp.lead.enums.ReminderStatus.MISSED)

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findTodayReminders(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );


    // =====================================================
    // TODAY - COUNSELLOR
    //
    // Only current counsellor's reminders.
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        JOIN FETCH f.employee e
        JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE e.personId = :employeePersonId
          AND r.reminderTime >= :start
          AND r.reminderTime < :end
          AND (r.isCompleted = false OR r.reminderStatus = com.lms_erp.lead.enums.ReminderStatus.MISSED)

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findTodayRemindersForEmployee(
            @Param("employeePersonId") Long employeePersonId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );


    // =====================================================
    // PENDING - ADMIN
    //
    // ONLY PREVIOUS DAYS' INCOMPLETE REMINDERS
    //
    // Today's reminders remain in Today's Followups.
    // Future reminders do NOT appear in Pending.
    //
    // Example:
    //
    // 13 Sep 10:00 -> PENDING
    // 14 Sep 10:00 -> TODAY
    // 14 Sep 18:00 -> TODAY
    // 15 Sep 10:00 -> NOT PENDING
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        LEFT JOIN FETCH f.employee e
        LEFT JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE r.reminderTime < :todayStart
          AND (r.isCompleted = false OR r.reminderStatus = com.lms_erp.lead.enums.ReminderStatus.MISSED)

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findPendingReminders(
            @Param("todayStart") LocalDateTime todayStart
    );


    // =====================================================
    // PENDING - COUNSELLOR
    //
    // ONLY PREVIOUS DAYS' INCOMPLETE REMINDERS
    // AND ONLY CURRENT COUNSELLOR.
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        JOIN FETCH f.employee e
        JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE e.personId = :employeePersonId
          AND r.reminderTime < :todayStart
          AND (r.isCompleted = false OR r.reminderStatus = com.lms_erp.lead.enums.ReminderStatus.MISSED)

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findPendingRemindersForEmployee(
            @Param("employeePersonId") Long employeePersonId,
            @Param("todayStart") LocalDateTime todayStart
    );


    // =====================================================
    // OVERDUE - ADMIN
    //
    // Reminder time has passed
    // AND reminder is still incomplete.
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        LEFT JOIN FETCH f.employee e
        LEFT JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE r.isCompleted = false
          AND r.reminderTime < :now

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findOverdueReminders(
            @Param("now") LocalDateTime now
    );


    // =====================================================
    // OVERDUE - COUNSELLOR
    //
    // Only current counsellor.
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        JOIN FETCH f.employee e
        JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE e.personId = :employeePersonId
          AND r.isCompleted = false
          AND r.reminderTime < :now

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findOverdueRemindersForEmployee(
            @Param("employeePersonId") Long employeePersonId,
            @Param("now") LocalDateTime now
    );


    // =====================================================
    // LEAD REMINDERS
    // =====================================================

    List<ReminderSchedule> findByFollowup_Lead_PersonId(
            Long personId
    );


    // =====================================================
    // EMPLOYEE REMINDERS
    // =====================================================

    List<ReminderSchedule> findByFollowup_Employee_PersonId(
            Long employeePersonId
    );


    // =====================================================
    // PENDING NOTIFICATION REMINDERS
    //
    // Scheduler:
    // reminder time reached/passed
    // notification not sent
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        LEFT JOIN FETCH f.employee e
        LEFT JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE r.isCompleted = false
          AND r.notificationSent = false
          AND r.reminderTime <= :now

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findPendingNotificationReminders(
            @Param("now") LocalDateTime now
    );


    // =====================================================
    // EMPLOYEE - ALL INCOMPLETE REMINDERS
    // =====================================================

    List<ReminderSchedule>
    findByFollowup_Employee_PersonIdAndIsCompletedFalse(
            Long employeePersonId
    );


    // =====================================================
    // LEAD REMINDERS WITH DETAILS
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        LEFT JOIN FETCH f.employee e
        LEFT JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE l.personId = :personId
          AND r.isCompleted = false

        ORDER BY r.reminderTime DESC
    """)
    List<ReminderSchedule> findLeadRemindersWithDetails(
            @Param("personId") Long personId
    );


    // =====================================================
    // ALL INCOMPLETE REMINDERS OF A LEAD
    // =====================================================

    List<ReminderSchedule>
    findByFollowup_Lead_PersonIdAndIsCompletedFalse(
            Long personId
    );


    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l

        WHERE l.personId = :personId
          AND r.isCompleted = false
    """)
    List<ReminderSchedule> findIncompleteRemindersByLead(
            @Param("personId") Long personId
    );


    // =====================================================
    // FIND REMINDERS OF A FOLLOW-UP
    // =====================================================

    List<ReminderSchedule> findByFollowup_FollowupId(
            Long followupId
    );


    // =====================================================
    // PENDING CALLBACKS DUE
    //
    // Callback requested tha aur callback time aa gaya.
    // Isko normal retry se separately process karenge.
    // =====================================================

    @Query("""
        SELECT DISTINCT f
        FROM LeadFollowup f

        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        JOIN FETCH f.employee e
        JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE f.followupStatus = :status
          AND f.actionResult = 'CALLBACK_REQUESTED'
          AND f.callbackScheduledAt IS NOT NULL
          AND f.callbackScheduledAt <= :now

        ORDER BY f.callbackScheduledAt ASC
    """)
    List<LeadFollowup> findPendingCallbacksDue(
            @Param("status") FollowupStatus status,
            @Param("now") LocalDateTime now
    );


    // =====================================================
    // ALL PENDING FOR RETRY SCHEDULER
    //
    // IMPORTANT:
    // This is NOT the Pending Followups page query.
    //
    // Scheduler only processes:
    // - incomplete reminders
    // - status PENDING
    // - reminder time reached/passed
    //
    // Once an old reminder becomes MISSED,
    // scheduler will NOT process it again.
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        LEFT JOIN FETCH f.employee e
        LEFT JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE r.isCompleted = false
          AND r.reminderStatus = com.lms_erp.lead.enums.ReminderStatus.PENDING
          AND f.followupStatus = :status
          AND r.reminderTime <= :now
          AND (
                f.actionResult IS NULL
                OR f.actionResult <> 'CALLBACK_REQUESTED'
              )

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findAllPendingReminders(
            @Param("status") FollowupStatus status,
            @Param("now") LocalDateTime now
    );


    // =====================================================
    // REMINDERS WITHIN NEXT FIVE MINUTES
    // =====================================================

    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH f.employee e

        WHERE r.isCompleted = false
          AND r.fiveMinuteNotificationSent = false
          AND r.reminderTime > :now
          AND r.reminderTime <= :fiveMinutesLater

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findRemindersWithinFiveMinutes(
            @Param("now") LocalDateTime now,
            @Param("fiveMinutesLater") LocalDateTime fiveMinutesLater
    );


    // =====================================================
    // ADMIN 48-HOUR ESCALATION
    //
    // Reminder 48+ hours overdue
    // AND incomplete
    // AND admin notification not already sent.
    // =====================================================

    // Added by Srishti Nigam - 26 Nov 2026 - The retry scheduler closes an overdue reminder as MISSED
    // (isCompleted = true) within a minute, so the old "isCompleted = false" condition never
    // matched and the 48-hour admin escalation never fired. MISSED reminders are included now.
    @Query("""
        SELECT DISTINCT r
        FROM ReminderSchedule r

        JOIN FETCH r.followup f
        JOIN FETCH f.lead l
        JOIN FETCH l.person p

        LEFT JOIN FETCH p.contacts pc
        LEFT JOIN FETCH pc.contactType

        JOIN FETCH f.employee e
        JOIN FETCH e.person

        LEFT JOIN FETCH l.leadStatus

        WHERE (
                r.isCompleted = false
                OR r.reminderStatus = com.lms_erp.lead.enums.ReminderStatus.MISSED
              )
          AND r.adminEscalationSent = false
          AND r.reminderTime <= :cutoff

        ORDER BY r.reminderTime ASC
    """)
    List<ReminderSchedule> findRemindersForAdminEscalation(
            @Param("cutoff") LocalDateTime cutoff
    );

}