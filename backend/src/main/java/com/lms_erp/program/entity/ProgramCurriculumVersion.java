package com.lms_erp.program.entity;

import com.lms_erp.common.BaseEntity;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.program.enums.CurriculumVersionStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "program_curriculum_versions",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_program_curriculum_version",
                        columnNames = {"program_id", "version_number"}
                ),
                @UniqueConstraint(
                        name = "uk_program_curriculum_version_name",
                        columnNames = {"program_id", "version_name"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramCurriculumVersion extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "curriculum_version_id")
    private Long curriculumVersionId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "program_id", nullable = false)
    private Program program;

    @Column(name = "version_number", nullable = false)
    private Integer versionNumber;

    @Column(name = "version_name", nullable = false, length = 100)
    private String versionName;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "total_weeks", nullable = false)
    private Integer totalWeeks;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    @Builder.Default
    private CurriculumVersionStatus status = CurriculumVersionStatus.DRAFT;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_person_id")
    private Employee createdBy;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;
}