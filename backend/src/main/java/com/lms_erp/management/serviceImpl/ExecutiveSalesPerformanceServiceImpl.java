package com.lms_erp.management.serviceImpl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.employee.repository.HolidayRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.management.dto.analytics.ExecutiveSalesPerformanceResponse;
import com.lms_erp.management.dto.analytics.ExecutiveSalesPerformanceResponse;
import com.lms_erp.management.service.*;
import com.lms_erp.sales.entity.SalesInterview;
import com.lms_erp.sales.repository.SalesInterviewRepository;
import com.lms_erp.security.CurrentUserService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;

import java.util.*;

import java.util.stream.Collectors;

// Added by Shweta - 2026-11-20
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ExecutiveSalesPerformanceServiceImpl
        implements ExecutiveSalesPerformanceService {

    private final EmployeeRepository employeeRepository;

    private final SalesInterviewRepository salesInterviewRepository;

    private final HolidayRepository holidayRepository;

    private final ManagementWorkingDayService workingDayService;

    private final CurrentUserService currentUserService;


    @Override
    public ExecutiveSalesPerformanceResponse
    // Changed by Srishti - 2026-12-08 - date range filter
    getCurrent15WorkingDaySalesPerformance(String range) {

        requireHrAccess();

        // -----------------------------------------
        // 1. REPORTING PERIOD
        // -----------------------------------------

        // Changed by Srishti - 2026-12-08 - period comes from the selected range
        ManagementWorkingPeriod period =
                workingDayService.resolvePeriod(range);

        LocalDate fromDate = period.startDate();

        LocalDate toDate = period.endDate();

        LocalDateTime fromDateTime =
                fromDate.atStartOfDay();

        LocalDateTime toDateTimeExclusive =
                toDate.plusDays(1).atStartOfDay();

        // -----------------------------------------
        // 2. UPCOMING INTERVIEW PERIOD
        // Next 15 calendar days, UTC
        // -----------------------------------------

        LocalDateTime now = UtcDateTime.now();

        LocalDate upcomingFromDate = now.toLocalDate();

        LocalDate upcomingToDate =
                upcomingFromDate.plusDays(14);

        LocalDateTime upcomingToExclusive =
                upcomingToDate.plusDays(1).atStartOfDay();

        // -----------------------------------------
        // 3. GET ACTIVE SALES EMPLOYEES
        // -----------------------------------------

        List<Employee> salesEmployees =
                employeeRepository.findAllWithDetails()
                        .stream()
                        .filter(this::isActiveSalesEmployee)
                        .sorted(
                                Comparator.comparing(
                                        this::getEmployeeName,
                                        String.CASE_INSENSITIVE_ORDER
                                )
                        )
                        .toList();

        List<LocalDate> workingDates =
                getWorkingDates(period);

        if (salesEmployees.isEmpty()) {

            return buildEmptyResponse(
                    period,
                    workingDates,
                    upcomingFromDate,
                    upcomingToDate
            );
        }

        List<Long> salesPersonIds =
                salesEmployees.stream()
                        .map(Employee::getPersonId)
                        .toList();

        Map<Long, EmployeeAccumulator> employeeMap =
                new LinkedHashMap<>();

        for (Employee employee : salesEmployees) {

            employeeMap.put(
                    employee.getPersonId(),
                    new EmployeeAccumulator(
                            employee,
                            workingDates
                    )
            );
        }

        // -----------------------------------------
        // 4. COMPLETED INTERVIEWS
        // Latest 15 company working days
        // -----------------------------------------

        List<SalesInterview> completedInterviews =
                salesInterviewRepository
                        .findCompletedInterviewsForSalesEmployees(
                                salesPersonIds,
                                fromDateTime,
                                toDateTimeExclusive
                        );

        Set<Long> companyInterviewedCandidates =
                new HashSet<>();

        for (SalesInterview interview : completedInterviews) {

            Long salesPersonId =
                    interview.getSalesPerson().getPersonId();

            EmployeeAccumulator accumulator =
                    employeeMap.get(salesPersonId);

            if (accumulator == null
                    || interview.getScheduledEnd() == null) {
                continue;
            }

            LocalDate activityDate =
                    interview.getScheduledEnd().toLocalDate();

            DailyAccumulator daily =
                    accumulator.daily.get(activityDate);

            if (daily == null) {
                continue;
            }

            String result =
                    normalizeResult(interview.getResult());

            Long candidatePersonId =
                    interview.getStudent().getPersonId();

            accumulator.completedInterviewRecords++;

            daily.completedInterviewRecords++;

            // Same candidate can attend multiple rounds.
            // Interview records and unique candidates are separate.
            if (isCandidateInterviewed(result)) {

                accumulator.interviewedCandidateIds.add(
                        candidatePersonId
                );

                daily.interviewedCandidateIds.add(
                        candidatePersonId
                );

                companyInterviewedCandidates.add(
                        candidatePersonId
                );
            }

            if ("SELECTED".equals(result)) {

                accumulator.selectedInterviews++;

                daily.selectedInterviews++;

            } else if ("REJECTED".equals(result)
                    || "FAILED".equals(result)) {

                accumulator.rejectedInterviews++;

                daily.rejectedInterviews++;
            }

            if ("CANDIDATE_NO_SHOW".equals(result)) {

                accumulator.candidateNoShows++;

                daily.candidateNoShows++;
            }

            if ("PENDING".equals(result)) {

                accumulator.pendingFeedbackCount++;
            }
        }

        // -----------------------------------------
        // 5. CONFIRMED PLACEMENTS
        // -----------------------------------------

        List<SalesInterview> placementInterviews =
                salesInterviewRepository
                        .findConfirmedPlacementsForSalesEmployees(
                                salesPersonIds,
                                fromDate,
                                toDate
                        );

        Set<Long> companyPlacedCandidates =
                new HashSet<>();

        for (SalesInterview interview : placementInterviews) {

            Long salesPersonId =
                    interview.getSalesPerson().getPersonId();

            EmployeeAccumulator accumulator =
                    employeeMap.get(salesPersonId);

            if (accumulator == null
                    || interview.getOfferReceivedDate() == null) {
                continue;
            }

            Long candidatePersonId =
                    interview.getStudent().getPersonId();

            LocalDate placementDate =
                    interview.getOfferReceivedDate();

            ExecutiveSalesPerformanceResponse.Placement placement =
                    new ExecutiveSalesPerformanceResponse.Placement(
                            interview.getInterviewId(),
                            candidatePersonId,
                            getCandidateName(interview),
                            interview.getClientCompanyName(),
                            placementDate
                    );

            // One candidate is counted once per Sales employee.
            accumulator.placementsByCandidate.putIfAbsent(
                    candidatePersonId,
                    placement
            );

            DailyAccumulator daily =
                    accumulator.daily.get(placementDate);

            if (daily != null) {

                daily.placedCandidateIds.add(
                        candidatePersonId
                );
            }

            companyPlacedCandidates.add(candidatePersonId);
        }

        // -----------------------------------------
        // 6. ALL-TIME CONFIRMED PLACEMENTS
        // -----------------------------------------

        Map<Long, Long> allTimePlacementCounts =
                new HashMap<>();

        for (Object[] row :
                salesInterviewRepository
                        .countAllTimeConfirmedPlacementsBySalesEmployee(
                                salesPersonIds
                        )) {

            Long personId =
                    ((Number) row[0]).longValue();

            long placementCount =
                    ((Number) row[1]).longValue();

            allTimePlacementCounts.put(
                    personId,
                    placementCount
            );
        }

        // -----------------------------------------
        // 7. UPCOMING INTERVIEWS
        // Only ACTIVE assignment interviews
        // -----------------------------------------

        List<SalesInterview> upcomingInterviews =
                salesInterviewRepository
                        .findUpcomingInterviewsForSalesEmployees(
                                salesPersonIds,
                                now,
                                upcomingToExclusive
                        );

        for (SalesInterview interview : upcomingInterviews) {

            Long salesPersonId =
                    interview.getSalesPerson().getPersonId();

            EmployeeAccumulator accumulator =
                    employeeMap.get(salesPersonId);

            if (accumulator == null) {
                continue;
            }

            accumulator.upcomingInterviewDetails.add(
                    new ExecutiveSalesPerformanceResponse.UpcomingInterview(
                            interview.getInterviewId(),
                            interview.getStudent().getPersonId(),
                            getCandidateName(interview),
                            interview.getClientCompanyName(),
                            interview.getRoundType() == null
                                    ? null
                                    : interview.getRoundType().name(),
                            interview.getScheduledStart(),
                            interview.getScheduledEnd()
                    )
            );
        }

        // -----------------------------------------
        // 8. BUILD EMPLOYEE RESPONSE
        // -----------------------------------------

        List<ExecutiveSalesPerformanceResponse.EmployeePerformance>
                employeeRows = new ArrayList<>();

        for (EmployeeAccumulator accumulator :
                employeeMap.values()) {

            long allTimePlacements =
                    allTimePlacementCounts.getOrDefault(
                            accumulator.employee.getPersonId(),
                            0L
                    );

            employeeRows.add(
                    accumulator.toResponse(allTimePlacements)
            );
        }

        // -----------------------------------------
        // 9. COMPANY DAILY ACTIVITY
        // -----------------------------------------

        List<ExecutiveSalesPerformanceResponse.DailyActivityPoint>
                companyDailyActivity =
                buildCompanyDailyActivity(
                        workingDates,
                        employeeMap.values()
                );

        long totalCompletedInterviews =
                employeeRows.stream()
                        .mapToLong(
                                ExecutiveSalesPerformanceResponse.EmployeePerformance::
                                        completedInterviewRecords
                        )
                        .sum();

        long totalSelected =
                employeeRows.stream()
                        .mapToLong(
                                ExecutiveSalesPerformanceResponse.EmployeePerformance::
                                        selectedInterviews
                        )
                        .sum();

        long totalRejected =
                employeeRows.stream()
                        .mapToLong(
                                ExecutiveSalesPerformanceResponse.EmployeePerformance::
                                        rejectedInterviews
                        )
                        .sum();

        long totalUpcoming =
                employeeRows.stream()
                        .mapToLong(
                                ExecutiveSalesPerformanceResponse.EmployeePerformance::
                                        upcomingInterviews
                        )
                        .sum();

        long totalAllTimePlacements =
                employeeRows.stream()
                        .mapToLong(
                                ExecutiveSalesPerformanceResponse.EmployeePerformance::
                                        allTimePlacedCandidates
                        )
                        .sum();

        // -----------------------------------------
        // 10. FINAL RESPONSE
        // -----------------------------------------

        return new ExecutiveSalesPerformanceResponse(

                fromDate,
                toDate,
                workingDates.size(),

                upcomingFromDate,
                upcomingToDate,

                employeeRows.size(),

                totalCompletedInterviews,
                companyInterviewedCandidates.size(),

                totalSelected,
                totalRejected,

                companyPlacedCandidates.size(),
                totalAllTimePlacements,

                totalUpcoming,

                companyDailyActivity,
                employeeRows
        );
    }


    // =====================================================
    // ACTIVE SALES EMPLOYEE
    // =====================================================

    private boolean isActiveSalesEmployee(Employee employee) {

        if (employee == null
                || employee.getEmployeeStatus() == null
                || employee.getDesignation() == null
                || employee.getDesignation().getRole() == null) {

            return false;
        }

        String employeeStatus =
                employee.getEmployeeStatus().getStatusName();

        String roleName =
                employee.getDesignation()
                        .getRole()
                        .getRoleName();

        return "ACTIVE".equalsIgnoreCase(
                employeeStatus == null
                        ? ""
                        : employeeStatus.trim()
        )
                && "TEAMSALES".equalsIgnoreCase(
                roleName == null
                        ? ""
                        : roleName.trim()
        );
    }


    // =====================================================
    // CANDIDATE INTERVIEWED RULE
    // =====================================================

    private boolean isCandidateInterviewed(String result) {

        return !"CANDIDATE_NO_SHOW".equals(result)
                && !"INTERVIEWER_NO_SHOW".equals(result)
                && !"INTERVIEW_RESCHEDULED".equals(result);
    }


    private String normalizeResult(String result) {

        return result == null
                ? "PENDING"
                : result.trim().toUpperCase(Locale.ROOT);
    }


    // =====================================================
    // WORKING DATES
    // =====================================================

    private List<LocalDate> getWorkingDates(
            ManagementWorkingPeriod period
    ) {

        Set<LocalDate> holidays =
                holidayRepository.findAll()
                        .stream()
                        .map(holiday -> holiday.getHolidayDate())
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());

        return period.startDate()
                .datesUntil(period.endDate().plusDays(1))
                .filter(date ->
                        date.getDayOfWeek() != DayOfWeek.SATURDAY
                                && date.getDayOfWeek() != DayOfWeek.SUNDAY
                )
                .filter(date -> !holidays.contains(date))
                .toList();
    }


    // =====================================================
    // PERSON NAME
    // =====================================================

    private String getEmployeeName(Employee employee) {

        if (employee.getPerson() == null) {
            return "Employee " + employee.getPersonId();
        }

        return joinName(
                employee.getPerson().getFirstName(),
                employee.getPerson().getMiddleName(),
                employee.getPerson().getLastName()
        );
    }


    private String getCandidateName(SalesInterview interview) {

        if (interview.getStudent() == null) {
            return "Candidate";
        }

        return joinName(
                interview.getStudent().getFirstName(),
                interview.getStudent().getMiddleName(),
                interview.getStudent().getLastName()
        );
    }


    private String joinName(
            String firstName,
            String middleName,
            String lastName
    ) {

        return Arrays.asList(
                        firstName,
                        middleName,
                        lastName
                )
                .stream()
                .filter(value ->
                        value != null && !value.isBlank()
                )
                .map(String::trim)
                .collect(Collectors.joining(" "));
    }


    // =====================================================
    // COMPANY DAILY ACTIVITY
    // =====================================================

    private List<ExecutiveSalesPerformanceResponse.DailyActivityPoint>
    buildCompanyDailyActivity(
            List<LocalDate> workingDates,
            Collection<EmployeeAccumulator> employees
    ) {

        List<ExecutiveSalesPerformanceResponse.DailyActivityPoint> result =
                new ArrayList<>();

        for (LocalDate date : workingDates) {

            long completedInterviews = 0;
            long selected = 0;
            long rejected = 0;
            long candidateNoShows = 0;

            Set<Long> candidates = new HashSet<>();
            Set<Long> placedCandidates = new HashSet<>();

            for (EmployeeAccumulator employee : employees) {

                DailyAccumulator daily =
                        employee.daily.get(date);

                if (daily == null) {
                    continue;
                }

                completedInterviews +=
                        daily.completedInterviewRecords;

                selected += daily.selectedInterviews;

                rejected += daily.rejectedInterviews;

                candidateNoShows += daily.candidateNoShows;

                candidates.addAll(
                        daily.interviewedCandidateIds
                );

                placedCandidates.addAll(
                        daily.placedCandidateIds
                );
            }

            result.add(
                    new ExecutiveSalesPerformanceResponse.DailyActivityPoint(
                            date,
                            completedInterviews,
                            candidates.size(),
                            selected,
                            rejected,
                            candidateNoShows,
                            placedCandidates.size()
                    )
            );
        }

        return result;
    }


    // =====================================================
    // EMPTY RESPONSE
    // =====================================================

    private ExecutiveSalesPerformanceResponse buildEmptyResponse(
            ManagementWorkingPeriod period,
            List<LocalDate> workingDates,
            LocalDate upcomingFromDate,
            LocalDate upcomingToDate
    ) {

        List<ExecutiveSalesPerformanceResponse.DailyActivityPoint> daily =
                workingDates.stream()
                        .map(date ->
                                new ExecutiveSalesPerformanceResponse.DailyActivityPoint(
                                        date, 0, 0, 0, 0, 0, 0
                                )
                        )
                        .toList();

        return new ExecutiveSalesPerformanceResponse(
                period.startDate(),
                period.endDate(),
                workingDates.size(),

                upcomingFromDate,
                upcomingToDate,

                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,

                daily,
                List.of()
        );
    }


    // =====================================================
    // ACCESS CONTROL
    // =====================================================
