package com.lms_erp.trainer.entity;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.student.entity.StudentBatch;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "trainer_student_day_zero_assessments",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_trainer_student_day_zero",
                        columnNames = "student_batch_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class TrainerStudentDayZeroAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "trainer_day_zero_assessment_id")
    private Long trainerDayZeroAssessmentId;

    // =====================================================
    // STUDENT + BATCH
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "student_batch_id",
            nullable = false
    )
    private StudentBatch studentBatch;

    // =====================================================
    // TRAINER
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "trainer_person_id",
            nullable = false
    )
    private Employee trainer;

    // =====================================================
    // DAY ZERO RATINGS
    // =====================================================

    @Enumerated(EnumType.STRING)
    @Column(name = "communication_rating")
    private Rating communicationRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "confidence_composure_rating")
    private Rating confidenceComposureRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "interaction_engagement_rating")
    private Rating interactionEngagementRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "structured_thinking_rating")
    private Rating structuredThinkingRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "listening_understanding_rating")
    private Rating listeningUnderstandingRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "professionalism_attitude_rating")
    private Rating professionalismAttitudeRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "enthusiasm_interest_rating")
    private Rating enthusiasmInterestRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "handling_i_dont_know_rating")
    private Rating handlingIDontKnowRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "personality_rating")
    private Rating personalityRating;

    // =====================================================
    // FEEDBACK
    // =====================================================

    @Column(
            name = "trainer_feedback",
            columnDefinition = "TEXT"
    )
    private String trainerFeedback;

    // =====================================================
    // DATE
    // =====================================================

    @Column(
            name = "assessment_date",
            nullable = false
    )
    private LocalDate assessmentDate;

    // =====================================================
    // AUDIT
    // =====================================================

    @Column(
            name = "created_at",
            nullable = false,
            insertable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            nullable = false,
            insertable = false,
            updatable = false
    )
    private LocalDateTime updatedAt;

    // =====================================================
    // RATING ENUM
    // =====================================================

    public enum Rating {

        POOR,
        FAIR,
        GOOD,
        EXCELLENT
    }
}