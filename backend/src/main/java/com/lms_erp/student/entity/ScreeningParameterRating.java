package com.lms_erp.student.entity;

import com.lms_erp.student.enums.CommunicationParameter;
import com.lms_erp.student.enums.ScreeningStage;
import com.lms_erp.student.enums.TechnicalRating;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "screening_parameter_ratings",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_screening_parameter_assessor",
                        columnNames = {
                                "screening_session_id",
                                "stage",
                                "parameter_code",
                                "assessor_person_id"
                        }
                ),
                @UniqueConstraint(
                        name = "uk_day_zero_parameter_assessor",
                        columnNames = {"day_zero_assessment_id", "parameter_code", "assessor_person_id"}
                )
        },
        indexes = {
                @Index(name = "idx_spr_session", columnList = "screening_session_id"),
                @Index(name = "idx_spr_assessor", columnList = "assessor_person_id"),
                @Index(name = "idx_spr_day_zero_assessment", columnList = "day_zero_assessment_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class ScreeningParameterRating {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "rating_id")
    private Long ratingId;

    @Column(name = "screening_session_id")
    private Long screeningSessionId;

    @Column(name = "day_zero_assessment_id")
    private Long dayZeroAssessmentId;

    @Enumerated(EnumType.STRING)
    @Column(name = "stage", nullable = false, length = 30)
    private ScreeningStage stage;

    @Enumerated(EnumType.STRING)
    @Column(name = "parameter_code", nullable = false, length = 50)
    private CommunicationParameter parameterCode;

    @Column(name = "assessor_person_id", nullable = false)
    private Long assessorPersonId;

    @Enumerated(EnumType.STRING)
    @Column(name = "rating", nullable = false, length = 20)
    private TechnicalRating rating;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}