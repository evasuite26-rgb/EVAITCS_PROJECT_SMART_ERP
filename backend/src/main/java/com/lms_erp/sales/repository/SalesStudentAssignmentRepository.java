package com.lms_erp.sales.repository;

import com.lms_erp.sales.entity.SalesStudentAssignment;
import com.lms_erp.sales.enums.SalesAssignmentEndReason;
import com.lms_erp.sales.enums.SalesAssignmentLifecyclePhase;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import org.springframework.data.domain.Pageable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SalesStudentAssignmentRepository
        extends JpaRepository<SalesStudentAssignment, Long> {

    boolean existsByStudentPersonIdAndAssignmentStatus(
            Long studentPersonId,
            SalesAssignmentStatus assignmentStatus
    );

    long countBySalesEmployeePersonIdAndAssignmentStatus(
            Long salesEmployeePersonId,
            SalesAssignmentStatus assignmentStatus
    );

    long countByAssignmentStatus(
            SalesAssignmentStatus assignmentStatus
    );

    // Added by Shweta - Sales employee candidates ordered by assignment date
    @EntityGraph(attributePaths = {"student", "salesEmployee"})
    List<SalesStudentAssignment>
    findBySalesEmployeePersonIdAndAssignmentStatusOrderByAssignedAtAsc(
            Long salesEmployeePersonId,
            SalesAssignmentStatus assignmentStatus
    );

    Optional<SalesStudentAssignment>
    findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
            Long studentPersonId,
            Long salesEmployeePersonId,
            SalesAssignmentStatus assignmentStatus
    );

    List<SalesStudentAssignment>
    findByAssignmentStatusAndAssignedAtBefore(
            SalesAssignmentStatus assignmentStatus,
            LocalDateTime assignedAt
    );


    // Added by Shweta - Find current active Sales assignment for notification details
    Optional<SalesStudentAssignment>
    findFirstByStudentPersonIdAndAssignmentStatusOrderByAssignedAtDesc(
            Long studentPersonId,
            SalesAssignmentStatus assignmentStatus
    );


    // Added by Shweta - Team Lead assigned candidate monitoring
    @EntityGraph(attributePaths = {
            "student",
            "salesEmployee"
    })
    List<SalesStudentAssignment>
    findByAssignmentStatusOrderByAssignedAtAsc(
            SalesAssignmentStatus assignmentStatus
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT a
            FROM SalesStudentAssignment a
            WHERE a.student.personId = :studentPersonId
              AND a.assignmentStatus = :status
            """)
    List<SalesStudentAssignment> lockActiveAssignments(
            @Param("studentPersonId") Long studentPersonId,
            @Param("status") SalesAssignmentStatus status
    );


    // Added by Shweta - 2026-10-24
    // Check whether a Sales employee has ever owned this candidate.
    boolean existsByStudentPersonIdAndSalesEmployeePersonId(
            Long studentPersonId,
            Long salesEmployeePersonId
    );

    // Added by Shweta - 2026-10-24
// Find assignments whose lifecycle deadline has passed.
    @EntityGraph(attributePaths = {
            "student",
            "salesEmployee",
            "assignedBy"
    })
    @Query("""
    SELECT a
    FROM SalesStudentAssignment a
    WHERE a.assignmentStatus = :status
      AND a.lifecycleDueAt IS NOT NULL
      AND a.lifecycleDueAt <= :now
    ORDER BY a.lifecycleDueAt ASC
    """)
    List<SalesStudentAssignment> findDueLifecycleAssignments(
            @Param("status") SalesAssignmentStatus status,
            @Param("now") LocalDateTime now
    );

    // Added by Shweta - 2026-10-24
// Candidate's complete Sales ownership history.
    @EntityGraph(attributePaths = {
            "student",
            "salesEmployee",
            "assignedBy"
    })
    List<SalesStudentAssignment>
    findByStudentPersonIdOrderByAssignedAtAsc(
            Long studentPersonId
    );

    // Added by Shweta - 2026-10-24
// Candidate assignments within one lifecycle cycle.
    List<SalesStudentAssignment>
    findByStudentPersonIdAndLifecycleCycleNumberOrderByAssignedAtAsc(
            Long studentPersonId,
            Integer lifecycleCycleNumber
    );

    // Added by Shweta - 2026-10-24
// Find expired assignments awaiting Team Lead reshuffling.
    @Query("""
    SELECT a
    FROM SalesStudentAssignment a
    WHERE a.lifecyclePhase = :phase
      AND a.assignmentStatus = :status
      AND a.endReason =
          com.lms_erp.sales.enums.SalesAssignmentEndReason.INITIAL_90_EXPIRED
      AND NOT EXISTS (
          SELECT nextAssignment.salesStudentAssignmentId
          FROM SalesStudentAssignment nextAssignment
          WHERE nextAssignment.student.personId = a.student.personId
            AND nextAssignment.lifecycleCycleNumber = a.lifecycleCycleNumber
            AND nextAssignment.lifecyclePhase =
                com.lms_erp.sales.enums.SalesAssignmentLifecyclePhase.RESHUFFLED_60
      )
    ORDER BY a.endedAt ASC
    """)
    List<SalesStudentAssignment> findPendingReshuffles(
            @Param("phase") SalesAssignmentLifecyclePhase phase,
            @Param("status") SalesAssignmentStatus status
    );

    // Added by Shweta - 2026-10-24
    // Lock one assignment before lifecycle transition.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT a
        FROM SalesStudentAssignment a
        WHERE a.salesStudentAssignmentId = :assignmentId
        """)
    Optional<SalesStudentAssignment> lockByAssignmentId(
            @Param("assignmentId") Long assignmentId
    );

    // Added by Shweta - 2026-10-24
    // Only active assignments with configured deadlines are eligible.
    @Query("""
        SELECT a.salesStudentAssignmentId
        FROM SalesStudentAssignment a
        WHERE a.assignmentStatus = :status
          AND a.lifecycleDueAt IS NOT NULL
          AND a.lifecycleDueAt <= :now
        ORDER BY a.lifecycleDueAt ASC,
                 a.salesStudentAssignmentId ASC
        """)
    List<Long> findDueLifecycleAssignmentIds(
            @Param("status") SalesAssignmentStatus status,
            @Param("now") LocalDateTime now,
            Pageable pageable
    );


    // Added by Shweta - 2026-10-24
