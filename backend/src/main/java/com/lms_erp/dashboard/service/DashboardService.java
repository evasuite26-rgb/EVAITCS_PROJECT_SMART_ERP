package com.lms_erp.dashboard.service;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.dashboard.dto.CounsellorDashboardResponse;
import com.lms_erp.dashboard.dto.LeadAnalyticsResponse;
import com.lms_erp.dashboard.dto.MyEmployeeDashboardResponse;

import com.lms_erp.employee.repository.DepartmentRepository;
import com.lms_erp.employee.repository.DesignationRepository;
import com.lms_erp.employee.repository.EmployeeLeaveRepository;
import com.lms_erp.employee.repository.EmployeeRepository;

import com.lms_erp.lead.entity.Lead;
import com.lms_erp.lead.entity.ReminderSchedule;

import com.lms_erp.lead.repository.LeadActivityRepository;
import com.lms_erp.lead.repository.LeadRepository;
import com.lms_erp.lead.repository.ReminderScheduleRepository;

import com.lms_erp.security.CurrentUserService;

import com.lms_erp.user.entity.UserRole;
import com.lms_erp.user.repository.UserRoleRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {
    private final LeadRepository leadRepository;
    private final ReminderScheduleRepository reminderRepository;
    private final EmployeeLeaveRepository employeeLeaveRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final LeadActivityRepository leadActivityRepository;
    private final CurrentUserService currentUserService;
    private final UserRoleRepository userRoleRepository;
    public Map<String, Object> adminDashboard() {
        Map<String, Object> data = new HashMap<>();
        data.put(
                "totalLeads",
                leadRepository.countByIsArchivedFalse()
        );
        data.put(
                "newLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "NEW"
                        )
        );
        data.put(
                "interestedLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "INTERESTED"
                        )
        );
        data.put(
                "insertedLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "INSERTED"
                        )
        );
        data.put(
                "convertedLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "CONVERTED"
                        )
        );
        data.put(
                "callbackLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "CALLBACK"
                        )
        );
        data.put(
                "closedLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "CLOSED"
                        )
        );
        data.put(
                "notInterestedLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "NOT_INTERESTED"
                        )
        );
        data.put(
                "reEngagementLeads",
                leadRepository
                        .countByLeadStatus_StatusNameAndIsArchivedFalse(
                                "RE_ENGAGEMENT"
                        )
        );
        data.put(
                "totalEmployees",
                employeeRepository.count()
        );

        data.put(
                "activeEmployees",
                employeeRepository
                        .countByEmployeeStatus_StatusName(
                                "ACTIVE"
                        )
        );

        data.put(
                "inactiveEmployees",
                employeeRepository
                        .countByEmployeeStatus_StatusName(
                                "INACTIVE"
                        )
        );

        data.put(
                "totalDepartments",
                departmentRepository.count()
        );

        data.put(
                "totalDesignations",
                designationRepository.count()
        );

        return data;
    }

    @Transactional(readOnly = true)
    public CounsellorDashboardResponse counsellorDashboard(
            Long employeePersonId
    ) {

        if (employeePersonId == null) {

            throw new IllegalArgumentException(
                    "Employee person ID is required"
            );
        }
        List<Lead> workingLeads =
                leadRepository.findCounsellorWorkingLeads(
                        employeePersonId
                );
        long totalLeads =
                workingLeads.size();
        long newLeads =
                countStatus(
                        workingLeads,
                        "NEW"
                );

        long interestedLeads =
                countStatus(
                        workingLeads,
                        "INTERESTED"
                );

        long insertedLeads =
                countStatus(
                        workingLeads,
                        "INSERTED"
                );

        long convertedLeads =
                countStatus(
                        workingLeads,
                        "CONVERTED"
                );

        long callbackLeads =
                countStatus(
                        workingLeads,
                        "CALLBACK"
                );

        long closedLeads =
                countStatus(
                        workingLeads,
                        "CLOSED"
                );
        LocalDate today =
                UtcDateTime.now().toLocalDate();

        LocalDateTime now =
                UtcDateTime.now();

        LocalDateTime todayStart =
                today.atStartOfDay();

        LocalDateTime tomorrowStart =
                today
                        .plusDays(1)
                        .atStartOfDay();
        List<ReminderSchedule> todayReminders =
                reminderRepository
                        .findTodayRemindersForEmployee(
                                employeePersonId,
                                todayStart,
                                tomorrowStart
                        );

        long followupsToday =
                countUniqueIncompletePersons(
                        todayReminders
                );
        List<ReminderSchedule> futurePendingReminders =
                reminderRepository
                        .findPendingRemindersForEmployee(
                                employeePersonId,
                                tomorrowStart
                        );

        long futurePendingCount =
                countUniqueIncompletePersons(
                        futurePendingReminders
                );


        // =====================================================
        // OVERDUE
        //
        // reminderTime < NOW
        // AND incomplete.
        //
        // Same person ke multiple overdue reminders:
        // only ONE count.
        // =====================================================

        List<ReminderSchedule> overdueReminders =
                reminderRepository
                        .findOverdueRemindersForEmployee(
                                employeePersonId,
                                now
                        );

        long overdueFollowups =
                countUniqueIncompletePersons(
                        overdueReminders
                );
        List<ReminderSchedule> allPendingReminders =
                new java.util.ArrayList<>();

        if (futurePendingReminders != null) {

            allPendingReminders.addAll(
                    futurePendingReminders
            );
        }

        if (overdueReminders != null) {

            allPendingReminders.addAll(
                    overdueReminders
            );
        }
        long pendingFollowups =
                countUniqueIncompletePersons(
                        allPendingReminders
                );
        long totalCalls =
                leadActivityRepository
                        .countByEmployee_PersonIdAndCommunicationType(
                                employeePersonId,
                                "CALL"
                        );

        long totalEmails =
                leadActivityRepository
                        .countByEmployee_PersonIdAndCommunicationType(
                                employeePersonId,
                                "EMAIL"
                        );

        long totalSms =
                leadActivityRepository
                        .countByEmployee_PersonIdAndCommunicationType(
                                employeePersonId,
                                "SMS"
                        );
        long emailsSent =
                totalEmails;
        long emailsReplied =
                0L;
        double conversionRate =
                totalLeads == 0
                        ? 0.0
                        : (
                        convertedLeads * 100.0
                ) / totalLeads;
        return CounsellorDashboardResponse
                .builder()
                .totalLeads(
                        totalLeads
                )

                .newLeads(
                        newLeads
                )

                .interestedLeads(
                        interestedLeads
                )

                .insertedLeads(
                        insertedLeads
                )

                .convertedLeads(
                        convertedLeads
                )

                .callbackLeads(
                        callbackLeads
                )

                .closedLeads(
                        closedLeads
                )
                .followupsToday(
                        followupsToday
                )

                .pendingFollowups(
                        pendingFollowups
                )

                .overdueFollowups(
                        overdueFollowups
                )
                .totalCalls(
                        totalCalls
                )

                .totalEmails(
                        totalEmails
                )

                .totalSms(
                        totalSms
                )
                .emailsSent(
                        emailsSent
                )

                .emailsReplied(
                        emailsReplied
                )
                .conversionRate(
                        conversionRate
                )

                .build();
    }
    public MyEmployeeDashboardResponse employeeDashboard(
            Long employeeId
    ) {

        Long totalLeaves =
                employeeLeaveRepository
                        .countByEmployeePersonId(
                                employeeId
                        );

        Long approvedLeaves =
                employeeLeaveRepository
                        .countByEmployeePersonIdAndLeaveStatus_StatusName(
                                employeeId,
                                "APPROVED"
                        );

        Long pendingLeaves =
                employeeLeaveRepository
                        .countByEmployeePersonIdAndLeaveStatus_StatusName(
                                employeeId,
                                "PENDING"
                        );

        return MyEmployeeDashboardResponse
                .builder()

                .totalLeaves(
                        totalLeaves
                )

                .approvedLeaves(
                        approvedLeaves
                )

                .pendingLeaves(
                        pendingLeaves
                )

                .build();
    }

    // Added by Shweta - 2026-11-24
