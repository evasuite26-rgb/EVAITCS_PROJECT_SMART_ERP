package com.lms_erp.student.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

// Added by Srishti Nigam | 03-Dec-2026 - Internal Counsellor / Team Lead remark saved after the Project Coordinator's technical assessment.
@Entity
@Table(
        name = "screening_remarks",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_screening_remark_meeting",
                        columnNames = {"meeting_id"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class ScreeningRemark {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "screening_remark_id")
    private Long screeningRemarkId;

    @Column(name = "meeting_id", nullable = false)
    private Long meetingId;

    @Column(name = "student_person_id", nullable = false)
    private Long studentPersonId;

    @Column(name = "author_person_id", nullable = false)
    private Long authorPersonId;

    // COUNSELLOR or TEAM_LEAD
    @Column(name = "author_role", nullable = false, length = 30)
    private String authorRole;

    @Column(name = "remark", nullable = false, columnDefinition = "TEXT")
    private String remark;

    // Added by Srishti Nigam | 03-Dec-2026 - Approval state controls whether the next meeting can be scheduled.
    @Column(name = "approval_status", nullable = false, length = 20)
    private String approvalStatus = "PENDING";

    @Column(name = "reviewed_by_person_id")
    private Long reviewedByPersonId;

    @Column(name = "reviewer_role", length = 30)
    private String reviewerRole;

    @Column(name = "review_note", columnDefinition = "TEXT")
    private String reviewNote;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