// Detect if candidate already has a newer assignment.
    boolean existsByStudentPersonIdAndAssignedAtAfter(
            Long studentPersonId,
            LocalDateTime assignedAt
    );

    // Added by Shweta - 2026-10-24
// Pending lifecycle decisions.
    @EntityGraph(attributePaths = {
            "student",
            "salesEmployee",
            "assignedBy"
    })
    @Query("""
    SELECT a
    FROM SalesStudentAssignment a
    WHERE a.assignmentStatus = :status
      AND a.endReason = :reason
    ORDER BY a.endedAt DESC
    """)
    List<SalesStudentAssignment> findLifecycleReviewAssignments(
            @Param("status") SalesAssignmentStatus status,
            @Param("reason") SalesAssignmentEndReason reason
    );

    // Added by Shweta - 2026-10-24
// Admin-approved restarts awaiting Team Lead assignment.
    @EntityGraph(attributePaths = {
            "student",
            "salesEmployee",
            "assignedBy"
    })
    @Query("""
    SELECT a
    FROM SalesStudentAssignment a
    WHERE a.assignmentStatus =
        com.lms_erp.sales.enums.SalesAssignmentStatus.ENDED
      AND a.endReason =
        com.lms_erp.sales.enums.SalesAssignmentEndReason.ADMIN_RESTART_APPROVED
      AND NOT EXISTS (
          SELECT nextAssignment.salesStudentAssignmentId
          FROM SalesStudentAssignment nextAssignment
          WHERE nextAssignment.student.personId = a.student.personId
            AND (
                nextAssignment.assignedAt > a.assignedAt
                OR (
                    nextAssignment.assignedAt = a.assignedAt
                    AND nextAssignment.salesStudentAssignmentId >
                        a.salesStudentAssignmentId
                )
            )
      )
    ORDER BY a.endedAt ASC
    """)
    List<SalesStudentAssignment> findPendingAdminRestarts();

    boolean existsByStudentPersonId(Long studentPersonId);

    @EntityGraph(attributePaths = {"student", "salesEmployee"})
    List<SalesStudentAssignment>
    findBySalesEmployeePersonIdAndAssignmentStatusOrderByAssignedAtDesc(
            Long salesEmployeePersonId,
            SalesAssignmentStatus assignmentStatus
    );
    Optional<SalesStudentAssignment>
    findBySalesStudentAssignmentIdAndSalesEmployeePersonId(
            Long assignmentId,
            Long salesEmployeePersonId
    );
    // Added by Shweta - 2026-10-27
// Count only ACTIVE Sales assignments created by this Team Lead.

    @Query("""
    SELECT COUNT(assignment)
    FROM SalesStudentAssignment assignment
    WHERE assignment.assignmentStatus = :status
      AND assignment.assignedBy.personId = :teamLeadPersonId
    """)
    long countActiveAssignmentsForTeamLead(
            @Param("teamLeadPersonId") Long teamLeadPersonId,
            @Param("status") SalesAssignmentStatus status
    );
}