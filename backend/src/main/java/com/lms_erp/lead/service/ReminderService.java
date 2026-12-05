package com.lms_erp.lead.service;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.lead.enums.ReminderStatus;
import com.lms_erp.employee.entity.Employee;

import com.lms_erp.lead.dto.NotificationPageResponse;
import com.lms_erp.lead.dto.PendingFollowupResponse;
import com.lms_erp.lead.dto.ReminderResponse;

import com.lms_erp.lead.entity.Lead;
import com.lms_erp.lead.entity.LeadFollowup;
import com.lms_erp.lead.entity.ReminderSchedule;

import com.lms_erp.lead.enums.FollowupStatus;

import com.lms_erp.lead.repository.FollowupRepository;
import com.lms_erp.lead.repository.ReminderScheduleRepository;

import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonContact;

import com.lms_erp.security.CurrentUserService;

import jakarta.transaction.Transactional;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import java.util.stream.Collectors;


@Service
@Transactional
@RequiredArgsConstructor
public class ReminderService {

    private final ReminderScheduleRepository reminderRepository;

    private final CurrentUserService currentUserService;

    private final FollowupRepository followupRepository;


    // =====================================================
    // CREATE REMINDER
    // =====================================================

    public ReminderSchedule createReminder(
            ReminderSchedule reminder
    ) {

        return reminderRepository.save(reminder);
    }


    // =====================================================
    // ADMIN TODAY
    //
    // ONLY TODAY
    //
    // 00:00 <= reminderTime < tomorrow 00:00
    //
    // Today's missed/overdue reminders also remain visible.
    // =====================================================

    public List<ReminderResponse> getAllTodayReminders() {

        LocalDate today =
                LocalDate.now();

        LocalDateTime start =
                today.atStartOfDay();

        LocalDateTime end =
                today
                        .plusDays(1)
                        .atStartOfDay();

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findTodayReminders(
                                start,
                                end
                        );

        return groupRemindersByPerson(
                reminders
        );
    }


    // =====================================================
    // COUNSELLOR TODAY
    //
    // ONLY CURRENT COUNSELLOR
    // ONLY TODAY
    // =====================================================

    public List<ReminderResponse> getTodayReminders() {

        Long employeePersonId =
                currentUserService
                        .getCurrentEmployee()
                        .getPersonId();

        LocalDate today =
                LocalDate.now();

        LocalDateTime start =
                today.atStartOfDay();

        LocalDateTime end =
                today
                        .plusDays(1)
                        .atStartOfDay();

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findTodayRemindersForEmployee(
                                employeePersonId,
                                start,
                                end
                        );

        return groupRemindersByPerson(
                reminders
        );
    }


    // =====================================================
    // COUNSELLOR PENDING
    //
    // ONE PERSON = ONE RESPONSE
    //
    // ONLY PREVIOUS DAYS' MISSED/OVERDUE REMINDERS.
    //
    // Today's reminders stay on Today's Followups page.
    // Future reminders do NOT come from this repository query.
    // =====================================================

    public List<ReminderResponse> getPendingFollowups() {

        Long employeePersonId =
                currentUserService
                        .getCurrentEmployee()
                        .getPersonId();

        LocalDate today =
                LocalDate.now();

        LocalDateTime todayStart =
                today.atStartOfDay();

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findPendingRemindersForEmployee(
                                employeePersonId,
                                todayStart
                        );

        return groupRemindersByPerson(
                reminders
        );
    }


    // =====================================================
    // ADMIN PENDING
    //
    // ONE PERSON = ONE RESPONSE
    //
    // ONLY PREVIOUS DAYS' MISSED/OVERDUE REMINDERS.
    //
    // Today's reminders stay on Today's Followups page.
    // Future reminders do NOT come from this repository query.
    // =====================================================

    public List<ReminderResponse> getAllPendingFollowups() {

        LocalDate today =
                LocalDate.now();

        LocalDateTime todayStart =
                today.atStartOfDay();

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findPendingReminders(
                                todayStart
                        );

        return groupRemindersByPerson(
                reminders
        );
    }


