package com.lms_erp.student.repository;

import com.lms_erp.student.entity.StudentAssessmentTopicResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface StudentAssessmentTopicResultRepository
        extends JpaRepository<StudentAssessmentTopicResult, Long> {

    List<StudentAssessmentTopicResult>
    findByStudentAssessmentId(
            Long studentAssessmentId
    );

    Optional<StudentAssessmentTopicResult>
    findByStudentAssessmentIdAndCurriculumTopicId(
            Long studentAssessmentId,
            Long curriculumTopicId
    );

    boolean existsByStudentAssessmentIdAndCurriculumTopicId(
            Long studentAssessmentId,
            Long curriculumTopicId
    );

    long countByStudentAssessmentId(
            Long studentAssessmentId
    );


    // Added by Shweta - 2026-11-20
    @Query(value = """
        SELECT r.performance_level, COUNT(*)
        FROM student_assessment_topic_results r
        INNER JOIN student_assessments a
            ON a.student_assessment_id = r.student_assessment_id
        WHERE a.completed_at >= :fromDateTime
          AND a.completed_at < :toDateTime
        GROUP BY r.performance_level
        """, nativeQuery = true)
    List<Object[]> getAssessmentPerformanceLevelDistribution(
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTime") LocalDateTime toDateTime
    );

    // Added by Shweta - 2026-11-21
    List<StudentAssessmentTopicResult>
    findByStudentAssessmentIdIn(List<Long> assessmentIds);

}