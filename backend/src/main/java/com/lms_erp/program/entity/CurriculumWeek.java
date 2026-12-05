package com.lms_erp.program.entity;

import com.lms_erp.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "curriculum_weeks",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_curriculum_week_number",
                        columnNames = {"curriculum_version_id", "week_number"}
                ),
                @UniqueConstraint(
                        name = "uk_curriculum_week_order",
                        columnNames = {"curriculum_version_id", "display_order"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumWeek extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "curriculum_week_id")
    private Long curriculumWeekId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "curriculum_version_id", nullable = false)
    private ProgramCurriculumVersion curriculumVersion;

    @Column(name = "week_number", nullable = false)
    private Integer weekNumber;

    @Column(name = "week_title", nullable = false, length = 255)
    private String weekTitle;

    @Column(name = "week_focus", columnDefinition = "TEXT")
    private String weekFocus;

    @Column(name = "teaching_days", nullable = false)
    @Builder.Default
    private Integer teachingDays = 5;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;
}