// Added by Shweta - 2026-11-24
    private void requireHrAccess() {

        if (!currentUserService.hasRole("MANAGEMENT")
                && !currentUserService.hasAdminAccess()
                && !currentUserService.hasRole("SUPER_ADMIN")) {

            throw HttpException.forbidden(
                    "Only MANAGEMENT, ADMIN or SUPER_ADMIN can access Sales performance analytics."
            );
        }
    }

    // =====================================================
    // INTERNAL ACCUMULATORS
    // =====================================================

    private static class EmployeeAccumulator {

        private final Employee employee;

        private long completedInterviewRecords;

        private long selectedInterviews;

        private long rejectedInterviews;

        private long candidateNoShows;

        private long pendingFeedbackCount;

        private final Set<Long> interviewedCandidateIds =
                new HashSet<>();

        private final Map<Long, ExecutiveSalesPerformanceResponse.Placement>
                placementsByCandidate = new LinkedHashMap<>();

        private final List<ExecutiveSalesPerformanceResponse.UpcomingInterview>
                upcomingInterviewDetails = new ArrayList<>();

        private final Map<LocalDate, DailyAccumulator> daily =
                new LinkedHashMap<>();

        private EmployeeAccumulator(
                Employee employee,
                List<LocalDate> workingDates
        ) {

            this.employee = employee;

            for (LocalDate date : workingDates) {
                daily.put(date, new DailyAccumulator());
            }
        }


        private ExecutiveSalesPerformanceResponse.EmployeePerformance
        toResponse(long allTimePlacedCandidates) {

            List<ExecutiveSalesPerformanceResponse.DailyActivityPoint>
                    dailyRows =
                    daily.entrySet()
                            .stream()
                            .map(entry -> {

                                DailyAccumulator value =
                                        entry.getValue();

                                return new ExecutiveSalesPerformanceResponse
                                        .DailyActivityPoint(
                                        entry.getKey(),
                                        value.completedInterviewRecords,
                                        value.interviewedCandidateIds.size(),
                                        value.selectedInterviews,
                                        value.rejectedInterviews,
                                        value.candidateNoShows,
                                        value.placedCandidateIds.size()
                                );
                            })
                            .toList();

            List<ExecutiveSalesPerformanceResponse.UpcomingInterview>
                    upcoming =
                    upcomingInterviewDetails.stream()
                            .sorted(
                                    Comparator.comparing(
                                            ExecutiveSalesPerformanceResponse
                                                    .UpcomingInterview::
                                                    scheduledStart
                                    )
                            )
                            .toList();

            List<ExecutiveSalesPerformanceResponse.Placement>
                    placements =
                    placementsByCandidate.values()
                            .stream()
                            .sorted(
                                    Comparator.comparing(
                                            ExecutiveSalesPerformanceResponse
                                                    .Placement::
                                                    offerReceivedDate
                                    ).reversed()
                            )
                            .toList();

            return new ExecutiveSalesPerformanceResponse.EmployeePerformance(

                    employee.getPersonId(),

                    employee.getEmployeeCode(),

                    getName(employee),

                    employee.getDepartment() == null
                            ? null
                            : employee.getDepartment().getDepartmentName(),

                    employee.getDesignation() == null
                            ? null
                            : employee.getDesignation().getDesignationName(),

                    completedInterviewRecords,

                    interviewedCandidateIds.size(),

                    selectedInterviews,

                    rejectedInterviews,

                    candidateNoShows,

                    pendingFeedbackCount,

                    placementsByCandidate.size(),

                    allTimePlacedCandidates,

                    upcoming.size(),

                    dailyRows,

                    upcoming,

                    placements
            );
        }


        private static String getName(Employee employee) {

            if (employee.getPerson() == null) {
                return "Employee " + employee.getPersonId();
            }

            return Arrays.asList(
                            employee.getPerson().getFirstName(),
                            employee.getPerson().getMiddleName(),
                            employee.getPerson().getLastName()
                    )
                    .stream()
                    .filter(value ->
                            value != null && !value.isBlank()
                    )
                    .map(String::trim)
                    .collect(Collectors.joining(" "));
        }
    }


    private static class DailyAccumulator {

        private long completedInterviewRecords;

        private long selectedInterviews;

        private long rejectedInterviews;

        private long candidateNoShows;

        private final Set<Long> interviewedCandidateIds =
                new HashSet<>();

        private final Set<Long> placedCandidateIds =
                new HashSet<>();
    }
}