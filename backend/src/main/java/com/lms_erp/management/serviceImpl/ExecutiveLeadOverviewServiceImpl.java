package com.lms_erp.management.serviceImpl;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.lead.entity.LeadStatusMaster;
import com.lms_erp.lead.repository.FollowupRepository;
import com.lms_erp.lead.repository.LeadAssignmentRepository;
import com.lms_erp.lead.repository.LeadRepository;
import com.lms_erp.lead.repository.LeadStatusMasterRepository;
import com.lms_erp.management.dto.ExecutiveLeadOverviewResponse;
import com.lms_erp.management.dto.ExecutiveLeadOverviewResponse.CounsellorRow;
import com.lms_erp.management.service.ExecutiveLeadOverviewService;
import com.lms_erp.management.service.ManagementWorkingDayService;
import com.lms_erp.management.service.ManagementWorkingPeriod;
import com.lms_erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

// Added by Shweta - 2026-11-24
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ExecutiveLeadOverviewServiceImpl
        implements ExecutiveLeadOverviewService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private static final Set<String> COUNSELLOR_ROLES =
            Set.of("COUNSELLOR", "COUNSELLOR_TEAM_LEAD");

    // All of these repositories / queries already exist in the lead module.
    private final EmployeeRepository employeeRepository;
    private final LeadRepository leadRepository;
    private final LeadStatusMasterRepository leadStatusRepository;
    private final LeadAssignmentRepository leadAssignmentRepository;
    private final FollowupRepository followupRepository;

    private final ManagementWorkingDayService workingDayService;
    private final CurrentUserService currentUserService;

    @Override
    // Changed by Srishti - 2026-12-08 - date range filter
    public ExecutiveLeadOverviewResponse getLeadOverview(String range) {

        requireManagementAccess();

        // Changed by Srishti - 2026-12-08 - period comes from the selected range
        ManagementWorkingPeriod period =
                workingDayService.resolvePeriod(range);

        LocalDateTime from = period.startDate().atStartOfDay();
        LocalDateTime toExclusive =
                period.endDate().plusDays(1).atStartOfDay();

        // ---------- lead status distribution ----------
        Map<String, Long> leadsByStatus = new LinkedHashMap<>();
        long newLeadsInPeriod = 0;

        for (LeadStatusMaster status : leadStatusRepository.findAll()) {

            String name = status.getStatusName();

            long total = leadRepository
                    .countByLeadStatus_StatusNameAndIsArchivedFalse(name);

            if (total > 0) {
                leadsByStatus.put(name, total);
            }

            newLeadsInPeriod += leadRepository
                    .countByLeadStatus_StatusNameAndCreatedAtBetweenAndIsArchivedFalse(
                            name,
                            from,
                            toExclusive.minusSeconds(1)
                    );
        }

        // ---------- per counsellor ----------
        Map<Long, Long> activeLeadsByEmployee = new HashMap<>();

        for (Object[] row : leadRepository.getEmployeeLeadCounts()) {
            activeLeadsByEmployee.put(
                    ((Number) row[0]).longValue(),
                    ((Number) row[1]).longValue()
            );
        }

        List<CounsellorRow> counsellors = new ArrayList<>();

        long totalScheduled = 0;
        long totalCompleted = 0;

        for (Employee employee : employeeRepository.findAllWithDetails()) {

            if (!isActiveCounsellor(employee)) {
                continue;
            }

            Long personId = employee.getPersonId();

            long assigned = leadAssignmentRepository
                    .countAssignmentsForEmployeeInPeriod(
                            personId, from, toExclusive);

            long converted = leadAssignmentRepository
                    .countConvertedAssignmentsForEmployeeInPeriod(
                            personId, from, toExclusive);

            long scheduled = followupRepository
                    .countEligibleFollowupsInPeriod(
                            personId, from, toExclusive);

            long completed = followupRepository
                    .countCompletedFollowupsInPeriod(
                            personId, from, toExclusive);

            totalScheduled += scheduled;
            totalCompleted += completed;

            counsellors.add(new CounsellorRow(
                    personId,
                    getEmployeeName(employee),
                    activeLeadsByEmployee.getOrDefault(personId, 0L),
                    assigned,
                    converted,
                    percentage(converted, assigned),
                    scheduled,
                    completed,
                    percentage(completed, scheduled)
            ));
        }

        counsellors.sort(
                Comparator.comparingLong(CounsellorRow::activeLeads)
                        .reversed()
        );

        long totalLeads = leadRepository.countByIsArchivedFalse();

        long convertedLeads =
                leadsByStatus.getOrDefault("CONVERTED", 0L);

        return new ExecutiveLeadOverviewResponse(
                period.startDate(),
                period.endDate(),
                // Changed by Srishti - 2026-12-08 - working days of the selected period
                workingDayService.countPeriodWorkingDays(period),
                totalLeads,
                newLeadsInPeriod,
                convertedLeads,
                totalScheduled,
                totalCompleted,
                percentage(totalCompleted, totalScheduled),
                leadsByStatus,
                counsellors
        );
    }

    // =====================================================
    // HELPERS
    // =====================================================

    private boolean isActiveCounsellor(Employee employee) {

        if (employee.getEmployeeStatus() == null
                || employee.getDesignation() == null
                || employee.getDesignation().getRole() == null) {
            return false;
        }

        String status = employee.getEmployeeStatus().getStatusName();
        String role = employee.getDesignation().getRole().getRoleName();

        return status != null
                && "ACTIVE".equalsIgnoreCase(status.trim())
                && role != null
                && COUNSELLOR_ROLES.contains(role.trim().toUpperCase());
    }

    private String getEmployeeName(Employee employee) {

        if (employee.getPerson() == null) {
            return "Employee " + employee.getPersonId();
        }

        String name = String.join(" ",
                Arrays.asList(
                                employee.getPerson().getFirstName(),
                                employee.getPerson().getMiddleName(),
                                employee.getPerson().getLastName()
                        ).stream()
                        .filter(Objects::nonNull)
                        .map(String::trim)
                        .filter(value -> !value.isBlank())
                        .toList());

        return name.isBlank()
                ? "Employee " + employee.getPersonId()
                : name;
    }

    private BigDecimal percentage(long numerator, long denominator) {

        if (denominator <= 0) {
            return null;
        }

        return BigDecimal.valueOf(numerator)
                .multiply(HUNDRED)
                .divide(BigDecimal.valueOf(denominator),
                        2, RoundingMode.HALF_UP)
                .min(HUNDRED);
    }

    private void requireManagementAccess() {

        if (!currentUserService.hasRole("MANAGEMENT")
                && !currentUserService.hasAdminAccess()
                && !currentUserService.hasRole("SUPER_ADMIN")) {

            throw HttpException.forbidden(
                    "Only MANAGEMENT, ADMIN or SUPER_ADMIN can access executive reports."
            );
        }
    }
}