    // =====================================================
    // ADMIN OVERDUE
    //
    // Reminder time past
    // AND reminder incomplete
    // =====================================================

    public List<ReminderResponse> getAllOverdueReminders() {

        LocalDateTime now =
                UtcDateTime.now();

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findOverdueReminders(
                                now
                        );

        return groupRemindersByPerson(
                reminders
        );
    }


    // =====================================================
    // COUNSELLOR OVERDUE
    //
    // ONLY CURRENT COUNSELLOR
    // =====================================================

    public List<ReminderResponse> getOverdueReminders() {

        Long employeePersonId =
                currentUserService
                        .getCurrentEmployee()
                        .getPersonId();

        LocalDateTime now =
                UtcDateTime.now();

        List<ReminderSchedule> reminders =
                reminderRepository
                        .findOverdueRemindersForEmployee(
                                employeePersonId,
                                now
                        );

        return groupRemindersByPerson(
                reminders
        );
    }


    // =====================================================
    // GROUP REMINDERS BY PERSON
    //
    // BUSINESS RULES
    //
    // 1. One lead/person = one card.
    //
    // 2. MISSED reminders contribute to pendingCount.
    //
    // 3. Upcoming retry is NOT counted as pending.
    //
    // 4. Pending page receives previous-day reminders only.
    //
    // 5. Active retry time is taken from Lead.nextFollowupDate.
    //
    // 6. Old MISSED reminder must never replace the active
    //    next followup time.
    //
    // 7. pendingFollowups contains missed/overdue history only.
    // =====================================================

