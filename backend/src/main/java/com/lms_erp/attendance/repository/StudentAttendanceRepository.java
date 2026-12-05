package com.lms_erp.attendance.repository;

import com.lms_erp.attendance.entity.StudentAttendance;
import com.lms_erp.attendance.enums.AttendanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.List;

public interface StudentAttendanceRepository extends JpaRepository<StudentAttendance, Long> {

    Optional<StudentAttendance> findByStudentBatchStudentBatchIdAndAttendanceDate(
            Long studentBatchId,
            LocalDate attendanceDate
    );

    List<StudentAttendance> findByStudentBatchStudentBatchIdAndAttendanceDateBetweenOrderByAttendanceDateDesc(
            Long studentBatchId, LocalDate fromDate, LocalDate toDate
    );

    List<StudentAttendance> findByStudentBatchStudentBatchIdOrderByAttendanceDateDesc(
            Long studentBatchId
    );


    // Added by Shweta - 2026-11-20
    long countByAttendanceDateBetween(
            LocalDate fromDate,
            LocalDate toDate
    );

    // Added by Shweta - 2026-11-20
    long countByAttendanceDateBetweenAndAttendanceStatus(
            LocalDate fromDate,
            LocalDate toDate,
            AttendanceStatus attendanceStatus
    );

    // Added by Shweta - 2026-11-24
    // Attendance rows grouped by day and status, so the executive
    // dashboard can count company working days only.
    @Query("""
            SELECT a.attendanceDate, a.attendanceStatus, COUNT(a)
            FROM StudentAttendance a
            WHERE a.attendanceDate BETWEEN :fromDate AND :toDate
            GROUP BY a.attendanceDate, a.attendanceStatus
            """)
    List<Object[]> countByDateAndStatusBetween(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );

}