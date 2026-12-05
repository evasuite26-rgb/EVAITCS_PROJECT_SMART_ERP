package com.lms_erp.student.repository;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.sales.dto.SalesStudentResponse;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface StudentBatchRepository
        extends JpaRepository<StudentBatch, Long> {

    // Added by Shweta - 2026-12-02
    // Eligible Week-9 enrollments only. The latest enrollment per candidate
    // wins; dropped/completed/cancelled/ended enrollments are excluded.
    // PESSIMISTIC_WRITE prevents two scheduler instances allocating the same row.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {
            "studentApplication", "studentApplication.person",
            "studentApplication.applicationStage", "applicationStage",
            "batch", "batch.batchStatus"
    })
    @Query("""
        SELECT sb
        FROM StudentBatch sb
        JOIN sb.studentApplication sa
        JOIN sa.applicationStage appStage
        JOIN sb.applicationStage batchStage
        JOIN sb.batch b
        JOIN b.batchStatus bs
        WHERE b.startDate IS NOT NULL
          AND b.startDate <= :weekNineDate
          AND (b.endDate IS NULL OR b.endDate >= :today)
          AND UPPER(TRIM(bs.batchStatusName)) NOT IN ('CANCELLED', 'COMPLETED')
          AND sb.droppedDate IS NULL
          AND sb.completedDate IS NULL
          AND UPPER(TRIM(batchStage.applicationStageName))
                IN ('ENROLLED', 'SUCCESSFULLY_ENROLLED', 'IN_CLASS')
          AND UPPER(TRIM(appStage.applicationStageName))
                IN ('ENROLLED', 'SUCCESSFULLY_ENROLLED', 'IN_CLASS')
          AND NOT EXISTS (
              SELECT newer.studentBatchId
              FROM StudentBatch newer
              WHERE newer.studentApplication = sa
                AND newer.studentBatchId > sb.studentBatchId
          )
        ORDER BY sb.studentBatchId ASC
        """)
    List<StudentBatch> findEligibleWeekNineEnrollmentsForUpdate(
            @Param("weekNineDate") LocalDate weekNineDate,
            @Param("today") LocalDate today
    );


    // =========================================================
    // BASIC METHODS
    // =========================================================

    long countByBatchBatchId(Long batchId);

    /**
     - Counts only currently enrolled students for batch capacity/current strength.

     - Dropped and course-completed students are excluded by their batch stage.

     */

// Count all active training enrollments for batch capacity and strength.

    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    JOIN sb.applicationStage batchStage
    JOIN sb.studentApplication sa
    JOIN sa.applicationStage applicationStage
    WHERE sb.batch.batchId = :batchId
      AND UPPER(batchStage.applicationStageName)
            IN ('ENROLLED', 'IN_CLASS')
      AND UPPER(applicationStage.applicationStageName)
            IN ('ENROLLED', 'IN_CLASS')
      AND sb.droppedDate IS NULL
      AND sb.completedDate IS NULL
    """)
    long countCurrentlyEnrolledStudentsByBatchId(
            @Param("batchId") Long batchId
    );
    boolean existsByStudentApplicationPersonPersonIdAndBatchBatchId(
            Long personId,
            Long batchId
    );

    boolean existsByStudentApplicationPersonPersonId(
            Long personId
    );

    List<StudentBatch> findByBatch(Batch batch);

    List<StudentBatch> findByBatchBatchId(Long batchId);

    Optional<StudentBatch> findByBatchBatchIdAndStudentApplicationPersonPersonId(
            Long batchId,
            Long studentPersonId
    );

    Optional<StudentBatch> findTopByStudentApplicationOrderByAssignedDateDesc(
            StudentApplication studentApplication
    );

    boolean existsByStudentApplicationPersonId(Long personId);

    Optional<StudentBatch> findByStudentApplicationPersonPersonId(
            Long personId
    );

    // =========================================================
    // TRAINER
    // =========================================================

    @Query("""
            SELECT sb
            FROM StudentBatch sb
            JOIN FETCH sb.studentApplication sa
            JOIN FETCH sa.person p
            JOIN FETCH sb.batch b
            JOIN FETCH b.program
            JOIN FETCH b.trainer t
            WHERE t.personId = :personId
            ORDER BY p.firstName
            """)
    List<StudentBatch> findStudentsByTrainerPersonId(
            @Param("personId") Long personId
    );

    @Query("""
            SELECT COUNT(sb)
            FROM StudentBatch sb
            WHERE sb.batch.trainer.personId = :personId
            """)
    Long countStudentsByTrainer(
            @Param("personId") Long personId
    );

    @Query("""
            SELECT sb
            FROM StudentBatch sb
            JOIN FETCH sb.studentApplication sa
            JOIN FETCH sa.person p
            JOIN FETCH sa.applicationStage aps
            JOIN FETCH sb.batch b
            JOIN FETCH b.program
            JOIN FETCH b.trainer t
            JOIN FETCH b.batchStatus bs
            WHERE t.personId = :personId
              AND UPPER(bs.batchStatusName) = 'ONGOING'
              AND UPPER(aps.applicationStageName) = 'IN_CLASS'
            ORDER BY p.firstName
            """)
    List<StudentBatch> findCurrentBatchStudentsByTrainerPersonId(
            @Param("personId") Long personId
    );


// Course completed means the enrollment and application
// both have reached COURSE_COMPLETED.

    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    JOIN sb.applicationStage batchStage
    JOIN sb.studentApplication sa
    JOIN sa.applicationStage applicationStage
    WHERE sb.batch.batchId = :batchId
      AND UPPER(batchStage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
      AND UPPER(applicationStage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
    """)
    Long countGraduatedStudents(
            @Param("batchId") Long batchId
    );


