
package com.lms_erp.attendance.scheduler;

import com.lms_erp.attendance.service.EmployeeAttendanceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Added by Shweta - 2026-11-13
@Component
@RequiredArgsConstructor
@Slf4j
public class EmployeeAttendanceScheduler {

    private final EmployeeAttendanceService attendanceService;

    @Scheduled(cron = "0 * * * * *", zone = "UTC")
    public void reconcileEmployeeAttendance() {

        try {
            attendanceService.reconcileTodayAttendance();
        } catch (Exception exception) {
            log.error(
                    "Employee attendance reconciliation failed.",
                    exception
            );
        }
    }
}