    private List<ReminderResponse> groupRemindersByPerson(
            List<ReminderSchedule> reminders
    ) {

        if (
                reminders == null
                        || reminders.isEmpty()
        ) {

            return List.of();
        }


        final LocalDateTime now =
                UtcDateTime.now();


        // =================================================
        // ONLY VALID REMINDERS
        // =================================================

        List<ReminderSchedule> relevantReminders =
                reminders.stream()

                        .filter(r ->
                                r != null
                        )

                        .filter(r ->
                                r.getFollowup() != null
                        )

                        .filter(r ->
                                r.getFollowup()
                                        .getLead() != null
                        )

                        .filter(r ->
                                !Boolean.TRUE.equals(
                                        r.getIsCompleted()
                                )
                                        ||
                                        r.getReminderStatus() == ReminderStatus.MISSED
                        )

                        .toList();


        if (
                relevantReminders.isEmpty()
        ) {

            return List.of();
        }


        // =================================================
        // GROUP BY PERSON
        // =================================================

        Map<Long, List<ReminderSchedule>> grouped =
                relevantReminders.stream()

                        .collect(
                                Collectors.groupingBy(

                                        r ->
                                                r.getFollowup()
                                                        .getLead()
                                                        .getPersonId(),

                                        LinkedHashMap::new,

                                        Collectors.toList()
                                )
                        );


        // =================================================
        // BUILD ONE RESPONSE PER PERSON
        // =================================================

        return grouped.values()

                .stream()

                .map(personReminders -> {


                    Lead lead =
                            personReminders
                                    .get(0)
                                    .getFollowup()
                                    .getLead();


                    Person person =
                            lead.getPerson();


                    // =====================================
                    // MISSED / OVERDUE REMINDERS
                    // =====================================

                    List<ReminderSchedule> missedReminders =
                            personReminders.stream()

                                    .filter(r -> {

                                        boolean explicitlyMissed =
                                                r.getReminderStatus() == ReminderStatus.MISSED;


                                        boolean timePassed =
                                                r.getReminderTime() != null
                                                        &&
                                                        !r.getReminderTime()
                                                                .isAfter(now);


                                        return explicitlyMissed
                                                || timePassed;
                                    })

                                    .sorted(
                                            Comparator.comparing(
                                                    ReminderSchedule::getReminderTime,

                                                    Comparator.nullsLast(
                                                            Comparator.naturalOrder()
                                                    )
                                            )
                                    )

                                    .toList();


                    // =====================================
                    // ACTIVE NEXT FOLLOWUP
                    // =====================================
                    //
                    // IMPORTANT:
                    //
                    // Pending repository only returns
                    // previous-day reminders.
                    //
                    // Therefore we cannot search for a
                    // future retry inside personReminders.
                    //
                    // The active retry time is maintained
                    // on Lead.nextFollowupDate.
                    // =====================================

                    LocalDateTime activeNextFollowup =
                            lead.getNextFollowupDate();


                    // =====================================
                    // DISPLAY REMINDER
                    // =====================================
                    //
                    // This is used for person/contact/
                    // employee information and old
                    // reminder history.
                    //
                    // Actual next followup time is taken
                    // separately from activeNextFollowup.
                    // =====================================

                    ReminderSchedule displayReminder =
                            missedReminders.stream()

                                    .findFirst()

                                    .orElse(
                                            personReminders.get(0)
                                    );


                    Employee employee =
                            displayReminder
                                    .getFollowup()
                                    .getEmployee();


                    // =====================================
                    // PENDING HISTORY
                    // =====================================

                    List<PendingFollowupResponse> pendingFollowups =
                            missedReminders.stream()

                                    .map(r ->
                                            PendingFollowupResponse
                                                    .builder()

                                                    .reminderId(
                                                            r.getReminderId()
                                                    )

                                                    .reminderType(
                                                            r.getReminderType()
                                                    )

                                                    .reminderTime(
                                                            r.getReminderTime()
                                                    )

                                                    .completed(
                                                            r.getIsCompleted()
                                                    )

                                                    .reminderStatus(
                                                            r.getReminderStatus() == null ? null : r.getReminderStatus().name()
                                                    )

                                                    .build()
                                    )

                                    .toList();


                    // =====================================
                    // RESPONSE
                    // =====================================

                    return ReminderResponse
                            .builder()


                            // =================================
                            // REMINDER
                            // =================================

                            .reminderId(
                                    displayReminder
                                            .getReminderId()
                            )

                            .reminderType(
                                    displayReminder
                                            .getReminderType()
                            )

                            .reminderTime(
                                    displayReminder
                                            .getReminderTime()
                            )

                            .completed(
                                    displayReminder
                                            .getIsCompleted()
                            )

                            .reminderStatus(
                                    displayReminder.getReminderStatus() == null ? null : displayReminder.getReminderStatus().name()
                            )


                            // =================================
                            // FOLLOWUP
                            // =================================

                            .callbackScheduledAt(
                                    displayReminder
                                            .getFollowup()
                                            .getCallbackScheduledAt()
                            )

                            .actionResult(
                                    displayReminder
                                            .getFollowup()
                                            .getActionResult()
                            )


                            // =================================
                            // IMPORTANT
                            //
                            // Active retry time.
                            // =================================

                            .nextFollowupAt(
                                    activeNextFollowup
                            )


                            // =================================
                            // PERSON
                            // =================================

                            .personId(
                                    lead.getPersonId()
                            )

                            .firstName(
                                    person != null
                                            ? person.getFirstName()
                                            : null
                            )

                            .middleName(
                                    person != null
                                            ? person.getMiddleName()
                                            : null
                            )

                            .lastName(
                                    person != null
                                            ? person.getLastName()
                                            : null
                            )

                            .email(
                                    getEmail(person)
                            )

                            .phone(
                                    getPhone(person)
                            )


                            // =================================
                            // EMPLOYEE
                            // =================================

                            .employeePersonId(
                                    employee != null
                                            ? employee.getPersonId()
                                            : null
                            )

                            .employeeName(
                                    getEmployeeName(
                                            employee
                                    )
                            )


                            // =================================
                            // LEAD STATUS
                            // =================================

                            .leadStatus(
                                    lead.getLeadStatus() != null

                                            ? lead
                                            .getLeadStatus()
                                            .getStatusName()

                                            : null
                            )


                            // =================================
                            // PENDING COUNT
                            //
                            // ONLY MISSED/OVERDUE
                            //
                            // Future retry is NOT counted.
                            // =================================

                            .pendingCount(
                                    missedReminders.size()
                            )


                            // =================================
                            // HIGHEST PRIORITY REMINDER
                            //
                            // For display/sorting, active retry
                            // time gets priority.
                            // =================================

                            .highestPriorityReminderId(
                                    displayReminder
                                            .getReminderId()
                            )

                            .highestPriorityReminderTime(
                                    activeNextFollowup != null

                                            ? activeNextFollowup

                                            : displayReminder
                                            .getReminderTime()
                            )

                            .highestPriorityReminderType(
                                    displayReminder
                                            .getReminderType()
                            )


                            // =================================
                            // PENDING HISTORY
                            // =================================

                            .pendingFollowups(
                                    pendingFollowups
                            )


                            .build();

                })


                // =================================================
                // SORT
                //
                // If a lead has an active retry, put it before
                // a lead which has only old missed reminders.
                // =================================================

                .sorted((a, b) -> {


                    boolean aOnlyOverdue =
                            a.getPendingCount() != null
                                    && a.getPendingCount() > 0
                                    && a.getNextFollowupAt() == null;


                    boolean bOnlyOverdue =
                            b.getPendingCount() != null
                                    && b.getPendingCount() > 0
                                    && b.getNextFollowupAt() == null;


                    if (
                            aOnlyOverdue != bOnlyOverdue
                    ) {

                        return aOnlyOverdue
                                ? 1
                                : -1;
                    }


                    return Comparator.comparing(
                                    ReminderResponse
                                            ::getHighestPriorityReminderTime,

                                    Comparator.nullsLast(
                                            Comparator.naturalOrder()
                                    )
                            )

                            .compare(
                                    a,
                                    b
                            );

                })

                .toList();
    }


