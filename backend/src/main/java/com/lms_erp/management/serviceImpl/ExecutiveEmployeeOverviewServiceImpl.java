package com.lms_erp.management.serviceImpl;

import com.lms_erp.attendance.enums.EmployeeAttendanceStatus;
import com.lms_erp.attendance.repository.EmployeeAttendanceRepository;
import com.lms_erp.batch.repository.BatchCurriculumTopicProgressRepository;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.management.dto.ExecutiveEmployeeOverviewResponse;
import com.lms_erp.management.dto.ExecutiveEmployeeOverviewResponse.EmployeeRow;
import com.lms_erp.management.dto.ExecutiveLeadOverviewResponse;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse.PerformanceDistribution;
import com.lms_erp.management.service.ExecutiveEmployeeOverviewService;
import com.lms_erp.management.service.ExecutiveLeadOverviewService;
import com.lms_erp.management.service.ManagementWorkingDayService;
import com.lms_erp.management.service.ManagementWorkingPeriod;
import com.lms_erp.sales.repository.SalesInterviewRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.repository.StudentAssessmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

// Added by Shweta - 2026-11-24
// Updated by Shweta - 2026-11-25 : role based performance
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ExecutiveEmployeeOverviewServiceImpl
        implements ExecutiveEmployeeOverviewService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    // Same cut-offs as the candidate categories (9 / 7 / 5 out of 10),
    // expressed on a 0-100 scale.
    private static final BigDecimal EXCELLENT_FROM = new BigDecimal("90");
    private static final BigDecimal GOOD_FROM = new BigDecimal("70");
    private static final BigDecimal AVERAGE_FROM = new BigDecimal("50");

    // Sales has no natural denominator, so the score is measured against
    // this target (interviews scheduled per working day). Change here.
    private static final double SALES_INTERVIEWS_PER_WORKING_DAY = 1.0;

    private final EmployeeRepository employeeRepository;
    private final EmployeeAttendanceRepository employeeAttendanceRepository;

    // Existing repositories / services, only grouped queries were added.
    private final SalesInterviewRepository salesInterviewRepository;
    private final BatchCurriculumTopicProgressRepository topicProgressRepository;
    private final StudentAssessmentRepository assessmentRepository;
    private final ExecutiveLeadOverviewService leadOverviewService;

    private final ManagementWorkingDayService workingDayService;
    private final CurrentUserService currentUserService;

    @Override
    // Changed by Srishti - 2026-12-08 - date range filter (fixed WORKING_DAYS = 15 removed)
    public ExecutiveEmployeeOverviewResponse getEmployeeOverview(String range) {

        requireManagementAccess();

        // Changed by Srishti - 2026-12-08 - period comes from the selected range
        ManagementWorkingPeriod period =
                workingDayService.resolvePeriod(range);

        int workingDays = workingDayService.countPeriodWorkingDays(period);

        List<Employee> activeEmployees =
                employeeRepository.findAllWithDetails()
                        .stream()
                        .filter(this::isActive)
                        .toList();

        // One grouped query instead of one query per employee.
        Map<Long, Long> presentByEmployee = new HashMap<>();

        for (Object[] row :
                employeeAttendanceRepository
                        .countByEmployeeAndStatusBetween(
                                period.startDate(),
                                period.endDate(),
                                EmployeeAttendanceStatus.PRESENT
                        )) {

            presentByEmployee.put(
                    ((Number) row[0]).longValue(),
                    ((Number) row[1]).longValue()
            );
        }

        // Changed by Srishti - 2026-12-08 - range passed on to the counsellor report
        RoleMetrics metrics = loadRoleMetrics(period, range);

        List<EmployeeRow> rows = new ArrayList<>();

        long totalPresent = 0;
        long totalEligible = 0;

        BigDecimal scoreTotal = BigDecimal.ZERO;
        long scored = 0;

        long excellent = 0;
        long good = 0;
        long average = 0;
        long poor = 0;
        long unscored = 0;

        for (Employee employee : activeEmployees) {

            long eligible = countEligibleDays(employee, period);

            // Attendance can never exceed the eligible working days.
            long present = Math.min(
                    presentByEmployee.getOrDefault(
                            employee.getPersonId(), 0L
                    ),
                    eligible
            );

            totalPresent += present;
            totalEligible += eligible;

            BigDecimal attendance = percentage(present, eligible);


            Score outcome = scoreFor(employee, metrics, workingDays);

            BigDecimal performance;
            String basis;
            String detail;

            if (outcome != null) {
                performance = outcome.percentage();
                basis = outcome.basis();
                detail = outcome.detail();
            } else {
                performance = attendance;
                basis = attendance == null ? null : "Attendance";
                detail = attendance == null
                        ? null
                        : present + " of " + eligible + " working days";
            }

            String category = categoryFor(performance);

            switch (category) {
                case "EXCELLENT" -> excellent++;
                case "GOOD" -> good++;
                case "AVERAGE" -> average++;
                case "POOR" -> poor++;
                default -> unscored++;
            }

            if (performance != null) {
                scoreTotal = scoreTotal.add(performance);
                scored++;
            }

            rows.add(new EmployeeRow(
                    employee.getPersonId(),
                    employee.getEmployeeCode(),
                    getEmployeeName(employee),
                    employee.getDepartment() == null
                            ? null
                            : employee.getDepartment().getDepartmentName(),
                    employee.getDesignation() == null
                            ? null
                            : employee.getDesignation().getDesignationName(),
                    performance,
                    category,
                    basis,
                    detail,
                    present,
                    eligible,
                    attendance
            ));
        }

        rows.sort(Comparator.comparing(
                EmployeeRow::employeeName,
                String.CASE_INSENSITIVE_ORDER
        ));

        return new ExecutiveEmployeeOverviewResponse(
                period.startDate(),
                period.endDate(),
                workingDays,
                rows.size(),
                scored,
                scored == 0
                        ? null
                        : scoreTotal.divide(
                        BigDecimal.valueOf(scored),
                        2,
                        RoundingMode.HALF_UP
                ),
                percentage(totalPresent, totalEligible),
                new PerformanceDistribution(
                        excellent, good, average, poor, unscored
                ),
                rows
        );
    }

    // =====================================================
    // ROLE BASED PERFORMANCE
    // =====================================================

    private record Score(
            BigDecimal percentage,
            String basis,
            String detail
    ) {}

    // personId -> {total, done}
    private record RoleMetrics(
            Map<Long, long[]> salesScheduled,
            Map<Long, long[]> coordinator,
            Map<Long, long[]> teamLead,
            Map<Long, long[]> trainer,
            Map<Long, long[]> externalTrainer,
            Map<Long, ExecutiveLeadOverviewResponse.CounsellorRow> counsellors
    ) {}

    // Changed by Srishti - 2026-12-08 - range parameter added
    private RoleMetrics loadRoleMetrics(ManagementWorkingPeriod period, String range) {

        LocalDateTime from = period.startDate().atStartOfDay();
        LocalDateTime toExclusive =
                period.endDate().plusDays(1).atStartOfDay();

        Map<Long, ExecutiveLeadOverviewResponse.CounsellorRow> counsellors =
                new HashMap<>();

        for (ExecutiveLeadOverviewResponse.CounsellorRow row
                : leadOverviewService.getLeadOverview(range).counsellors()) {
            counsellors.put(row.personId(), row);
        }

        return new RoleMetrics(
                toMap(salesInterviewRepository
                        .countScheduledBySalesPerson(from, toExclusive), false),
                toMap(salesInterviewRepository
                        .countCoordinatorWork(from, toExclusive), true),
                toMap(salesInterviewRepository
                        .countCoordinatorAllocationByTeamLead(from, toExclusive), true),
                toMap(topicProgressRepository.countTopicsByTrainer(), true),
                toMap(assessmentRepository.countByEvaluatorInPeriod(
                        "EXTERNAL_TRAINER", from, toExclusive), true),
                counsellors
        );
    }

    // Rows are [personId, total] or [personId, total, done].
    private Map<Long, long[]> toMap(List<Object[]> rows, boolean hasDone) {

        Map<Long, long[]> result = new HashMap<>();

        for (Object[] row : rows) {
            result.put(
                    ((Number) row[0]).longValue(),
                    new long[]{
                            ((Number) row[1]).longValue(),
                            hasDone && row[2] != null
                                    ? ((Number) row[2]).longValue()
                                    : 0L
                    }
            );
        }

        return result;
    }

    /*
     * One place that decides how each role is scored.
     *   Sales (TEAMSALES)         interviews scheduled vs target
     *   Counsellor                follow-up completion
     *   Trainer                   course topics completed
     *   Interview Coordinator     interviews completed
     *   External Trainer          assessments completed
     *   Sales Team Lead           interviews allocated to a coordinator
     *   Everything else           null -> attendance (caller)
     */
    // Changed by Srishti - 2026-12-08 - workingDays parameter added (was fixed 15)
    private Score scoreFor(Employee employee, RoleMetrics metrics, int workingDays) {

        Long id = employee.getPersonId();

        switch (normalizedRole(employee)) {

            case "TEAMSALES": {
                long[] value = metrics.salesScheduled().get(id);
                long scheduled = value == null ? 0 : value[0];
                // Changed by Srishti - 2026-12-08 - sales target uses the real working days of the period
                long target = Math.max(1, Math.round(
                        SALES_INTERVIEWS_PER_WORKING_DAY * workingDays));

                return new Score(
                        percentage(Math.min(scheduled, target), target),
                        "Interviews scheduled",
                        scheduled + " scheduled · target " + target
                );
            }

            case "COUNSELLOR":
            case "COUNSELLORTEAMLEAD": {
                ExecutiveLeadOverviewResponse.CounsellorRow row =
                        metrics.counsellors().get(id);

                if (row == null
                        || row.followupCompletionPercentage() == null) {
                    return null;
                }

                return new Score(
                        row.followupCompletionPercentage(),
                        "Follow-up completion",
                        row.followupsCompleted() + " of "
                                + row.followupsScheduled() + " follow-ups"
                );
            }

            case "TRAINER":
            case "CLASSTRAINER":
                return ratio(metrics.trainer().get(id),
                        "Course completion", "topics completed");

            case "INTERVIEWCOORDINATOR":
                return ratio(metrics.coordinator().get(id),
                        "Interviews completed", "interviews completed");

            case "EXTERNALTRAINER":
                return ratio(metrics.externalTrainer().get(id),
                        "Assessments taken", "assessments completed");

            case "TEAMLEAD":
                return ratio(metrics.teamLead().get(id),
                        "Work completed", "interviews given a coordinator");

            default:
                return null;
        }
    }

    private Score ratio(long[] value, String basis, String unit) {

        if (value == null || value[0] <= 0) {
            return null;
        }

        return new Score(
                percentage(value[1], value[0]),
                basis,
                value[1] + " of " + value[0] + " " + unit
        );
    }

    // "ROLE_Interview_Coordinator" -> "INTERVIEWCOORDINATOR"
    private String normalizedRole(Employee employee) {

        if (employee.getDesignation() == null
                || employee.getDesignation().getRole() == null
                || employee.getDesignation().getRole().getRoleName() == null) {
            return "";
        }

        return employee.getDesignation().getRole().getRoleName()
                .toUpperCase()
                .replace("ROLE_", "")
                .replace("_", "")
                .replace(" ", "")
                .trim();
    }

    private String categoryFor(BigDecimal percentage) {

        if (percentage == null) return "UNSCORED";
        if (percentage.compareTo(EXCELLENT_FROM) >= 0) return "EXCELLENT";
        if (percentage.compareTo(GOOD_FROM) >= 0) return "GOOD";
        if (percentage.compareTo(AVERAGE_FROM) >= 0) return "AVERAGE";
        return "POOR";
    }

    // =====================================================
    // ATTENDANCE
    // =====================================================

    // The existing working-day service already removes weekends,
    // holidays and approved leave for the employee.
    private long countEligibleDays(
            Employee employee,
            ManagementWorkingPeriod period
    ) {

        LocalDate start = period.startDate();

        if (employee.getJoiningDate() != null
                && employee.getJoiningDate().isAfter(start)) {
            start = employee.getJoiningDate();
        }

        if (start.isAfter(period.endDate())) {
            return 0;
        }

        return workingDayService.countEmployeeEligibleWorkingDays(
                employee.getPersonId(),
                start,
                period.endDate()
        );
    }

    // =====================================================
    // HELPERS
    // =====================================================

    private boolean isActive(Employee employee) {

        return employee.getEmployeeStatus() != null
                && employee.getEmployeeStatus().getStatusName() != null
                && "ACTIVE".equalsIgnoreCase(
                employee.getEmployeeStatus().getStatusName().trim()
        );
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
                .divide(
                        BigDecimal.valueOf(denominator),
                        2,
                        RoundingMode.HALF_UP
                )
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