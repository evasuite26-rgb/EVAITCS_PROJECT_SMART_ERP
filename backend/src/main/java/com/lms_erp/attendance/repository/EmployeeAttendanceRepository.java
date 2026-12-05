package com.lms_erp.attendance.repository;

import com.lms_erp.attendance.entity.EmployeeAttendance;
import com.lms_erp.attendance.enums.EmployeeAttendanceStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// Added by Shweta - 2026-11-13
@Repository
public interface EmployeeAttendanceRepository
        extends JpaRepository<EmployeeAttendance, Long> {

    Optional<EmployeeAttendance> findByEmployeePersonIdAndAttendanceDate(
            Long employeePersonId,
            LocalDate attendanceDate
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT ea
            FROM EmployeeAttendance ea
            JOIN FETCH ea.employee e
            LEFT JOIN FETCH e.designation d
            WHERE e.personId = :personId
              AND ea.attendanceDate = :attendanceDate
            """)
    Optional<EmployeeAttendance> findForUpdate(
            @Param("personId") Long personId,
            @Param("attendanceDate") LocalDate attendanceDate
    );

    /*
     * Create one PENDING record for each active employee
     * whose joining date is on or before the attendance date.
     */
    @Modifying
    @Query(value = """
            INSERT INTO employee_attendance
            (
                employee_person_id,
                attendance_date,
                attendance_status
            )
            SELECT
                e.person_id,
                :attendanceDate,
                'PENDING'
            FROM employees e
            INNER JOIN employee_status_master esm
                ON esm.employee_status_id = e.employee_status_id
            WHERE UPPER(TRIM(esm.status_name)) = 'ACTIVE'
              AND e.joining_date <= :attendanceDate
            ON DUPLICATE KEY UPDATE
                attendance_id = attendance_id
            """, nativeQuery = true)
    int insertPendingForActiveEmployees(
            @Param("attendanceDate") LocalDate attendanceDate
    );

    /*
     * Ensure the authenticated employee has today's record.
     * The unique employee/date key makes this race-safe.
     */
    @Modifying
    @Query(value = """
            INSERT INTO employee_attendance
            (
                employee_person_id,
                attendance_date,
                attendance_status
            )
            VALUES
            (
                :personId,
                :attendanceDate,
                'PENDING'
            )
            ON DUPLICATE KEY UPDATE
                attendance_id = attendance_id
            """, nativeQuery = true)
    int insertPendingIfMissing(
            @Param("personId") Long personId,
            @Param("attendanceDate") LocalDate attendanceDate
    );


    @Modifying(
            clearAutomatically = true,
            flushAutomatically = true
    )
    @Query(value = """
            UPDATE employee_attendance ea
            INNER JOIN employees e
                ON e.person_id = ea.employee_person_id
            INNER JOIN designations d
                ON d.designation_id = e.designation_id
            SET
                ea.attendance_status = 'ABSENT',
                ea.marked_at = :markedAt,
                ea.updated_at = :markedAt
            WHERE ea.attendance_date = :attendanceDate
              AND ea.attendance_status = 'PENDING'
              AND REPLACE(
                    REPLACE(
                        REPLACE(UPPER(TRIM(d.designation_name)), ' ', ''),
                        '_', ''
                    ),
                    '-', ''
                  ) <> 'PROJECTCOORDINATOR'
            """, nativeQuery = true)
    int markRegularEmployeesAbsent(
            @Param("attendanceDate") LocalDate attendanceDate,
            @Param("markedAt") LocalDateTime markedAt
    );

    // Added by Shweta - 2026-11-13

    @Modifying(
            flushAutomatically = true,
            clearAutomatically = true
    )
    @Query(value = """
    UPDATE employee_attendance ea
    INNER JOIN employees e
        ON e.person_id = ea.employee_person_id
    INNER JOIN designations d
        ON d.designation_id = e.designation_id
    SET
        ea.attendance_status = 'ABSENT',
        ea.marked_at = :markedAt
    WHERE
        ea.attendance_status = 'PENDING'
        AND ea.attendance_date < :today
        AND REPLACE(
                REPLACE(
                    REPLACE(UPPER(TRIM(d.designation_name)), ' ', ''),
                    '_', ''
                ),
                '-', ''
            ) = 'PROJECTCOORDINATOR'
    """, nativeQuery = true)
    int markPreviousProjectCoordinatorPendingAbsent(
            @Param("today") LocalDate today,
            @Param("markedAt") LocalDateTime markedAt
    );

    // Added by Shweta - 2026-11-24
    // Executive dashboard: attendance count per employee in one query.
    @Query("""
            SELECT ea.employee.personId, COUNT(ea)
            FROM EmployeeAttendance ea
            WHERE ea.attendanceDate BETWEEN :fromDate AND :toDate
              AND ea.attendanceStatus = :status
            GROUP BY ea.employee.personId
            """)
    List<Object[]> countByEmployeeAndStatusBetween(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("status") EmployeeAttendanceStatus status
    );
}