// ADMIN and MANAGEMENT have organization-wide lead analytics access.
    public LeadAnalyticsResponse getLeadAnalytics(
            Long employeePersonId,
            LocalDateTime start,
            LocalDateTime end
    ) {

        Long currentUserId = currentUserService
                .getCurrentUser()
                .getUserId();

        List<UserRole> userRoles =
                userRoleRepository.findAllByUserUserId(currentUserId);

        if (userRoles == null || userRoles.isEmpty()) {
            throw new RuntimeException("Role not found");
        }

        boolean hasOrganizationWideAccess = userRoles.stream()
                .anyMatch(userRole ->
                        userRole.getRole() != null
                                && (
                                "ADMIN".equalsIgnoreCase(
                                        userRole.getRole().getRoleName()
                                )
                                        ||
                                        "MANAGEMENT".equalsIgnoreCase(
                                                userRole.getRole().getRoleName()
                                        )
                        )
                );

        // Only users without organization-wide access need employee mapping.
        if (!hasOrganizationWideAccess) {

            Long currentEmployeePersonId = currentUserService
                    .getCurrentEmployee()
                    .getPersonId();

            employeePersonId = currentEmployeePersonId;
        }

        if (start == null) {
            start = UtcDateTime.now().minusYears(10);
        }

        if (end == null) {
            end = UtcDateTime.now().plusDays(1);
        }

        // Employee-specific analytics
        if (employeePersonId != null) {

            return LeadAnalyticsResponse.builder()

                    .totalLeads(
                            leadRepository.countCounsellorAllActionLeadsByDate(
                                    employeePersonId, start, end
                            )
                    )

                    .newLeads(
                            leadRepository.countCreatedByEmployeeAndStatusBetween(
                                    employeePersonId, "NEW", start, end
                            )
                    )

                    .interestedLeads(
                            leadRepository.countCounsellorActionByDate(
                                    employeePersonId, "INTERESTED", start, end
                            )
                    )

                    .notInterestedLeads(
                            leadRepository.countCounsellorActionByDate(
                                    employeePersonId, "NOT_INTERESTED", start, end
                            )
                    )

                    .convertedLeads(
                            leadRepository.countCounsellorActionByDate(
                                    employeePersonId, "CONVERTED", start, end
                            )
                    )

                    .callbackLeads(
                            leadRepository.countCounsellorActionByDate(
                                    employeePersonId, "CALLBACK_REQUESTED", start, end
                            )
                    )

                    .reEngagementLeads(
                            leadRepository.countCounsellorActionByDate(
                                    employeePersonId, "RE_ENGAGEMENT", start, end
                            )
                    )

                    .build();
        }

        // Organization-wide analytics for ADMIN and MANAGEMENT
        return LeadAnalyticsResponse.builder()

                .totalLeads(
                        leadRepository.countAllActionLeadsByDate(
                                start, end
                        )
                )

                .newLeads(
                        leadRepository.countByLeadStatus_StatusNameAndCreatedAtBetweenAndIsArchivedFalse(
                                "NEW", start, end
                        )
                )

                .interestedLeads(
                        leadRepository.countActionByDate(
                                "INTERESTED", start, end
                        )
                )

                .notInterestedLeads(
                        leadRepository.countActionByDate(
                                "NOT_INTERESTED", start, end
                        )
                )

                .convertedLeads(
                        leadRepository.countActionByDate(
                                "CONVERTED", start, end
                        )
                )

                .callbackLeads(
                        leadRepository.countActionByDate(
                                "CALLBACK_REQUESTED", start, end
                        )
                )

                .reEngagementLeads(
                        leadRepository.countActionByDate(
                                "RE_ENGAGEMENT", start, end
                        )
                )

                .build();
    }


    private long countStatus(
            List<Lead> leads,
            String status
    ) {

        if (
                leads == null
                        || leads.isEmpty()
                        || status == null
        ) {

            return 0L;
        }


        return leads
                .stream()

                .filter(lead ->
                        lead != null
                )

                .filter(lead ->
                        lead.getLeadStatus() != null
                )

                .filter(lead ->
                        lead.getLeadStatus()
                                .getStatusName() != null
                )

                .filter(lead ->
                        status.equalsIgnoreCase(
                                lead
                                        .getLeadStatus()
                                        .getStatusName()
                        )
                )

                .count();
    }


    // =====================================================
    // COUNT INCOMPLETE REMINDERS
    // =====================================================

    private long countIncompleteReminders(
            List<ReminderSchedule> reminders
    ) {

        if (
                reminders == null
                        || reminders.isEmpty()
        ) {

            return 0L;
        }


        return reminders
                .stream()

                .filter(reminder ->
                        reminder != null
                )

                .filter(reminder ->
                        !Boolean.TRUE.equals(
                                reminder.getIsCompleted()
                        )
                )

                .count();
    }
    private long countUniqueIncompletePersons(
            List<ReminderSchedule> reminders
    ) {

        if (
                reminders == null
                        || reminders.isEmpty()
        ) {

            return 0L;
        }


        return reminders
                .stream()

                // -----------------------------------------
                // Valid reminder
                // -----------------------------------------

                .filter(
                        reminder -> reminder != null
                )

                // -----------------------------------------
                // Only incomplete
                // -----------------------------------------

                .filter(
                        reminder ->
                                !Boolean.TRUE.equals(
                                        reminder.getIsCompleted()
                                )
                )

                // -----------------------------------------
                // Followup exists
                // -----------------------------------------

                .filter(
                        reminder ->
                                reminder.getFollowup() != null
                )

                // -----------------------------------------
                // Lead exists
                // -----------------------------------------

                .filter(
                        reminder ->
                                reminder
                                        .getFollowup()
                                        .getLead() != null
                )

                // -----------------------------------------
                // PERSON ID
                //
                // distinct() means:
                //
                // Same person = one count
                // -----------------------------------------

                .map(
                        reminder ->
                                reminder
                                        .getFollowup()
                                        .getLead()
                                        .getPersonId()
                )

                .filter(
                        personId ->
                                personId != null
                )

                .distinct()

                .count();
    }
}