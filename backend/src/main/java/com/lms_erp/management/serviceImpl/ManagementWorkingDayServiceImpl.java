
package com.lms_erp.management.serviceImpl;

import com.lms_erp.employee.entity.EmployeeLeaveRequest;
import com.lms_erp.employee.repository.EmployeeLeaveRepository;
import com.lms_erp.employee.repository.HolidayRepository;
import com.lms_erp.management.service.ManagementWorkingDayService;
import com.lms_erp.management.service.ManagementWorkingPeriod;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Set;

// Added by Shweta - 2026-11-20
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ManagementWorkingDayServiceImpl implements ManagementWorkingDayService {

    private final HolidayRepository holidayRepository;
    private final EmployeeLeaveRepository employeeLeaveRepository;

    @Override
    public long countWorkingDays(
            LocalDate startDate,
            LocalDate endDate
    ) {

        validateDates(startDate, endDate);

        Set<LocalDate> holidays = getHolidays();

        return startDate.datesUntil(endDate.plusDays(1))
                .filter(this::isWeekday)
                .filter(date -> !holidays.contains(date))
                .count();
    }

    @Override
    public long countEmployeeEligibleWorkingDays(
            Long personId,
            LocalDate startDate,
            LocalDate endDate
    ) {

        if (personId == null) {
            throw new IllegalArgumentException(
                    "Person ID is required."
            );
        }

        validateDates(startDate, endDate);

        Set<LocalDate> holidays = getHolidays();
        Set<LocalDate> approvedLeaveDates = new HashSet<>();

        for (EmployeeLeaveRequest leave :
                employeeLeaveRepository.findApprovedOverlapping(
                        personId,
                        startDate,
                        endDate
                )) {

            LocalDate from = leave.getStartDate().isBefore(startDate)
                    ? startDate : leave.getStartDate();

            LocalDate to = leave.getEndDate().isAfter(endDate)
                    ? endDate : leave.getEndDate();

            from.datesUntil(to.plusDays(1))
                    .forEach(approvedLeaveDates::add);
        }

        return startDate.datesUntil(endDate.plusDays(1))
                .filter(this::isWeekday)
                .filter(date -> !holidays.contains(date))
                .filter(date -> !approvedLeaveDates.contains(date))
                .count();
    }

    @Override
    public LocalDate calculateWorkingPeriodEndDate(
            LocalDate startDate,
            int workingDays
    ) {

        if (startDate == null || workingDays <= 0) {
            throw new IllegalArgumentException(
                    "Start date and positive working days are required."
            );
        }

        Set<LocalDate> holidays = getHolidays();

        LocalDate currentDate = startDate;
        int countedDays = 0;

        while (countedDays < workingDays) {

            if (isWeekday(currentDate)
                    && !holidays.contains(currentDate)) {

                countedDays++;
            }

            if (countedDays < workingDays) {
                currentDate = currentDate.plusDays(1);
            }
        }

        return currentDate;
    }

    private Set<LocalDate> getHolidays() {

        Set<LocalDate> holidays = new HashSet<>();

        holidayRepository.findAll().forEach(holiday -> {

            if (holiday.getHolidayDate() != null) {
                holidays.add(holiday.getHolidayDate());
            }
        });

        return holidays;
    }

    private boolean isWeekday(LocalDate date) {

        DayOfWeek day = date.getDayOfWeek();

        return day != DayOfWeek.SATURDAY
                && day != DayOfWeek.SUNDAY;
    }

    private void validateDates(
            LocalDate startDate,
            LocalDate endDate
    ) {

        if (startDate == null || endDate == null
                || endDate.isBefore(startDate)) {

            throw new IllegalArgumentException(
                    "Invalid working-day date range."
            );
        }
    }
    // Added by Shweta - 2026-11-20
    @Override
    public ManagementWorkingPeriod getLatestWorkingPeriod(int workingDays) {

        if (workingDays <= 0) {
            throw new IllegalArgumentException(
                    "Working days must be greater than zero."
            );
        }

        Set<LocalDate> holidays = getHolidays();

        LocalDate cursor = LocalDate.now(ZoneOffset.UTC).minusDays(1);

        LocalDate endDate = null;
        LocalDate startDate = null;

        int countedDays = 0;

        while (countedDays < workingDays) {

            if (isWeekday(cursor) && !holidays.contains(cursor)) {

                if (endDate == null) {
                    endDate = cursor;
                }

                startDate = cursor;
                countedDays++;
            }

            if (countedDays < workingDays) {
                cursor = cursor.minusDays(1);
            }
        }

        return new ManagementWorkingPeriod(
                startDate,
                endDate
        );
    }

    // Changed by Srishti - 2026-12-08 - new: whole months / whole years, past periods allowed
    // Dashboard date-range filter.
    //   range = MONTHLY | QUARTERLY | HALF_YEARLY | YEARLY, optionally with an
    //   anchor after a colon:  MONTHLY:2026-11   QUARTERLY:2026-11   YEARLY:2025
    //
    //   MONTHLY / QUARTERLY / HALF_YEARLY: the anchor is the LAST month of the
    //     period (1, 3 or 6 whole calendar months, always starting on day 1).
    //     No anchor = the last completed month.
    //   YEARLY: the anchor is a calendar year (1 Jan - 31 Dec). No anchor = this year.
    //
    // A period never ends after yesterday, so the current month / year is
    // "so far". A missing / unknown range keeps the old "latest 15 working days".
    @Override
    public ManagementWorkingPeriod resolvePeriod(String range) {

        if (range == null || range.isBlank()) {
            return getLatestWorkingPeriod(15);
        }

        String[] parts = range.trim().split(":", 2);
        String type = parts[0].trim().toUpperCase();
        String anchor = parts.length > 1 ? parts[1].trim() : "";

        LocalDate yesterday = LocalDate.now(ZoneOffset.UTC).minusDays(1);
        YearMonth lastCompleted = YearMonth.from(yesterday).minusMonths(
                yesterday.equals(YearMonth.from(yesterday).atEndOfMonth()) ? 0 : 1
        );

        LocalDate startDate;
        LocalDate endDate;

        if ("YEARLY".equals(type)) {

            int year = yesterday.getYear();

            try {
                if (!anchor.isEmpty()) {
                    year = Integer.parseInt(anchor);
                }
            } catch (NumberFormatException ignored) {
                year = yesterday.getYear();
            }

            if (year > yesterday.getYear()) {
                year = yesterday.getYear();
            }

            startDate = LocalDate.of(year, 1, 1);
            endDate = LocalDate.of(year, 12, 31);

        } else {

            int months = monthsFor(type);

            if (months == 0) {
                return getLatestWorkingPeriod(15);
            }

            YearMonth last = lastCompleted;

            try {
                if (!anchor.isEmpty()) {
                    last = YearMonth.parse(anchor);
                }
            } catch (java.time.format.DateTimeParseException ignored) {
                last = lastCompleted;
            }

            if (last.isAfter(YearMonth.from(yesterday))) {
                last = YearMonth.from(yesterday);
            }

            startDate = last.minusMonths(months - 1L).atDay(1);
            endDate = last.atEndOfMonth();
        }

        if (endDate.isAfter(yesterday)) {
            endDate = yesterday;
        }

        return new ManagementWorkingPeriod(startDate, endDate);
    }

    @Override
    public int countPeriodWorkingDays(ManagementWorkingPeriod period) {

        return (int) countWorkingDays(
                period.startDate(),
                period.endDate()
        );
    }

    // Changed by Srishti - 2026-12-08 - helper for resolvePeriod
    private int monthsFor(String range) {

        if (range == null) {
            return 0;
        }

        switch (range.trim().toUpperCase()) {
            case "MONTHLY":     return 1;
            case "QUARTERLY":   return 3;
            case "HALF_YEARLY": return 6;
            default:            return 0;
        }
    }
}
