package com.lms_erp.student.entity;

import com.lms_erp.student.enums.TechnicalDifficulty;
import com.lms_erp.student.enums.TechnicalArea;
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
        name = "technical_question_ratings",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_screening_question_order",
                        columnNames = {
                                "screening_session_id",
                                "question_order"
                        }
                )
        },
        indexes = {
                @Index(name = "idx_tqr_session", columnList = "screening_session_id"),
                @Index(name = "idx_tqr_question", columnList = "question_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class TechnicalQuestionRating {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "rating_id")
    private Long ratingId;

    @Column(name = "screening_session_id", nullable = false)
    private Long screeningSessionId;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(name = "question_text_snapshot", nullable = false, columnDefinition = "TEXT")
    private String questionTextSnapshot;

    @Column(name = "area_snapshot", nullable = false, length = 30)
    private String areaSnapshot;

    @Column(name = "thread_snapshot", nullable = false, length = 100)
    private String threadSnapshot;

    @Column(name = "difficulty_snapshot", nullable = false, length = 20)
    private String difficultySnapshot;

    @Column(name = "question_order", nullable = false)
    private Integer questionOrder;

    @Enumerated(EnumType.STRING)
    @Column(name = "rating", length = 20)
    private TechnicalRating rating;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}