// Dropped count includes the dropped stage or recorded dropped date.

    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    JOIN sb.studentApplication sa
    LEFT JOIN sb.applicationStage batchStage
    LEFT JOIN sa.applicationStage applicationStage
    WHERE sb.batch.batchId = :batchId
      AND (
          UPPER(batchStage.applicationStageName) = 'DROPPED'
          OR UPPER(applicationStage.applicationStageName) = 'DROPPED'
          OR sb.droppedDate IS NOT NULL
      )
    """)
    Long countDroppedStudents(
            @Param("batchId") Long batchId
    );

// Active enrollment includes ENROLLED and IN_CLASS.

    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    JOIN sb.applicationStage batchStage
    JOIN sb.studentApplication sa
    JOIN sa.applicationStage applicationStage
    WHERE sb.batch.batchId = :batchId

      AND UPPER(batchStage.applicationStageName)
            IN ('ENROLLED', 'IN_CLASS')

      AND UPPER(applicationStage.applicationStageName)
            IN ('ENROLLED', 'IN_CLASS')

      AND sb.droppedDate IS NULL
      AND sb.completedDate IS NULL
    """)
    Long countActiveStudents(
            @Param("batchId") Long batchId
    );

    Optional<StudentBatch> findTopByStudentApplicationPersonPersonIdOrderByAssignedDateDesc(
            Long personId
    );// Added by Shweta - 2026-10-27
// Only Admin-handed-over, course-completed, non-dropped
// candidates are visible to the assigned Sales Team Lead.

    @Query(
            value = """
            SELECT new com.lms_erp.sales.dto.SalesStudentResponse(
                p.personId,
                CONCAT(
                    COALESCE(p.firstName, ''),
                    ' ',
                    COALESCE(p.middleName, ''),
                    ' ',
                    COALESCE(p.lastName, '')
                ),
                b.batchId,
                b.batchName,
                sb.completedDate,
                CASE
                    WHEN EXISTS (
                        SELECT ssa.salesStudentAssignmentId
                        FROM SalesStudentAssignment ssa
                        WHERE ssa.student.personId = p.personId
                    )
                    THEN true
                    ELSE false
                END
            )
            FROM StudentBatch sb
            JOIN sb.studentApplication sa
            JOIN sa.person p
            JOIN sa.applicationStage applicationStage
            JOIN sb.batch b
            JOIN sb.applicationStage aps

            WHERE sb.studentBatchId = (
                SELECT MAX(sb2.studentBatchId)
                FROM StudentBatch sb2
                WHERE sb2.studentApplication.personId = sa.personId
            )

            AND UPPER(aps.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')

            AND UPPER(applicationStage.applicationStageName) <> 'DROPPED'

            AND sb.droppedDate IS NULL

            AND b.salesTeamLeadPersonId = :teamLeadPersonId

            AND (
                :search IS NULL
                OR :search = ''
                OR LOWER(
                    CONCAT(
                        COALESCE(p.firstName, ''),
                        ' ',
                        COALESCE(p.middleName, ''),
                        ' ',
                        COALESCE(p.lastName, '')
                    )
                ) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(b.batchName) LIKE
                    LOWER(CONCAT('%', :search, '%'))
            )

            ORDER BY p.firstName ASC, p.lastName ASC
            """,

            countQuery = """
            SELECT COUNT(sb)
            FROM StudentBatch sb
            JOIN sb.studentApplication sa
            JOIN sa.person p
            JOIN sa.applicationStage applicationStage
            JOIN sb.batch b
            JOIN sb.applicationStage aps

            WHERE sb.studentBatchId = (
                SELECT MAX(sb2.studentBatchId)
                FROM StudentBatch sb2
                WHERE sb2.studentApplication.personId = sa.personId
            )

            AND UPPER(aps.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')

            AND UPPER(applicationStage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')

            AND sb.droppedDate IS NULL

            AND b.salesTeamLeadPersonId = :teamLeadPersonId

            AND (
                :search IS NULL
                OR :search = ''
                OR LOWER(
                    CONCAT(
                        COALESCE(p.firstName, ''),
                        ' ',
                        COALESCE(p.middleName, ''),
                        ' ',
                        COALESCE(p.lastName, '')
                    )
                ) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(b.batchName) LIKE
                    LOWER(CONCAT('%', :search, '%'))
            )
            """
    )
    Page<SalesStudentResponse> findSalesEligibleStudents(
            @Param("search") String search,
            @Param("teamLeadPersonId") Long teamLeadPersonId,
            Pageable pageable
    );

