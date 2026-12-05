package com.lms_erp.student.entity;

import com.lms_erp.student.enums.MeetingMode;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.enums.MeetingType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "meetings",
        indexes = {
                @Index(name = "idx_meeting_student", columnList = "student_person_id"),
                @Index(name = "idx_meeting_counselor", columnList = "counselor_person_id"),
                @Index(name = "idx_meeting_participant", columnList = "participant_person_id"),
                @Index(name = "idx_meeting_scheduled_at", columnList = "scheduled_at")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class Meeting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "meeting_id")
    private Long meetingId;

    @Column(name = "student_person_id", nullable = false)
    private Long studentPersonId;

    @Column(name = "counselor_person_id", nullable = false)
    private Long counselorPersonId;

    @Column(name = "participant_person_id", nullable = false)
    private Long participantPersonId;

    @Enumerated(EnumType.STRING)
    @Column(name = "meeting_type", nullable = false, length = 40)
    private MeetingType meetingType;

    @Column(name = "scheduled_at", nullable = false)
    private LocalDateTime scheduledAt;


    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private MeetingStatus status;
    @Column(name = "batch_id")
    private Long batchId;

    @Column(name = "assessment_week")
    private Integer assessmentWeek;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "meeting_reminder_sent", nullable = false)
    private Boolean meetingReminderSent = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "meeting_mode", nullable = false, length = 20)
    private MeetingMode meetingMode = MeetingMode.IN_PERSON;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;
}