    // =====================================================
    // COMPLETE REMINDER
    // =====================================================

    public void markCompleted(
            Long reminderId
    ) {

        ReminderSchedule reminder =
                reminderRepository
                        .findById(
                                reminderId
                        )

                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Reminder not found: "
                                                + reminderId
                                )
                        );


        if (
                Boolean.TRUE.equals(
                        reminder.getIsCompleted()
                )
        ) {

            return;
        }


        // =================================================
        // COMPLETE REMINDER
        // =================================================

        reminder.setIsCompleted(
                true
        );

        reminder.setReminderStatus(
                ReminderStatus.COMPLETED
        );


        // =================================================
        // COMPLETE FOLLOW-UP
        // =================================================

        LeadFollowup followup =
                reminder.getFollowup();


        if (
                followup != null
        ) {

            followup.setFollowupStatus(
                    FollowupStatus.COMPLETED
            );

            followup.setCompletedAt(
                    UtcDateTime.now()
            );


            followupRepository.save(
                    followup
            );
        }


        reminderRepository.save(
                reminder
        );
    }


    // =====================================================
    // LEAD REMINDERS
    //
    // Lead detail/history ke liye.
    // Yahan grouping nahi kar rahe.
    // =====================================================

    public List<ReminderResponse> getLeadReminders(
            Long personId
    ) {

        return reminderRepository

                .findLeadRemindersWithDetails(
                        personId
                )

                .stream()

                .map(
                        this::mapToResponse
                )

                .toList();
    }


    // =====================================================
    // NOTIFICATION PAGE
    //
    // TODAY + PENDING
    //
    // Both are already grouped:
    // ONE PERSON = ONE RESPONSE
    // =====================================================

    public NotificationPageResponse
    getNotificationPage() {

        NotificationPageResponse page =
                NotificationPageResponse
                        .builder()

                        .today(
                                getTodayReminders()
                        )

                        .pending(
                                getPendingFollowups()
                        )

                        .build();

        return page;
    }


    // =====================================================
    // SIMPLE REMINDER MAPPER
    //
    // Used for lead reminder history.
    // Today/Pending/Overdue use grouping mapper above.
    // =====================================================

    private ReminderResponse mapToResponse(
            ReminderSchedule reminder
    ) {

        LeadFollowup followup =
                reminder.getFollowup();


        Lead lead =
                followup.getLead();


        Person person =
                lead.getPerson();


        Employee employee =
                followup.getEmployee();


        return ReminderResponse
                .builder()


                // =========================================
                // REMINDER
                // =========================================

                .reminderId(
                        reminder.getReminderId()
                )

                .reminderType(
                        reminder.getReminderType()
                )

                .reminderTime(
                        reminder.getReminderTime()
                )

                .completed(
                        reminder.getIsCompleted()
                )

                .reminderStatus(
                        reminder.getReminderStatus() == null ? null : reminder.getReminderStatus().name()
                )


                // =========================================
                // FOLLOWUP
                // =========================================

                .callbackScheduledAt(
                        followup.getCallbackScheduledAt()
                )

                .actionResult(
                        followup.getActionResult()
                )

                .nextFollowupAt(
                        followup.getNextFollowupAt()
                )


                // =========================================
                // PERSON
                // =========================================

                .personId(
                        lead.getPersonId()
                )

                .firstName(
                        person != null
                                ? person.getFirstName()
                                : null
                )

                .middleName(
                        person != null
                                ? person.getMiddleName()
                                : null
                )

                .lastName(
                        person != null
                                ? person.getLastName()
                                : null
                )

                .email(
                        getEmail(person)
                )

                .phone(
                        getPhone(person)
                )


                // =========================================
                // EMPLOYEE
                // =========================================

                .employeePersonId(
                        employee != null
                                ? employee.getPersonId()
                                : null
                )

                .employeeName(
                        getEmployeeName(
                                employee
                        )
                )


                // =========================================
                // LEAD STATUS
                // =========================================

                .leadStatus(
                        lead.getLeadStatus() != null

                                ? lead
                                .getLeadStatus()
                                .getStatusName()

                                : null
                )

                .build();
    }


    // =====================================================
    // EMPLOYEE NAME
    // =====================================================

    private String getEmployeeName(
            Employee employee
    ) {

        if (
                employee == null
                        || employee.getPerson() == null
        ) {

            return "Unassigned";
        }


        String firstName =
                employee
                        .getPerson()
                        .getFirstName();


        String lastName =
                employee
                        .getPerson()
                        .getLastName();


        String fullName =
                (
                        (
                                firstName != null
                                        ? firstName
                                        : ""
                        )

                                + " "

                                +

                                (
                                        lastName != null
                                                ? lastName
                                                : ""
                                )
                )
                        .trim();


        return fullName.isBlank()
                ? "Unassigned"
                : fullName;
    }


    // =====================================================
    // PRIMARY EMAIL
    // =====================================================

    private String getEmail(
            Person person
    ) {

        if (
                person == null
                        || person.getContacts() == null
        ) {

            return "";
        }


        return person
                .getContacts()
                .stream()

                .filter(
                        contact ->
                                contact != null
                )

                .filter(
                        contact ->
                                contact.getContactType() != null
                )

                .filter(
                        contact ->
                                Boolean.TRUE.equals(
                                        contact.getIsPrimary()
                                )
                )

                .filter(
                        contact ->
                                "PRIMARY_EMAIL"
                                        .equalsIgnoreCase(
                                                contact
                                                        .getContactType()
                                                        .getContactTypeName()
                                        )
                )

                .map(
                        PersonContact::getContactValue
                )

                .filter(
                        value ->
                                value != null
                                        && !value.isBlank()
                )

                .findFirst()

                .orElse("");
    }


    // =====================================================
    // PRIMARY PHONE
    // =====================================================

    private String getPhone(
            Person person
    ) {

        if (
                person == null
                        || person.getContacts() == null
        ) {

            return "";
        }


        return person
                .getContacts()
                .stream()

                .filter(
                        contact ->
                                contact != null
                )

                .filter(
                        contact ->
                                contact.getContactType() != null
                )

                .filter(
                        contact ->
                                Boolean.TRUE.equals(
                                        contact.getIsPrimary()
                                )
                )

                .filter(
                        contact ->
                                "PRIMARY_PHONE"
                                        .equalsIgnoreCase(
                                                contact
                                                        .getContactType()
                                                        .getContactTypeName()
                                        )
                )

                .map(
                        PersonContact::getContactValue
                )

                .filter(
                        value ->
                                value != null
                                        && !value.isBlank()
                )

                .findFirst()

                .orElse("");
    }

}