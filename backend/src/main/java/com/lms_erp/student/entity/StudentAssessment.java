package com.lms_erp.student.entity;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.student.enums.StudentAssessmentStatus;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "student_assessments",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_student_assessment",
                        columnNames = {
                                "batch_id",
                                "student_person_id",
                                "assessment_week",
                                "evaluator_type"
                        }
                )
        }
)
public class StudentAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "student_assessment_id")
    private Long studentAssessmentId;

    @Column(name = "batch_id", nullable = false)
    private Long batchId;

    @Column(name = "student_person_id", nullable = false)
    private Long studentPersonId;

    @Column(name = "assessment_week", nullable = false)
    private Integer assessmentWeek;

    @Column(name = "evaluator_type", nullable = false, length = 30)
    private String evaluatorType;

    @Column(name = "evaluator_person_id", nullable = false)
    private Long evaluatorPersonId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private StudentAssessmentStatus status = StudentAssessmentStatus.IN_PROGRESS;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = UtcDateTime.now();

        createdAt = now;
        updatedAt = now;

        if (status == null) {
            status = StudentAssessmentStatus.IN_PROGRESS;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = UtcDateTime.now();
    }

    public Long getStudentAssessmentId() {
        return studentAssessmentId;
    }

    public void setStudentAssessmentId(Long studentAssessmentId) {
        this.studentAssessmentId = studentAssessmentId;
    }

    public Long getBatchId() {
        return batchId;
    }

    public void setBatchId(Long batchId) {
        this.batchId = batchId;
    }

    public Long getStudentPersonId() {
        return studentPersonId;
    }

    public void setStudentPersonId(Long studentPersonId) {
        this.studentPersonId = studentPersonId;
    }

    public Integer getAssessmentWeek() {
        return assessmentWeek;
    }

    public void setAssessmentWeek(Integer assessmentWeek) {
        this.assessmentWeek = assessmentWeek;
    }

    public String getEvaluatorType() {
        return evaluatorType;
    }

    public void setEvaluatorType(String evaluatorType) {
        this.evaluatorType = evaluatorType;
    }

    public Long getEvaluatorPersonId() {
        return evaluatorPersonId;
    }

    public void setEvaluatorPersonId(Long evaluatorPersonId) {
        this.evaluatorPersonId = evaluatorPersonId;
    }

    public StudentAssessmentStatus getStatus() {
        return status;
    }

    public void setStatus(StudentAssessmentStatus status) {
        this.status = status;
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

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }
}