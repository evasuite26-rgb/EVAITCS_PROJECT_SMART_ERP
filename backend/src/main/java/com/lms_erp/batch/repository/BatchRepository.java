package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.Batch;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import com.lms_erp.batch.dto.BatchResponse;

import java.util.Optional;

public interface BatchRepository
        extends JpaRepository<Batch, Long> {

    // Added by Srishti Nigam - 27 Nov 2026 - COMPLETED batches were excluded here, so the Batch list
    // always showed 0 completed batches. Only CANCELLED batches are excluded now.
    @Query("""
SELECT new com.lms_erp.batch.dto.BatchResponse(
    b.batchId,
    b.batchCode,
    b.batchName,
    concat(pe.firstName,' ',pe.lastName),
    p.programName,
    bs.batchStatusName,
    b.startDate,
    b.endDate,
    (SELECT COUNT(sb)
       FROM StudentBatch sb
       JOIN sb.applicationStage batchStage
       JOIN sb.studentApplication sa
       JOIN sa.applicationStage applicationStage
      WHERE sb.batch.batchId = b.batchId
    
        AND UPPER(batchStage.applicationStageName)
              IN ('ENROLLED', 'IN_CLASS')
    
        AND UPPER(applicationStage.applicationStageName)
              IN ('ENROLLED', 'IN_CLASS')
    
        AND sb.droppedDate IS NULL
        AND sb.completedDate IS NULL),
    b.maxStudents
)
FROM Batch b
LEFT JOIN b.program p
LEFT JOIN b.trainer e
LEFT JOIN e.person pe
LEFT JOIN b.batchStatus bs
WHERE UPPER(bs.batchStatusName) <> 'CANCELLED'
""")
    List<BatchResponse> getBatchList();

    @Query("""
SELECT b
FROM Batch b
LEFT JOIN FETCH b.program
LEFT JOIN FETCH b.batchStatus
LEFT JOIN FETCH b.trainer t
LEFT JOIN FETCH t.person
LEFT JOIN FETCH b.counsellor c
LEFT JOIN FETCH c.person
WHERE b.batchId = :batchId
""")
    Optional<Batch> findBatchDetails(
            @Param("batchId")
            Long batchId
    );

    // =========================
    // FIND BY BATCH CODE
    // =========================

    Optional<Batch> findByBatchCode(
            String batchCode
    );

    // =========================
    // TOTAL BATCHES
    // =========================

    @Query("""
            SELECT COUNT(b)
            FROM Batch b
            """)
    Integer countTotalBatches();

    // =========================
    // ONGOING BATCHES
    // =========================

    @Query("""
SELECT COUNT(b)
FROM Batch b
WHERE CURRENT_DATE >= b.startDate
AND CURRENT_DATE <= b.endDate
""")
    Integer countOngoingBatches();
    // =========================
    // COMPLETED BATCHES
    // =========================

    @Query("""
SELECT COUNT(b)
FROM Batch b
WHERE CURRENT_DATE > b.endDate
""")
    Integer countCompletedBatches();

    // =========================
    // UPCOMING BATCHES
    // =========================

    @Query("""
SELECT COUNT(b)
FROM Batch b
WHERE CURRENT_DATE < b.startDate
""")
    Integer countUpcomingBatches();

    Optional<Batch> findById(Long batchId);

// =====================================================
// CHECK TRAINER DATE OVERLAP
// =====================================================

    @Query("""
SELECT CASE
    WHEN COUNT(b) > 0 THEN true
    ELSE false
END
FROM Batch b
WHERE b.trainer.personId = :personId
AND UPPER(b.batchStatus.batchStatusName) <> 'CANCELLED'
AND b.startDate IS NOT NULL
AND b.endDate IS NOT NULL
AND b.startDate <= :newEndDate
AND b.endDate >= :newStartDate
""")
    boolean existsOverlappingBatchForTrainer(
            @Param("personId") Long personId,
            @Param("newStartDate") java.time.LocalDate newStartDate,
            @Param("newEndDate") java.time.LocalDate newEndDate
    );

    // =====================================================
// CHECK TRAINER DATE OVERLAP FOR EDIT
// =====================================================

    @Query("""
SELECT CASE
    WHEN COUNT(b) > 0 THEN true
    ELSE false
END
FROM Batch b
WHERE b.trainer.personId = :personId
AND b.batchId <> :batchId
AND UPPER(b.batchStatus.batchStatusName) <> 'CANCELLED'
AND b.startDate IS NOT NULL
AND b.endDate IS NOT NULL
AND b.startDate <= :newEndDate
AND b.endDate >= :newStartDate
""")
    boolean existsOverlappingBatchForTrainerExceptBatch(
            @Param("personId") Long personId,
            @Param("batchId") Long batchId,
            @Param("newStartDate") java.time.LocalDate newStartDate,
            @Param("newEndDate") java.time.LocalDate newEndDate
    );

    // =====================================================
    // CHECK TRAINER DATE OVERLAP OUTSIDE A SCHEDULE
    // =====================================================
    // When one batch inside a trainer schedule is edited,
    // the later batches in that SAME schedule are shifted
    // automatically. Therefore those batches must not block
    // the edit. Only batches belonging to another schedule
    // should be considered conflicts.

    @Query("""
SELECT CASE
    WHEN COUNT(b) > 0 THEN true
    ELSE false
END
FROM Batch b
WHERE b.trainer.personId = :personId
AND b.batchId <> :batchId
AND UPPER(b.batchStatus.batchStatusName) <> 'CANCELLED'
AND b.startDate IS NOT NULL
AND b.endDate IS NOT NULL
AND b.startDate <= :newEndDate
AND b.endDate >= :newStartDate
AND NOT EXISTS (
    SELECT 1
    FROM BatchScheduleItem si
    WHERE si.batch.batchId = b.batchId
    AND si.schedule.scheduleId = :scheduleId
)
""")
    boolean existsOverlappingBatchForTrainerOutsideSchedule(
            @Param("personId") Long personId,
            @Param("batchId") Long batchId,
            @Param("scheduleId") Long scheduleId,
            @Param("newStartDate") java.time.LocalDate newStartDate,
            @Param("newEndDate") java.time.LocalDate newEndDate
    );


    @Query("""
        SELECT b
        FROM Batch b
        LEFT JOIN FETCH b.program
        LEFT JOIN FETCH b.batchStatus
        LEFT JOIN FETCH b.trainer t
        LEFT JOIN FETCH t.person
        WHERE t.personId = :personId
          AND (b.batchStatus IS NULL OR UPPER(b.batchStatus.batchStatusName) NOT IN ('COMPLETED', 'CANCELLED'))
        ORDER BY b.startDate DESC, b.batchName ASC
        """)
    List<Batch> findAttendanceBatchesByTrainerPersonId(@Param("personId") Long personId);
// Added by Shweta - 2026-11-05
// Only batches containing latest, synchronized,
// course-completed and non-dropped enrollments.

    @Query("""
    SELECT b
    FROM Batch b
    WHERE b.endDate IS NOT NULL
      AND b.endDate < :today
      AND b.salesTeamLeadPersonId IS NULL

      AND EXISTS (
          SELECT sb.studentBatchId
          FROM StudentBatch sb
          JOIN sb.studentApplication sa
          JOIN sa.applicationStage appStage
          JOIN sb.applicationStage batchStage

          WHERE sb.batch.batchId = b.batchId

            AND sb.studentBatchId = (
                SELECT MAX(sb2.studentBatchId)
                FROM StudentBatch sb2
                WHERE sb2.studentApplication.personId = sa.personId
            )

            AND UPPER(batchStage.applicationStageName)
                    IN ('COURSE_COMPLETED', 'GRADUATED')

            AND UPPER(appStage.applicationStageName)
                    IN ('COURSE_COMPLETED', 'GRADUATED')

            AND sb.droppedDate IS NULL
      )

    ORDER BY b.endDate DESC, b.batchId DESC
    """)
    List<Batch> findPendingSalesHandoverBatches(
            @Param("today") LocalDate today
    );
    // Added by Shweta - 2026-10-27
    @Query("""
    SELECT b
    FROM Batch b
    WHERE b.salesTeamLeadPersonId IS NOT NULL
    ORDER BY b.salesHandoverAt DESC, b.batchId DESC
    """)
    List<Batch> findAssignedSalesHandoverBatches();
// Added by Shweta - 2026-11-06
// Available future batches for an enrolled candidate.

    @Query("""
    SELECT new com.lms_erp.batch.dto.BatchResponse(
        b.batchId,
        b.batchCode,
        b.batchName,
        CONCAT(
            COALESCE(tp.firstName, ''),
            ' ',
            COALESCE(tp.lastName, '')
        ),
        p.programName,
        bs.batchStatusName,
        b.startDate,
        b.endDate,

        (
            SELECT COUNT(sb)
            FROM StudentBatch sb
            JOIN sb.applicationStage batchStage
            JOIN sb.studentApplication sa
            JOIN sa.applicationStage appStage
            WHERE sb.batch.batchId = b.batchId
              AND UPPER(batchStage.applicationStageName)
                    IN ('ENROLLED', 'IN_CLASS')
              AND UPPER(appStage.applicationStageName)
                    IN ('ENROLLED', 'IN_CLASS')
              AND sb.droppedDate IS NULL
              AND sb.completedDate IS NULL
        ),

        b.maxStudents
    )
    FROM Batch b
    JOIN b.program p
    LEFT JOIN b.trainer t
    LEFT JOIN t.person tp
    JOIN b.batchStatus bs

    WHERE p.programId = :programId
      AND b.startDate > :today
      AND b.endDate >= b.startDate

      AND UPPER(bs.batchStatusName)
            NOT IN ('COMPLETED', 'CANCELLED')

      AND (
          b.maxStudents IS NULL
          OR (
              SELECT COUNT(sb)
              FROM StudentBatch sb
              JOIN sb.applicationStage batchStage
              JOIN sb.studentApplication sa
              JOIN sa.applicationStage appStage
              WHERE sb.batch.batchId = b.batchId
                AND UPPER(batchStage.applicationStageName)
                      IN ('ENROLLED', 'IN_CLASS')
                AND UPPER(appStage.applicationStageName)
                      IN ('ENROLLED', 'IN_CLASS')
                AND sb.droppedDate IS NULL
                AND sb.completedDate IS NULL
          ) < b.maxStudents
      )

    ORDER BY b.startDate ASC, b.batchId ASC
    """)
    List<BatchResponse> findAvailableFutureBatchesForProgram(
            @Param("programId") Long programId,
            @Param("today") LocalDate today
    );
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT b
    FROM Batch b
    WHERE b.batchId = :batchId
    """)
    Optional<Batch> findByIdForUpdate(
            @Param("batchId") Long batchId
    );

    // =========================================================
    // BATCH TRANSFER - candidate destination batches
    // Same program, not the current batch, not completed/cancelled/ended.
    // =========================================================

    @Query("""
    SELECT b
    FROM Batch b
    JOIN FETCH b.batchStatus s
    WHERE b.program.programId = :programId
      AND b.batchId <> :excludeBatchId
      AND UPPER(s.batchStatusName) NOT IN ('COMPLETED', 'CANCELLED')
      AND (b.endDate IS NULL OR b.endDate >= :today)
    ORDER BY b.startDate ASC, b.batchName ASC
    """)
    List<Batch> findTransferCandidateBatches(
            @Param("programId") Long programId,
            @Param("excludeBatchId") Long excludeBatchId,
            @Param("today") LocalDate today
    );
}