// Attendance is available only for students whose batch
// and overall application are both IN_CLASS.

    @Query("""
    SELECT sb
    FROM StudentBatch sb
    JOIN FETCH sb.studentApplication sa
    JOIN FETCH sa.person p
    JOIN FETCH sa.applicationStage applicationStage
    JOIN FETCH sb.applicationStage batchStage
    JOIN FETCH sb.batch b
    WHERE b.batchId = :batchId

      AND UPPER(batchStage.applicationStageName) = 'IN_CLASS'
      AND UPPER(applicationStage.applicationStageName) = 'IN_CLASS'

      AND sb.droppedDate IS NULL
      AND sb.completedDate IS NULL

    ORDER BY p.firstName ASC, p.lastName ASC
    """)
    List<StudentBatch> findActiveAttendanceStudentsByBatchId(
            @Param("batchId") Long batchId
    );
    // Added by Shweta - 2026-10-27
    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    JOIN sb.applicationStage stage
    JOIN sb.studentApplication sa
    JOIN sa.applicationStage applicationStage
    WHERE sb.batch.batchId = :batchId
      AND sb.droppedDate IS NULL
      AND UPPER(stage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
     AND UPPER(applicationStage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
      AND sb.studentBatchId = (
          SELECT MAX(sb2.studentBatchId)
          FROM StudentBatch sb2
          WHERE sb2.studentApplication.personId = sa.personId
      )
    """)
    long countEligibleSalesHandoverStudents(
            @Param("batchId") Long batchId
    );
    Optional<StudentBatch>
    findTopByStudentApplicationPersonPersonIdOrderByStudentBatchIdDesc(
            Long personId
    );


    @Query("""
    SELECT sb
    FROM StudentBatch sb
    JOIN FETCH sb.batch b
    JOIN FETCH sb.applicationStage batchStage
    JOIN FETCH sb.studentApplication sa
    JOIN FETCH sa.applicationStage appStage

    WHERE UPPER(batchStage.applicationStageName)
              IN ('ENROLLED', 'IN_CLASS', 'COURSE_COMPLETED', 'GRADUATED')

      AND UPPER(appStage.applicationStageName)
              IN ('ENROLLED', 'IN_CLASS', 'COURSE_COMPLETED', 'GRADUATED')

      AND (
          UPPER(batchStage.applicationStageName) NOT IN ('COURSE_COMPLETED', 'GRADUATED')
          OR UPPER(appStage.applicationStageName) NOT IN ('COURSE_COMPLETED', 'GRADUATED')
      )

      AND sb.droppedDate IS NULL

      AND b.endDate < :today

      AND sb.studentBatchId = (
          SELECT MAX(sb2.studentBatchId)
          FROM StudentBatch sb2
          WHERE sb2.studentApplication.personId = sa.personId
      )

    ORDER BY sb.studentBatchId ASC
    """)
    List<StudentBatch> findStudentsEligibleForAutomaticCompletion(
            @Param("today") LocalDate today
    );

    @Query(
            value = """
        SELECT new com.lms_erp.sales.dto.SalesStudentResponse(
            p.personId,
            CONCAT(
                COALESCE(p.firstName, ''),
                ' ',
                COALESCE(p.middleName, ''),
                ' ',
                COALESCE(p.lastName, '')
            ),
            b.batchId,
            b.batchName,
            sb.completedDate,
            false
        )
        FROM StudentBatch sb
        JOIN sb.studentApplication sa
        JOIN sa.person p
        JOIN sa.applicationStage applicationStage
        JOIN sb.batch b
        JOIN sb.applicationStage aps

        WHERE sb.studentBatchId = (
            SELECT MAX(sb2.studentBatchId)
            FROM StudentBatch sb2
            WHERE sb2.studentApplication.personId = sa.personId
        )

        AND UPPER(aps.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
      AND UPPER(applicationStage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
        AND sb.droppedDate IS NULL
        AND b.salesTeamLeadPersonId = :teamLeadPersonId

        AND NOT EXISTS (
            SELECT ssa.salesStudentAssignmentId
            FROM SalesStudentAssignment ssa
            WHERE ssa.student.personId = p.personId
        )

        AND (
            :search IS NULL
            OR :search = ''
            OR LOWER(
                CONCAT(
                    COALESCE(p.firstName, ''),
                    ' ',
                    COALESCE(p.middleName, ''),
                    ' ',
                    COALESCE(p.lastName, '')
                )
            ) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(b.batchName) LIKE
                LOWER(CONCAT('%', :search, '%'))
        )

        ORDER BY p.firstName ASC, p.lastName ASC
        """,

            countQuery = """
        SELECT COUNT(sb)
        FROM StudentBatch sb
        JOIN sb.studentApplication sa
        JOIN sa.person p
        JOIN sa.applicationStage applicationStage
        JOIN sb.batch b
        JOIN sb.applicationStage aps

        WHERE sb.studentBatchId = (
            SELECT MAX(sb2.studentBatchId)
            FROM StudentBatch sb2
            WHERE sb2.studentApplication.personId = sa.personId
        )

        AND UPPER(aps.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
        AND UPPER(applicationStage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')
        AND sb.droppedDate IS NULL
        AND b.salesTeamLeadPersonId = :teamLeadPersonId

        AND NOT EXISTS (
            SELECT ssa.salesStudentAssignmentId
            FROM SalesStudentAssignment ssa
            WHERE ssa.student.personId = p.personId
        )

        AND (
            :search IS NULL
            OR :search = ''
            OR LOWER(
                CONCAT(
                    COALESCE(p.firstName, ''),
                    ' ',
                    COALESCE(p.middleName, ''),
                    ' ',
                    COALESCE(p.lastName, '')
                )
            ) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(b.batchName) LIKE
                LOWER(CONCAT('%', :search, '%'))
        )
        """
    )
    Page<SalesStudentResponse> findFirstTimeAssignableSalesStudents(
            @Param("search") String search,
            @Param("teamLeadPersonId") Long teamLeadPersonId,
            Pageable pageable
    );

// Count first-time unassigned Sales candidates
// belonging only to the logged-in Team Lead.

    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    JOIN sb.studentApplication sa
    JOIN sa.person p
    JOIN sa.applicationStage applicationStage
    JOIN sb.batch b
    JOIN sb.applicationStage stage

    WHERE sb.studentBatchId = (
        SELECT MAX(sb2.studentBatchId)
        FROM StudentBatch sb2
        WHERE sb2.studentApplication.personId = sa.personId
    )

    AND UPPER(stage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')

    AND UPPER(applicationStage.applicationStageName) IN ('COURSE_COMPLETED', 'GRADUATED')

    AND sb.droppedDate IS NULL

    AND b.salesTeamLeadPersonId = :teamLeadPersonId

    AND NOT EXISTS (
        SELECT assignment.salesStudentAssignmentId
        FROM SalesStudentAssignment assignment
        WHERE assignment.student.personId = p.personId
    )
    """)
    long countUnassignedSalesCandidatesForTeamLead(
            @Param("teamLeadPersonId") Long teamLeadPersonId
    );

// Students whose batch has started but not ended.

    // Added by Shweta - 2026-11-05
// Find active batch enrollments that must move to IN_CLASS.
// Supports ENROLLED/IN_CLASS mismatch repair.

    @Query("""
    SELECT sb
    FROM StudentBatch sb
    JOIN FETCH sb.batch b
    JOIN FETCH sb.applicationStage batchStage
    JOIN FETCH sb.studentApplication sa
    JOIN FETCH sa.applicationStage appStage

    WHERE UPPER(batchStage.applicationStageName)
              IN ('ENROLLED', 'IN_CLASS')

      AND UPPER(appStage.applicationStageName)
              IN ('ENROLLED', 'IN_CLASS')

      AND (
          UPPER(batchStage.applicationStageName) = 'ENROLLED'
          OR UPPER(appStage.applicationStageName) = 'ENROLLED'
      )

      AND sb.completedDate IS NULL
      AND sb.droppedDate IS NULL

      AND b.startDate <= :today
      AND b.endDate >= :today

      AND sb.studentBatchId = (
          SELECT MAX(sb2.studentBatchId)
          FROM StudentBatch sb2
          WHERE sb2.studentApplication.personId = sa.personId
      )

    ORDER BY sb.studentBatchId ASC
    """)
    List<StudentBatch> findStudentsEligibleForAutomaticInClass(
            @Param("today") LocalDate today
    );

    // =========================================================
    // BATCH TRANSFER
    // =========================================================

    // Row-locks the student's enrollment so concurrent / repeated transfer
    // submissions are serialised.
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT sb
    FROM StudentBatch sb
    WHERE sb.studentApplication.personId = :personId
      AND sb.batch.batchId = :batchId
    """)
    Optional<StudentBatch> findForTransfer(
            @Param("personId") Long personId,
            @Param("batchId") Long batchId
    );

    @Query("""
    SELECT sb
    FROM StudentBatch sb
    WHERE sb.studentApplication.personId = :personId
      AND sb.batch.batchId = :batchId
    """)
    Optional<StudentBatch> findForTransferReadOnly(
            @Param("personId") Long personId,
            @Param("batchId") Long batchId
    );

    // Added by Shweta - 2026-11-19
    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    WHERE sb.studentApplication.counselor.personId = :personId
      AND sb.assignedDate >= :fromDateTime
      AND sb.assignedDate < :toDateTime
    """)
    long countBatchAssignmentsForCounsellorInPeriod(
            @Param("personId") Long personId,
            @Param("fromDateTime") java.time.LocalDateTime fromDateTime,
            @Param("toDateTime") java.time.LocalDateTime toDateTime
    );

    @Query("""
    SELECT COUNT(sb)
    FROM StudentBatch sb
    WHERE sb.studentApplication.counselor.personId = :personId
      AND sb.assignedDate >= :fromDateTime
      AND sb.assignedDate < :toDateTime
      AND (
          sb.droppedDate IS NULL
          OR sb.droppedDate > :toDate
      )
    """)
    long countRetainedBatchAssignmentsForCounsellorInPeriod(
            @Param("personId") Long personId,
            @Param("fromDateTime") java.time.LocalDateTime fromDateTime,
            @Param("toDateTime") java.time.LocalDateTime toDateTime,
            @Param("toDate") java.time.LocalDate toDate
    );


    // Added by Shweta - 2026-11-20
    @Query("""
        SELECT sb.applicationStage.applicationStageName, COUNT(sb)
        FROM StudentBatch sb
        GROUP BY sb.applicationStage.applicationStageName
        ORDER BY sb.applicationStage.applicationStageName
        """)
    List<Object[]> getEnrollmentStageDistribution();

    // Added by Shweta - 2026-11-20
    @Query("""
        SELECT COUNT(sb)
        FROM StudentBatch sb
        JOIN sb.applicationStage batchStage
        JOIN sb.studentApplication sa
        JOIN sa.applicationStage applicationStage
        WHERE UPPER(batchStage.applicationStageName)
                  IN ('ENROLLED', 'IN_CLASS')
          AND UPPER(applicationStage.applicationStageName)
                  IN ('ENROLLED', 'IN_CLASS')
          AND sb.droppedDate IS NULL
          AND sb.completedDate IS NULL
        """)
    long countActiveEnrollments();

    // Added by Shweta - 2026-11-20
    @Query("""
        SELECT COUNT(sb)
        FROM StudentBatch sb
        JOIN sb.applicationStage batchStage
        JOIN sb.studentApplication sa
        JOIN sa.applicationStage applicationStage
        WHERE UPPER(batchStage.applicationStageName)
                  IN ('COURSE_COMPLETED', 'GRADUATED')
          AND UPPER(applicationStage.applicationStageName)
                  IN ('COURSE_COMPLETED', 'GRADUATED')
        """)
    long countCompletedEnrollments();

    // Added by Shweta - 2026-11-20
    @Query("""
        SELECT COUNT(sb)
        FROM StudentBatch sb
        LEFT JOIN sb.applicationStage batchStage
        LEFT JOIN sb.studentApplication sa
        LEFT JOIN sa.applicationStage applicationStage
        WHERE UPPER(batchStage.applicationStageName) = 'DROPPED'
           OR UPPER(applicationStage.applicationStageName) = 'DROPPED'
           OR sb.droppedDate IS NOT NULL
        """)
    long countDroppedEnrollments();

}