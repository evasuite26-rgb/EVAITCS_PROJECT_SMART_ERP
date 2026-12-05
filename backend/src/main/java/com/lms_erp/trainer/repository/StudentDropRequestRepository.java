package com.lms_erp.trainer.repository;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.trainer.entity.StudentDropRequest;
import com.lms_erp.trainer.entity.StudentDropStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentDropRequestRepository
        extends JpaRepository<StudentDropRequest, Long> {

    // =========================================================
    // TRAINER
    // =========================================================

    @Query("""
        SELECT dr
        FROM StudentDropRequest dr
        JOIN FETCH dr.studentBatch sb
        JOIN FETCH sb.studentApplication sa
        JOIN FETCH sa.person sp
        JOIN FETCH sb.batch b
        JOIN FETCH dr.requestedBy rb
        JOIN FETCH rb.person rbp
        LEFT JOIN FETCH dr.assignedTo at
        LEFT JOIN FETCH at.person ap
        LEFT JOIN FETCH dr.reviewedBy rv
        LEFT JOIN FETCH rv.person rvp
        JOIN FETCH dr.dropStatus ds
        WHERE rb.personId = :trainerPersonId
        ORDER BY dr.requestedAt DESC
        """)
    List<StudentDropRequest> findByRequestedByWithDetails(
            @Param("trainerPersonId") Long trainerPersonId
    );


    // =========================================================
    // COUNSELLOR
    // =========================================================

    @Query("""
        SELECT dr
        FROM StudentDropRequest dr
        JOIN FETCH dr.studentBatch sb
        JOIN FETCH sb.studentApplication sa
        JOIN FETCH sa.person sp
        JOIN FETCH sb.batch b
        JOIN FETCH dr.requestedBy rb
        JOIN FETCH rb.person rbp
        LEFT JOIN FETCH dr.assignedTo at
        LEFT JOIN FETCH at.person ap
        LEFT JOIN FETCH dr.reviewedBy rv
        LEFT JOIN FETCH rv.person rvp
        JOIN FETCH dr.dropStatus ds
        WHERE at.personId = :counselorPersonId
        AND ds.statusName = 'COUNSELLOR_ASSIGNED'
        ORDER BY dr.requestedAt DESC
        """)
    List<StudentDropRequest> findByAssignedToWithDetails(
            @Param("counselorPersonId") Long counselorPersonId
    );


    // =========================================================
    // ADMIN - REQUESTS BY STATUS
    // =========================================================

    @Query("""
        SELECT dr
        FROM StudentDropRequest dr
        JOIN FETCH dr.studentBatch sb
        JOIN FETCH sb.studentApplication sa
        JOIN FETCH sa.person sp
        JOIN FETCH sb.batch b
        JOIN FETCH dr.requestedBy rb
        JOIN FETCH rb.person rbp
        LEFT JOIN FETCH dr.assignedTo at
        LEFT JOIN FETCH at.person ap
        LEFT JOIN FETCH dr.reviewedBy rv
        LEFT JOIN FETCH rv.person rvp
        JOIN FETCH dr.dropStatus ds
        WHERE ds = :status
        ORDER BY dr.requestedAt DESC
        """)
    List<StudentDropRequest> findByDropStatusWithDetails(
            @Param("status") StudentDropStatus status
    );


    // =========================================================
    // FIND REQUEST FOR A STUDENT BATCH
    // =========================================================

    Optional<StudentDropRequest> findByStudentBatch(
            StudentBatch studentBatch
    );


    // =========================================================
    // COUNSELLOR + STATUS
    // =========================================================

    List<StudentDropRequest> findByAssignedToAndDropStatus(
            Employee assignedTo,
            StudentDropStatus status
    );


    // =========================================================
    // TRAINER + STATUS
    // =========================================================

    List<StudentDropRequest> findByRequestedByAndDropStatus(
            Employee requestedBy,
            StudentDropStatus status
    );


    // =========================================================
    // SINGLE REQUEST WITH COMPLETE DETAILS
    // =========================================================

    @Query("""
        SELECT dr
        FROM StudentDropRequest dr
        JOIN FETCH dr.studentBatch sb
        JOIN FETCH sb.studentApplication sa
        JOIN FETCH sa.person sp
        JOIN FETCH sb.batch b
        JOIN FETCH dr.requestedBy rb
        JOIN FETCH rb.person rbp
        LEFT JOIN FETCH dr.assignedTo at
        LEFT JOIN FETCH at.person ap
        LEFT JOIN FETCH dr.reviewedBy rv
        LEFT JOIN FETCH rv.person rvp
        JOIN FETCH dr.dropStatus ds
        WHERE dr.dropRequestId = :dropRequestId
        """)
    Optional<StudentDropRequest> findByIdWithDetails(
            @Param("dropRequestId") Long dropRequestId
    );


    // =========================================================
    // ACTIVE DROP REQUEST
    // =========================================================

    @Query("""
        SELECT dr
        FROM StudentDropRequest dr
        WHERE dr.studentBatch = :studentBatch
        AND dr.dropStatus.statusName IN (
            'PENDING',
            'COUNSELLOR_ASSIGNED',
            'COUNSELLOR_COMPLETED'
        )
        """)
    Optional<StudentDropRequest> findActiveRequest(
            @Param("studentBatch") StudentBatch studentBatch
    );
    @Query("""
    SELECT dr
    FROM StudentDropRequest dr
    JOIN FETCH dr.studentBatch sb
    JOIN FETCH sb.studentApplication sa
    JOIN FETCH sa.person sp
    JOIN FETCH sb.batch b
    JOIN FETCH dr.requestedBy rb
    JOIN FETCH rb.person rbp
    LEFT JOIN FETCH dr.assignedTo at
    LEFT JOIN FETCH at.person ap
    LEFT JOIN FETCH dr.reviewedBy rv
    LEFT JOIN FETCH rv.person rvp
    JOIN FETCH dr.dropStatus ds
    WHERE ds.statusName = 'COUNSELLOR_COMPLETED'
    ORDER BY dr.reviewedAt DESC
    """)
    List<StudentDropRequest> findCounselorCompletedWithDetails();

    // Added by Shweta - 2026-11-19
    @Query(value = """
    SELECT COUNT(*)
    FROM student_drop_requests dr
    WHERE dr.assigned_to_person_id = :personId
      AND dr.assigned_at >= :fromDateTime
      AND dr.assigned_at < :toDateTime
      AND (
          (
              dr.reviewed_at IS NOT NULL
              AND dr.reviewed_at < :toDateTime
          )
          OR DATE_ADD(dr.assigned_at, INTERVAL 48 HOUR) < :toDateTime
      )
    """, nativeQuery = true)
    long countMaturedDropRequestsForCounsellorInPeriod(
            @Param("personId") Long personId,
            @Param("fromDateTime") java.time.LocalDateTime fromDateTime,
            @Param("toDateTime") java.time.LocalDateTime toDateTime
    );

    @Query(value = """
    SELECT COUNT(*)
    FROM student_drop_requests dr
    WHERE dr.assigned_to_person_id = :personId
      AND dr.assigned_at >= :fromDateTime
      AND dr.assigned_at < :toDateTime
      AND dr.reviewed_at IS NOT NULL
      AND dr.reviewed_at < :toDateTime
      AND dr.reviewed_at <= DATE_ADD(dr.assigned_at, INTERVAL 48 HOUR)
    """, nativeQuery = true)
    long countDropRequestsReviewedWithinSlaForCounsellorInPeriod(
            @Param("personId") Long personId,
            @Param("fromDateTime") java.time.LocalDateTime fromDateTime,
            @Param("toDateTime") java.time.LocalDateTime toDateTime
    );
}