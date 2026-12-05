package com.lms_erp.sales.repository;

import com.lms_erp.sales.entity.SalesInterview;
import com.lms_erp.sales.enums.SalesInterviewResult;
import com.lms_erp.sales.enums.SalesInterviewStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

// Added by Shweta - 03 Oct 2026
@Repository
public interface SalesInterviewRepository
        extends JpaRepository<SalesInterview, Long> {

    @Query("""
            SELECT si
            FROM SalesInterview si
            WHERE si.scheduledStart < :dayEnd
              AND si.scheduledEnd > :dayStart
            ORDER BY si.scheduledStart ASC
            """)
    List<SalesInterview> findInterviewsForDay(
            @Param("dayStart") LocalDateTime dayStart,
            @Param("dayEnd") LocalDateTime dayEnd
    );

    @Query("""
            SELECT si
            FROM SalesInterview si
            WHERE si.student.personId = :studentPersonId
            ORDER BY si.scheduledStart DESC
            """)
    List<SalesInterview> findStudentInterviewHistory(
            @Param("studentPersonId") Long studentPersonId
    );

    @Query("""
            SELECT si
            FROM SalesInterview si
            WHERE si.student.personId = :studentPersonId
              AND LOWER(si.clientCompanyName) =
                  LOWER(:companyName)
            ORDER BY si.scheduledStart ASC
            """)
    List<SalesInterview> findStudentCompanyInterviews(
            @Param("studentPersonId") Long studentPersonId,
            @Param("companyName") String companyName
    );

    @Query("""
            SELECT COUNT(si)
            FROM SalesInterview si
            WHERE si.student.personId = :studentPersonId
              AND si.roundType = :roundType
              AND si.status <> :cancelledStatus
            """)
    long countStudentInterviewsByRoundType(
            @Param("studentPersonId") Long studentPersonId,
            @Param("roundType")
            com.lms_erp.sales.enums.SalesInterviewRoundType roundType,
            @Param("cancelledStatus")
            SalesInterviewStatus cancelledStatus
    );

    @Query("""
            SELECT COUNT(si) > 0
            FROM SalesInterview si
            WHERE si.status IN :activeStatuses
              AND si.scheduledStart < :newEnd
              AND si.scheduledEnd > :newReservedFrom
            """)
    boolean existsRoomConflict(
            @Param("newReservedFrom") LocalDateTime newReservedFrom,
            @Param("newEnd") LocalDateTime newEnd,
            @Param("activeStatuses")
            Collection<SalesInterviewStatus> activeStatuses
    );
    // Added by Shweta - Sales dashboard interview round counts
    @Query("""
        SELECT
            si.assignment.salesStudentAssignmentId,
            SUM(
                CASE
                    WHEN si.roundType =
                         com.lms_erp.sales.enums.SalesInterviewRoundType.RECRUITER_CALL
                    THEN 1L
                    ELSE 0L
                END
            ),
            SUM(
                CASE
                    WHEN si.roundType =
                         com.lms_erp.sales.enums.SalesInterviewRoundType.ASSESSMENT
                    THEN 1L
                    ELSE 0L
                END
            ),
            SUM(
                CASE
                    WHEN si.roundType =
                         com.lms_erp.sales.enums.SalesInterviewRoundType.TECHNICAL
                    THEN 1L
                    ELSE 0L
                END
            ),
            SUM(
                CASE
                    WHEN si.roundType =
                         com.lms_erp.sales.enums.SalesInterviewRoundType.MANAGERIAL
                    THEN 1L
                    ELSE 0L
                END
            ),
            SUM(
                CASE
                    WHEN si.roundType =
                         com.lms_erp.sales.enums.SalesInterviewRoundType.HR
                    THEN 1L
                    ELSE 0L
                END
            ),
            SUM(
                CASE
                    WHEN si.roundType =
                         com.lms_erp.sales.enums.SalesInterviewRoundType.FINAL
                    THEN 1L
                    ELSE 0L
                END
            )
        FROM SalesInterview si
            WHERE si.assignment.salesStudentAssignmentId IN :assignmentIds
         AND si.status <> :cancelledStatus
            GROUP BY si.assignment.salesStudentAssignmentId
        """)
    List<Object[]> findInterviewRoundCountsByAssignmentIds(
            @Param("assignmentIds") Collection<Long> assignmentIds,
            @Param("cancelledStatus")
            SalesInterviewStatus cancelledStatus

    );

    @Query("select count(si)>0 from SalesInterview si where si.status=:status and si.salesPerson.personId=:personId and si.scheduledStart is not null and si.scheduledEnd is not null and si.scheduledStart < :end and si.scheduledEnd > :start")
    boolean existsSalesPersonConflict(@Param("personId") Long personId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end, @Param("status") SalesInterviewStatus status);

    @Query("select count(si)>0 from SalesInterview si where si.status=:status and si.interviewMode=com.lms_erp.sales.enums.SalesInterviewMode.IN_PERSON and si.scheduledStart is not null and si.scheduledEnd is not null and si.scheduledStart < :end and si.scheduledEnd > :start")
    boolean existsInPersonRoomConflict(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end, @Param("status") SalesInterviewStatus status);

    List<SalesInterview>
    findByStatusAndScheduledStartGreaterThanAndScheduledStartLessThanEqual(
            SalesInterviewStatus status,
            LocalDateTime start,
            LocalDateTime end
    );
    // Added by Shweta - Find interviews awaiting feedback after 48 hours
    List<SalesInterview>
    findByStatusAndResultAndScheduledEndLessThanEqual(
            SalesInterviewStatus status,
            String result,
            LocalDateTime cutoff
    );


    // Added by Shweta - Team Lead candidate interview progress
    @Query("""
            SELECT si
            FROM SalesInterview si
            WHERE si.student.personId IN :studentPersonIds
              AND si.status <> :cancelledStatus
            ORDER BY si.scheduledStart DESC
            """)
    List<SalesInterview> findTeamLeadInterviewsByStudentIds(
            @Param("studentPersonIds")
            Collection<Long> studentPersonIds,
            @Param("cancelledStatus")
            SalesInterviewStatus cancelledStatus
    );
// Fetch only interviews assigned to the logged-in Interview Coordinator
// whose scheduled end time has passed and feedback is still pending.

    @Query("""
    SELECT si
    FROM SalesInterview si
    WHERE si.interviewCoordinator.personId = :coordinatorPersonId
      AND si.scheduledEnd IS NOT NULL
      AND si.scheduledEnd <= :now
      AND (
          si.interviewCoordinatorFeedback IS NULL
          OR TRIM(si.interviewCoordinatorFeedback) = ''
      )
      AND si.status NOT IN :excludedStatuses
    ORDER BY si.scheduledEnd ASC
    """)
    List<SalesInterview> findCoordinatorPendingFeedback(
            @Param("coordinatorPersonId") Long coordinatorPersonId,
            @Param("now") LocalDateTime now,
            @Param("excludedStatuses")
            Collection<SalesInterviewStatus> excludedStatuses
    );
// Team Lead sees interviews eligible for coordinator assignment
// within the existing 24-hour window.

    @Query("""
    SELECT si
    FROM SalesInterview si
    WHERE si.status =
        com.lms_erp.sales.enums.SalesInterviewStatus.SCHEDULED
      AND si.scheduledStart IS NOT NULL
      AND si.scheduledStart <= :cutoff
      AND si.interviewCoordinator IS NULL
    ORDER BY si.scheduledStart ASC
    """)
    List<SalesInterview> findPendingCoordinatorAssignments(
            @Param("cutoff") LocalDateTime cutoff
    );
// Pending offers must belong to the current ACTIVE assignment cycle.

    @Query("""
    SELECT si
    FROM SalesInterview si
    JOIN si.assignment assignment

    WHERE si.salesPerson.personId = :salesPersonId

      AND assignment.salesEmployee.personId = :salesPersonId

      AND assignment.assignmentStatus =
          com.lms_erp.sales.enums.SalesAssignmentStatus.ACTIVE

      AND si.status =
          com.lms_erp.sales.enums.SalesInterviewStatus.COMPLETED

      AND si.result = 'SELECTED'

      AND si.offerReceivedDate IS NULL

    ORDER BY si.updatedAt DESC, si.interviewId DESC
    """)
    List<SalesInterview> findPendingOfferConfirmations(
            @Param("salesPersonId") Long salesPersonId
    );
    // Confirmed offers remain visible after Sales assignment ends.
    @Query("""
            SELECT si
            FROM SalesInterview si
            WHERE si.salesPerson.personId = :salesPersonId
              AND si.result = 'SELECTED'
              AND si.offerReceivedDate IS NOT NULL
            ORDER BY si.offerReceivedDate DESC, si.interviewId DESC
            """)
    List<SalesInterview> findConfirmedOffersBySalesPersonId(
            @Param("salesPersonId") Long salesPersonId
    );
// Fetch interview history for one assignment cycle only.

    @Query("""
    SELECT si
    FROM SalesInterview si
    WHERE si.assignment.salesStudentAssignmentId = :assignmentId
    ORDER BY si.scheduledStart DESC
    """)
    List<SalesInterview> findInterviewHistoryByAssignmentId(
            @Param("assignmentId") Long assignmentId
    );

// Team Lead current-cycle interview monitoring.

    @Query("""
    SELECT si
    FROM SalesInterview si
    WHERE si.assignment.salesStudentAssignmentId IN :assignmentIds
      AND si.status <> :cancelledStatus
    ORDER BY si.scheduledStart DESC
    """)
    List<SalesInterview> findInterviewsByAssignmentIds(
            @Param("assignmentIds") Collection<Long> assignmentIds,
            @Param("cancelledStatus")
            SalesInterviewStatus cancelledStatus
    );
    @org.springframework.data.jpa.repository.Lock(
            jakarta.persistence.LockModeType.PESSIMISTIC_WRITE
    )
    @Query("""
    SELECT si
    FROM SalesInterview si
    WHERE si.interviewId = :interviewId
    """)
    java.util.Optional<SalesInterview> findByIdForCompletion(
            @Param("interviewId") Long interviewId
    );
    @Query("""
    SELECT si
    FROM SalesInterview si
    JOIN si.assignment a
    WHERE si.salesPerson.personId = :salesPersonId
      AND a.assignmentStatus =
          com.lms_erp.sales.enums.SalesAssignmentStatus.ACTIVE
      AND a.salesEmployee.personId = :salesPersonId
      AND si.status =
          com.lms_erp.sales.enums.SalesInterviewStatus.SCHEDULED
      AND si.roundType IN (
          com.lms_erp.sales.enums.SalesInterviewRoundType.RECRUITER_CALL,
          com.lms_erp.sales.enums.SalesInterviewRoundType.ASSESSMENT
      )
      AND si.scheduledStart IS NULL
      AND si.scheduledEnd IS NULL
    ORDER BY si.createdAt ASC, si.interviewId ASC
    """)
    List<SalesInterview> findPendingUnscheduledCompletions(
            @Param("salesPersonId") Long salesPersonId
    );

// Prevent simultaneous coordinator assignment on the same interview.

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT si
    FROM SalesInterview si
    WHERE si.interviewId = :interviewId
    """)
    Optional<SalesInterview> findByIdForCoordinatorAssignment(
            @Param("interviewId") Long interviewId
    );

    // Added by Shweta - 2026-11-17
// Upcoming interviews assigned to the logged-in Interview Coordinator.
    @Query("""
    SELECT si
    FROM SalesInterview si
    WHERE si.interviewCoordinator.personId = :coordinatorPersonId
      AND si.status =
          com.lms_erp.sales.enums.SalesInterviewStatus.SCHEDULED
      AND si.scheduledStart IS NOT NULL
      AND si.scheduledEnd IS NOT NULL
      AND si.scheduledEnd > :now
      AND (
          si.interviewCoordinatorFeedback IS NULL
          OR TRIM(si.interviewCoordinatorFeedback) = ''
      )
    ORDER BY si.scheduledStart ASC
    """)
    List<SalesInterview> findCoordinatorUpcomingInterviews(
            @Param("coordinatorPersonId") Long coordinatorPersonId,
            @Param("now") LocalDateTime now
    );
    // Added by Shweta - 2026-11-20
// Completed scheduled interviews in the requested UTC period.
    @Query("""
        SELECT si
        FROM SalesInterview si
        JOIN FETCH si.student
        JOIN FETCH si.salesPerson
        WHERE si.salesPerson.personId IN :salesPersonIds
          AND si.status =
              com.lms_erp.sales.enums.SalesInterviewStatus.COMPLETED
          AND si.scheduledEnd IS NOT NULL
          AND si.scheduledEnd >= :fromDateTime
          AND si.scheduledEnd < :toDateTimeExclusive
        ORDER BY si.scheduledEnd ASC, si.interviewId ASC
        """)
    List<SalesInterview> findCompletedInterviewsForSalesEmployees(
            @Param("salesPersonIds") Collection<Long> salesPersonIds,
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTimeExclusive") LocalDateTime toDateTimeExclusive
    );

    // Added by Shweta - 2026-11-20
// Upcoming interviews must belong to the employee's current ACTIVE assignment.
    @Query("""
        SELECT si
        FROM SalesInterview si
        JOIN FETCH si.student
        JOIN FETCH si.salesPerson
        JOIN si.assignment assignment
        WHERE si.salesPerson.personId IN :salesPersonIds
          AND assignment.salesEmployee.personId =
              si.salesPerson.personId
          AND assignment.assignmentStatus =
              com.lms_erp.sales.enums.SalesAssignmentStatus.ACTIVE
          AND si.status =
              com.lms_erp.sales.enums.SalesInterviewStatus.SCHEDULED
          AND si.scheduledStart IS NOT NULL
          AND si.scheduledEnd IS NOT NULL
          AND si.scheduledStart >= :fromDateTime
          AND si.scheduledStart < :toDateTimeExclusive
        ORDER BY si.scheduledStart ASC, si.interviewId ASC
        """)
    List<SalesInterview> findUpcomingInterviewsForSalesEmployees(
            @Param("salesPersonIds") Collection<Long> salesPersonIds,
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTimeExclusive") LocalDateTime toDateTimeExclusive
    );

    // Added by Shweta - 2026-11-20
// A placement is counted only after offer confirmation closes the assignment.
    @Query("""
        SELECT si
        FROM SalesInterview si
        JOIN FETCH si.student
        JOIN FETCH si.salesPerson
        JOIN si.assignment assignment
        WHERE si.salesPerson.personId IN :salesPersonIds
          AND assignment.salesEmployee.personId =
              si.salesPerson.personId
          AND assignment.endReason =
              com.lms_erp.sales.enums.SalesAssignmentEndReason.OFFER_CONFIRMED
          AND si.status =
              com.lms_erp.sales.enums.SalesInterviewStatus.COMPLETED
          AND si.result = 'SELECTED'
          AND si.offerReceivedDate IS NOT NULL
          AND si.offerReceivedDate >= :fromDate
          AND si.offerReceivedDate <= :toDate
        ORDER BY si.offerReceivedDate ASC, si.interviewId ASC
        """)
    List<SalesInterview> findConfirmedPlacementsForSalesEmployees(
            @Param("salesPersonIds") Collection<Long> salesPersonIds,
            @Param("fromDate") java.time.LocalDate fromDate,
            @Param("toDate") java.time.LocalDate toDate
    );

    // Added by Shweta - 2026-11-20
// Distinct candidates placed by each Sales employee across all time.
    @Query("""
        SELECT
            si.salesPerson.personId,
            COUNT(DISTINCT si.student.personId)
        FROM SalesInterview si
        JOIN si.assignment assignment
        WHERE si.salesPerson.personId IN :salesPersonIds
          AND assignment.salesEmployee.personId =
              si.salesPerson.personId
          AND assignment.endReason =
              com.lms_erp.sales.enums.SalesAssignmentEndReason.OFFER_CONFIRMED
          AND si.status =
              com.lms_erp.sales.enums.SalesInterviewStatus.COMPLETED
          AND si.result = 'SELECTED'
          AND si.offerReceivedDate IS NOT NULL
        GROUP BY si.salesPerson.personId
        """)
    List<Object[]> countAllTimeConfirmedPlacementsBySalesEmployee(
            @Param("salesPersonIds") Collection<Long> salesPersonIds
    );
    @Query("""
            SELECT si.salesPerson.personId, COUNT(si)
            FROM SalesInterview si
            WHERE si.createdAt >= :fromDateTime
              AND si.createdAt < :toDateTime
              AND si.status <>
                  com.lms_erp.sales.enums.SalesInterviewStatus.CANCELLED
            GROUP BY si.salesPerson.personId
            """)
    List<Object[]> countScheduledBySalesPerson(
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTime") LocalDateTime toDateTime
    );

    // Interview coordinator: [coordinatorId, assigned, completed]
    @Query("""
            SELECT si.interviewCoordinator.personId,
                   COUNT(si),
                   SUM(CASE WHEN si.status =
                       com.lms_erp.sales.enums.SalesInterviewStatus.COMPLETED
                       THEN 1 ELSE 0 END)
            FROM SalesInterview si
            WHERE si.interviewCoordinator IS NOT NULL
              AND si.scheduledStart >= :fromDateTime
              AND si.scheduledStart < :toDateTime
              AND si.status <>
                  com.lms_erp.sales.enums.SalesInterviewStatus.CANCELLED
            GROUP BY si.interviewCoordinator.personId
            """)
    List<Object[]> countCoordinatorWork(
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTime") LocalDateTime toDateTime
    );

    // Sales team lead: [teamLeadId, interviews, interviews with coordinator]
    @Query("""
            SELECT si.assignment.assignedBy.personId,
                   COUNT(si),
                   SUM(CASE WHEN si.interviewCoordinator IS NOT NULL
                       THEN 1 ELSE 0 END)
            FROM SalesInterview si
            WHERE si.assignment.assignedBy IS NOT NULL
              AND si.scheduledStart >= :fromDateTime
              AND si.scheduledStart < :toDateTime
              AND si.status <>
                  com.lms_erp.sales.enums.SalesInterviewStatus.CANCELLED
            GROUP BY si.assignment.assignedBy.personId
            """)
    List<Object[]> countCoordinatorAllocationByTeamLead(
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTime") LocalDateTime toDateTime
    );
}
