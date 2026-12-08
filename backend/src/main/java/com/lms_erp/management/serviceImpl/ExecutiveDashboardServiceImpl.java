package com.lms_erp.management.serviceImpl;

import com.lms_erp.attendance.enums.AttendanceStatus;
import com.lms_erp.attendance.repository.StudentAttendanceRepository;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.management.dto.ExecutiveActivityTrendPoint;
import com.lms_erp.management.dto.ExecutiveActivityTrendResponse;
import com.lms_erp.management.dto.ExecutiveOverviewResponse;
import com.lms_erp.management.service.*;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.enums.StudentAssessmentStatus;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentApplicationStageHistoryRepository;
import com.lms_erp.student.repository.StudentAssessmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Added by Shweta - 2026-11-24
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ExecutiveDashboardServiceImpl implements ExecutiveDashboardService {

    private static final BigDecimal HUNDRED =
            new BigDecimal("100");

    private final EmployeeRepository employeeRepository;
    private final StudentApplicationRepository applicationRepository;
    private final StudentApplicationStageHistoryRepository stageHistoryRepository;
    private final StudentAssessmentRepository assessmentRepository;
    private final StudentAttendanceRepository attendanceRepository;

    private final ManagementWorkingDayService workingDayService;
    private final CurrentUserService currentUserService;

    @Override
    // Changed by Srishti - 2026-12-08 - date range filter
    public ExecutiveOverviewResponse getDashboard(String range) {

        requireManagementAccess();

        // Changed by Srishti - 2026-12-08 - period comes from the selected range
        ManagementWorkingPeriod period =
                workingDayService.resolvePeriod(range);

        Map<String, Long> candidatesByStage =
                new LinkedHashMap<>();

        for (Object[] row :
                applicationRepository.countCandidatesByCurrentStage()) {

            String stage = (String) row[0];
            long count = ((Number) row[1]).longValue();

            candidatesByStage.put(stage, count);
        }

        Map<String, List<String>> candidateNamesByStage =
                new LinkedHashMap<>();

        for (Object[] row :
                applicationRepository.findCandidateNamesByCurrentStage()) {

            String stage = (String) row[0];
            String candidateName = (String) row[1];

            candidateNamesByStage
                    .computeIfAbsent(stage, key -> new ArrayList<>())
                    .add(candidateName);
        }

        long totalAssessments =
                assessmentRepository.count();

        long completedAssessments =
                assessmentRepository.countByStatus(
                        StudentAssessmentStatus.COMPLETED
                );

        // Candidate attendance: only company working days are counted,
        // so a record marked on a holiday or weekend cannot distort
        // the percentage.
        long totalAttendance = 0;
        long presentAttendance = 0;

        for (Object[] row :
                attendanceRepository.countByDateAndStatusBetween(
                        period.startDate(),
                        period.endDate()
                )) {

            LocalDate date = (LocalDate) row[0];

            if (workingDayService.countWorkingDays(date, date) == 0) {
                continue;
            }

            long count = ((Number) row[2]).longValue();

            totalAttendance += count;

            if (row[1] == AttendanceStatus.PRESENT) {
                presentAttendance += count;
            }
        }

        return new ExecutiveOverviewResponse(
                period.startDate(),
                period.endDate(),
                // Changed by Srishti - 2026-12-08 - working days of the selected period
                workingDayService.countPeriodWorkingDays(period),

                employeeRepository.countByEmployeeStatus_StatusName(
                        "ACTIVE"
                ),

                applicationRepository.count(),
                candidatesByStage,
                candidateNamesByStage,

                totalAssessments,
                completedAssessments,
                percentage(completedAssessments, totalAssessments),

                totalAttendance,
                presentAttendance,
                percentage(presentAttendance, totalAttendance)
        );
    }

    @Override
    // Changed by Srishti - 2026-12-08 - date range filter
    public ExecutiveActivityTrendResponse getPerformanceTrend(String range) {

        requireManagementAccess();

        // Changed by Srishti - 2026-12-08 - period comes from the selected range
        ManagementWorkingPeriod period =
                workingDayService.resolvePeriod(range);

        List<ExecutiveActivityTrendPoint> dailyPoints =
                period.startDate()
                        .datesUntil(period.endDate().plusDays(1))
                        .filter(date ->
                                workingDayService.countWorkingDays(
                                        date,
                                        date
                                ) > 0
                        )
                        .map(this::calculateDailyPoint)
                        .toList();

        return new ExecutiveActivityTrendResponse(
                period.startDate(),
                period.endDate(),
                dailyPoints.size(),
                dailyPoints
        );
    }

    private ExecutiveActivityTrendPoint calculateDailyPoint(
            LocalDate date
    ) {

        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();

        long applications =
                applicationRepository.countByAppliedDateBetween(
                        date,
                        date
                );

        long stageChanges =
                stageHistoryRepository
                        .countByChangedAtGreaterThanEqualAndChangedAtLessThan(
                                start,
                                end
                        );

        long completedAssessments =
                assessmentRepository
                        .countByCompletedAtGreaterThanEqualAndCompletedAtLessThan(
                                start,
                                end
                        );

        long attendance =
                attendanceRepository.countByAttendanceDateBetween(
                        date,
                        date
                );

        long present =
                attendanceRepository
                        .countByAttendanceDateBetweenAndAttendanceStatus(
                                date,
                                date,
                                AttendanceStatus.PRESENT
                        );

        return new ExecutiveActivityTrendPoint(
                date,
                applications,
                stageChanges,
                completedAssessments,
                attendance,
                present
        );
    }

    private BigDecimal percentage(
            long numerator,
            long denominator
    ) {

        if (denominator <= 0) {
            return null;
        }

        return BigDecimal.valueOf(numerator)
                .multiply(HUNDRED)
                .divide(
                        BigDecimal.valueOf(denominator),
                        2,
                        RoundingMode.HALF_UP
                );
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