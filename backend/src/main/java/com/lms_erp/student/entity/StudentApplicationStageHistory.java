
package com.lms_erp.student.entity;

import com.lms_erp.person.entity.Person;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

// Added by Shweta - 2026-10-30
@Entity
@Table(name = "student_application_stage_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentApplicationStageHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private Long historyId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "person_id", nullable = false)
    private StudentApplication studentApplication;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "old_stage_id")
    private ApplicationStageMaster oldStage;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "new_stage_id", nullable = false)
    private ApplicationStageMaster newStage;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by_person_id")
    private Person changedByPerson;

    @Column(name = "change_source", nullable = false, length = 30)
    private String changeSource;

    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "changed_at", insertable = false, updatable = false)
    private LocalDateTime changedAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
