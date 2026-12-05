package com.lms_erp.student.entity;

import com.lms_erp.student.enums.TechnicalArea;
import com.lms_erp.student.enums.TechnicalDifficulty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "technical_questions",
        indexes = {
                @Index(
                        name = "idx_tq_area_difficulty",
                        columnList = "area,difficulty"
                ),
                @Index(
                        name = "idx_tq_thread",
                        columnList = "thread"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class TechnicalQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "question_id")
    private Long questionId;

    @Enumerated(EnumType.STRING)
    @Column(name = "area", nullable = false, length = 30)
    private TechnicalArea area;

    @Column(name = "thread", nullable = false, length = 100)
    private String thread;

    @Enumerated(EnumType.STRING)
    @Column(name = "difficulty", nullable = false, length = 20)
    private TechnicalDifficulty difficulty;

    @Column(name = "question_text", nullable = false, columnDefinition = "TEXT")
    private String questionText;

    @Column(name = "model_answer", nullable = false, columnDefinition = "TEXT")
    private String modelAnswer;

    @Column(name = "active", nullable = false)
    private Boolean active = true;
}