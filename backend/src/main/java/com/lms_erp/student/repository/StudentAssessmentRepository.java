package com.lms_erp.student.repository;

import com.lms_erp.student.entity.StudentAssessment;
import com.lms_erp.student.enums.StudentAssessmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface StudentAssessmentRepository
        extends JpaRepository<StudentAssessment, Long> {

    Optional<StudentAssessment>
    findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType
    );

    List<StudentAssessment>
    findByBatchIdAndAssessmentWeekAndEvaluatorType(
            Long batchId,
            Integer assessmentWeek,
            String evaluatorType
    );

    List<StudentAssessment>
    findByStudentPersonIdAndAssessmentWeek(
            Long studentPersonId,
            Integer assessmentWeek
    );

    List<StudentAssessment>
    findByStudentPersonIdAndStatusOrderByBatchIdAscAssessmentWeekAscEvaluatorTypeAsc(
            Long studentPersonId,
            StudentAssessmentStatus status
    );

    List<StudentAssessment>
    findByStudentPersonIdAndAssessmentWeekLessThanAndStatus(
            Long studentPersonId,
            Integer assessmentWeek,
            StudentAssessmentStatus status
    );

    long countByBatchIdAndAssessmentWeekAndEvaluatorType(
            Long batchId,
            Integer assessmentWeek,
            String evaluatorType
    );

    long countByBatchIdAndAssessmentWeekAndEvaluatorTypeAndStatus(
            Long batchId,
            Integer assessmentWeek,
            String evaluatorType,
            StudentAssessmentStatus status
    );

    // Added by Shweta - 2026-11-20
    long countByStatus(StudentAssessmentStatus status);

    // Added by Shweta - 2026-11-20
    long countByCompletedAtGreaterThanEqualAndCompletedAtLessThan(
            LocalDateTime from,
            LocalDateTime to
    );

    // Added by Shweta - 2026-11-21
    List<StudentAssessment>
    findByCompletedAtGreaterThanEqualAndCompletedAtLessThanAndStatus(
            LocalDateTime from,
            LocalDateTime to,
            StudentAssessmentStatus status
    );

    // Added by Shweta - 2026-11-25
    // Executive dashboard: [evaluatorId, assessments, completed]
    @Query("""
            SELECT a.evaluatorPersonId,
                   COUNT(a),
                   SUM(CASE WHEN a.status =
                       com.lms_erp.student.enums.StudentAssessmentStatus.COMPLETED
                       THEN 1 ELSE 0 END)
            FROM StudentAssessment a
            WHERE UPPER(a.evaluatorType) = :evaluatorType
              AND a.evaluatorPersonId IS NOT NULL
              AND a.createdAt >= :fromDateTime
              AND a.createdAt < :toDateTime
            GROUP BY a.evaluatorPersonId
            """)
    List<Object[]> countByEvaluatorInPeriod(
            @Param("evaluatorType") String evaluatorType,
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTime") LocalDateTime toDateTime
    );
}