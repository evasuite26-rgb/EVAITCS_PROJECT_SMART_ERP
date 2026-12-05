package com.lms_erp.program.entity;

import com.lms_erp.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "curriculum_milestones",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_curriculum_milestone_week",
                        columnNames = {"curriculum_version_id", "end_week_number"}
                ),
                @UniqueConstraint(
                        name = "uk_curriculum_milestone_order",
                        columnNames = {"curriculum_version_id", "display_order"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumMilestone extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "milestone_id")
    private Long milestoneId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "curriculum_version_id", nullable = false)
    private ProgramCurriculumVersion curriculumVersion;

    @Column(name = "milestone_name", nullable = false, length = 150)
    private String milestoneName;

    @Column(name = "end_week_number", nullable = false)
    private Integer endWeekNumber;

    @Column(name = "assessment_window_days", nullable = false)
    @Builder.Default
    private Integer assessmentWindowDays = 5;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;
}