package com.lms_erp.attendance.repository;

import com.lms_erp.attendance.entity.StudentAbsenceIncident;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface StudentAbsenceIncidentRepository extends JpaRepository<StudentAbsenceIncident, Long> {

    boolean existsByStudentBatchStudentBatchIdAndAbsentDate1(Long studentBatchId, LocalDate absentDate1);

    /**
     * Active students of ongoing batches that have at least three ABSENT
     * records. Only a cheap pre-filter: the real consecutive check is done
     * per student from the attendance records.
     */
    @Query("""
        SELECT a.studentBatch.studentBatchId
        FROM StudentAttendance a
        WHERE a.attendanceStatus = com.lms_erp.attendance.enums.AttendanceStatus.ABSENT
          AND a.studentBatch.droppedDate IS NULL
          AND a.studentBatch.completedDate IS NULL
          AND UPPER(a.studentBatch.batch.batchStatus.batchStatusName) = 'ONGOING'
          AND UPPER(a.studentBatch.applicationStage.applicationStageName) = 'IN_CLASS'
        GROUP BY a.studentBatch.studentBatchId
        HAVING COUNT(a) >= 3
        """)
    List<Long> findAbsenceCandidateStudentBatchIds();

    // Added by Shweta - 2026-11-19
    @Query("""
    SELECT COUNT(i)
    FROM StudentAbsenceIncident i
    WHERE i.counsellorPersonId = :personId
      AND i.createdAt >= :fromDateTime
      AND i.createdAt < :toDateTime
    """)
    long countAbsenceIncidentsForCounsellorInPeriod(
            @org.springframework.data.repository.query.Param("personId")
            Long personId,
            @org.springframework.data.repository.query.Param("fromDateTime")
            java.time.LocalDateTime fromDateTime,
            @org.springframework.data.repository.query.Param("toDateTime")
            java.time.LocalDateTime toDateTime
    );

    @Query("""
    SELECT COUNT(i)
    FROM StudentAbsenceIncident i
    WHERE i.counsellorPersonId = :personId
      AND i.createdAt >= :fromDateTime
      AND i.createdAt < :toDateTime
      AND i.contacted = true
      AND i.followUpAt IS NOT NULL
      AND i.followUpAt < :toDateTime
    """)
    long countFollowedUpAbsenceIncidentsForCounsellorInPeriod(
            @org.springframework.data.repository.query.Param("personId")
            Long personId,
            @org.springframework.data.repository.query.Param("fromDateTime")
            java.time.LocalDateTime fromDateTime,
            @org.springframework.data.repository.query.Param("toDateTime")
            java.time.LocalDateTime toDateTime
    );
}