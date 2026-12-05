package com.lms_erp.student.entity;

import com.lms_erp.common.UtcDateTime;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "student_assessment_topic_results",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_assessment_topic_result",
                        columnNames = {
                                "student_assessment_id",
                                "curriculum_topic_id"
                        }
                )
        }
)
public class StudentAssessmentTopicResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "student_assessment_topic_result_id")
    private Long studentAssessmentTopicResultId;

    @Column(name = "student_assessment_id", nullable = false)
    private Long studentAssessmentId;

    @Column(name = "curriculum_topic_id", nullable = false)
    private Long curriculumTopicId;

    @Column(name = "performance_level", nullable = false, length = 30)
    private String performanceLevel;

    @Column(name = "comment", nullable = false, columnDefinition = "TEXT")
    private String comment;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = UtcDateTime.now();

        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = UtcDateTime.now();
    }

    public Long getStudentAssessmentTopicResultId() {
        return studentAssessmentTopicResultId;
    }

    public void setStudentAssessmentTopicResultId(
            Long studentAssessmentTopicResultId
    ) {
        this.studentAssessmentTopicResultId =
                studentAssessmentTopicResultId;
    }

    public Long getStudentAssessmentId() {
        return studentAssessmentId;
    }

    public void setStudentAssessmentId(Long studentAssessmentId) {
        this.studentAssessmentId = studentAssessmentId;
    }

    public Long getCurriculumTopicId() {
        return curriculumTopicId;
    }

    public void setCurriculumTopicId(Long curriculumTopicId) {
        this.curriculumTopicId = curriculumTopicId;
    }

    public String getPerformanceLevel() {
        return performanceLevel;
    }

    public void setPerformanceLevel(String performanceLevel) {
        this.performanceLevel = performanceLevel;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}