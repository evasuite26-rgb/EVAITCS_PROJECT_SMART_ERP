package com.lms_erp.attendance.service;

import com.lms_erp.attendance.dto.EmployeeAttendanceResponse;
import com.lms_erp.attendance.dto.MarkEmployeeAttendanceRequest;
import com.lms_erp.attendance.entity.EmployeeAttendance;
import com.lms_erp.attendance.enums.EmployeeAttendanceStatus;
import com.lms_erp.attendance.repository.EmployeeAttendanceRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import java.time.LocalTime;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;

import java.util.Locale;

// Added by Shweta - 2026-11-13
@Service
@RequiredArgsConstructor
public class EmployeeAttendanceService {

    @Value("${app.attendance.open-time:17:15}")
    private LocalTime attendanceOpenTime;

    @Value("${app.attendance.regular-close-time:17:30}")
    private LocalTime regularAttendanceCloseTime;

    private final EmployeeAttendanceRepository attendanceRepository;
    private final CurrentUserService currentUserService;
    private final EmployeeRepository employeeRepository;

    // Added by Shweta - 2026-11-13
    @Transactional
    public EmployeeAttendanceResponse getMyAttendance() {

        Employee employee = getActiveCurrentEmployee();

        LocalDateTime now = UtcDateTime.now();
        LocalDate today = now.toLocalDate();

        // Expire previous UTC date's Project Coordinator PENDING records first.
        expirePreviousProjectCoordinatorPendingAttendance(today, now);

        LocalDateTime opensAt = today.atTime(attendanceOpenTime);
        LocalDateTime closesAt = today.atTime(regularAttendanceCloseTime);

        boolean projectCoordinator = isProjectCoordinator(employee);

        if (!now.isBefore(opensAt)) {

            attendanceRepository.insertPendingIfMissing(
                    employee.getPersonId(),
                    today
            );

            // Regular employees are automatically marked ABSENT after 17:30 UTC.
            if (!projectCoordinator && !now.isBefore(closesAt)) {
                attendanceRepository.markRegularEmployeesAbsent(
                        today,
                        now
                );
            }
        }

        EmployeeAttendance record = attendanceRepository
                .findByEmployeePersonIdAndAttendanceDate(
                        employee.getPersonId(),
                        today
                )
                .orElse(null);

        return toResponse(
                employee,
                record,
                today,
                now
        );
    }
    /**
     - Marks the logged-in employee PRESENT.
     - The employee ID is always taken from the authenticated session.
     */
    @Transactional
    public EmployeeAttendanceResponse markPresent(
            MarkEmployeeAttendanceRequest request,
            String ipAddress
    ) {

        if (request == null
                || request.attendanceStatus() != EmployeeAttendanceStatus.PRESENT) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PRESENT attendance can be marked manually."
            );
        }

        Employee employee = getActiveCurrentEmployee();

        LocalDateTime now = UtcDateTime.now();
        LocalDate today = now.toLocalDate();
        expirePreviousProjectCoordinatorPendingAttendance(today, now);

        LocalDateTime opensAt = today.atTime(attendanceOpenTime);
        LocalDateTime closesAt = today.atTime(regularAttendanceCloseTime);

        boolean projectCoordinator = isProjectCoordinator(employee);

        if (now.isBefore(opensAt)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Employee attendance opens at 17:15 UTC."
            );
        }

        if (!projectCoordinator && !now.isBefore(closesAt)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "The employee attendance window closed at 17:30 UTC."
            );
        }

        attendanceRepository.insertPendingIfMissing(
                employee.getPersonId(),
                today
        );

        EmployeeAttendance record = attendanceRepository
                .findForUpdate(employee.getPersonId(), today)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Unable to initialize today's attendance."
                ));

        if (record.getAttendanceStatus() != EmployeeAttendanceStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Today's attendance has already been finalized."
            );
        }

        record.setAttendanceStatus(EmployeeAttendanceStatus.PRESENT);
        record.setMarkedAt(now);
        record.setIpAddress(normalizeIpAddress(ipAddress));

        EmployeeAttendance saved = attendanceRepository.save(record);

        return toResponse(
                employee,
                saved,
                today,
                now
        );
    }

    // Added by Shweta - 2026-11-13
    @Transactional
    public void reconcileTodayAttendance() {

        LocalDateTime now = UtcDateTime.now();
        LocalDate today = now.toLocalDate();

        // Always process old pending Project Coordinator records first.
        // This must run even before today's 17:15 UTC opening time.
        expirePreviousProjectCoordinatorPendingAttendance(today, now);

        LocalDateTime opensAt = today.atTime(attendanceOpenTime);
        LocalDateTime closesAt = today.atTime(regularAttendanceCloseTime);

        if (now.isBefore(opensAt)) {
            return;
        }

        attendanceRepository.insertPendingForActiveEmployees(today);

        if (!now.isBefore(closesAt)) {
            attendanceRepository.markRegularEmployeesAbsent(
                    today,
                    now
            );
        }
    }
    // Added by Shweta - 2026-11-13
    private Employee getActiveCurrentEmployee() {

        User currentUser = currentUserService.getCurrentUser();

        if (currentUser == null
                || currentUser.getPerson() == null
                || currentUser.getPerson().getPersonId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "An employee account is required for attendance."
            );
        }

        Long personId = currentUser.getPerson().getPersonId();

        Employee employee = employeeRepository
                .findWithAttendanceDetailsByPersonId(personId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "An employee account is required for attendance."
                ));

        String statusName = employee.getEmployeeStatus() == null
                ? null
                : employee.getEmployeeStatus().getStatusName();

        if (statusName == null
                || !"ACTIVE".equalsIgnoreCase(statusName.trim())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Attendance is available only to active employees."
            );
        }

        return employee;
    }

    // Added by Shweta - 2026-11-28
    private boolean isProjectCoordinator(Employee employee) {

        String designationName = employee.getDesignation() == null
                ? null
                : employee.getDesignation().getDesignationName();

        if (designationName == null) {
            return false;
        }

        String normalized = designationName
                .trim()
                .replaceAll("[\\s_-]+", "")
                .toLowerCase(Locale.ROOT);

        return "projectcoordinator".equals(normalized);
    }

    private EmployeeAttendanceResponse toResponse(
            Employee employee,
            EmployeeAttendance record,
            LocalDate today,
            LocalDateTime now
    ) {

        boolean projectCoordinator = isProjectCoordinator(employee);

        LocalDateTime opensAt = today.atTime(attendanceOpenTime);

        LocalDateTime closesAt = projectCoordinator
                ? null
                : today.atTime(regularAttendanceCloseTime);

        EmployeeAttendanceStatus status = record == null
                ? null
                : record.getAttendanceStatus();

        boolean withinTimeWindow =
                !now.isBefore(opensAt)
                        && (projectCoordinator || now.isBefore(closesAt));

        boolean canMark =
                withinTimeWindow
                        && status == EmployeeAttendanceStatus.PENDING;

        boolean windowOpen = canMark;

        String message;

        if (status == EmployeeAttendanceStatus.PRESENT) {
            message = "Attendance marked PRESENT successfully.";
        } else if (status == EmployeeAttendanceStatus.ABSENT) {
            message = "Attendance marked ABSENT.";
        } else if (now.isBefore(opensAt)) {
            message = "Attendance opens at 17:15 UTC.";
        } else if (!projectCoordinator && !now.isBefore(closesAt)) {
            message = "The attendance window is closed.";
        } else if (projectCoordinator) {
            message = "Attendance is open. Mark PRESENT when ready.";
        } else {
            message = "Attendance is open until 17:30 UTC.";
        }

        return new EmployeeAttendanceResponse(
                record == null ? null : record.getAttendanceId(),
                employee.getPersonId(),
                today,
                status,
                record == null ? null : record.getMarkedAt(),
                projectCoordinator,
                windowOpen,
                canMark,
                opensAt,
                closesAt,
                now,
                message
        );
    }

    private String normalizeIpAddress(String ipAddress) {

        if (ipAddress == null || ipAddress.isBlank()) {
            return null;
        }

        String value = ipAddress.trim();

        // MySQL column is VARCHAR(45), suitable for IPv4 and IPv6.
        return value.length() <= 45
                ? value
                : value.substring(0, 45);
    }
    // Added by Shweta - 2026-11-13
    private void expirePreviousProjectCoordinatorPendingAttendance(
            LocalDate today,
            LocalDateTime now
    ) {
        attendanceRepository.markPreviousProjectCoordinatorPendingAbsent(
                today,
                now
        );
    }
}