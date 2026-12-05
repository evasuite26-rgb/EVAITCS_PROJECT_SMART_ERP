package com.lms_erp.program.entity;

import com.lms_erp.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "curriculum_topics",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_curriculum_topic_order",
                        columnNames = {"curriculum_week_id", "display_order"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumTopic extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "curriculum_topic_id")
    private Long curriculumTopicId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "curriculum_week_id", nullable = false)
    private CurriculumWeek curriculumWeek;

    @Column(name = "topic_name", nullable = false, length = 500)
    private String topicName;

    @Column(name = "topic_description", columnDefinition = "TEXT")
    private String topicDescription;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;
}