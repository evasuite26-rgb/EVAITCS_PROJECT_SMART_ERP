package com.lms_erp.sales.entity;

import com.lms_erp.person.entity.Person;
import com.lms_erp.sales.enums.*;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sales_interviews")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesInterview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "interview_id")
    private Long interviewId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_person_id", nullable = false)
    private Person student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sales_person_id", nullable = false)
    private Person salesPerson;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sales_student_assignment_id")
    private SalesStudentAssignment assignment;

    @Column(name = "client_company_name", nullable = false, length = 255)
    private String clientCompanyName;

    @Enumerated(EnumType.STRING)
    @Column(name = "round_type", nullable = false, length = 50)
    private SalesInterviewRoundType roundType;

    @Enumerated(EnumType.STRING)
    @Column(name = "interview_mode", nullable = false, length = 30)
    private SalesInterviewMode interviewMode;

    @Column(name = "scheduled_start")
    private LocalDateTime scheduledStart;

    @Column(name = "scheduled_end")
    private LocalDateTime scheduledEnd;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sales_client_id")
    private SalesClient client;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sales_client_contact_id")
    private SalesClientContact contact;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sales_client_job_id")
    private SalesClientJob clientJob;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Column(name = "interview_notes", columnDefinition = "text")
    private String interviewNotes;

    @Column(name = "meeting_link", length = 1000)
    private String meetingLink;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    @Builder.Default
    private SalesInterviewStatus status = SalesInterviewStatus.SCHEDULED;

    // Added by Shweta - Store standard and custom feedback outcomes in one column
    @Column(name = "result", nullable = false, length = 100)
    @Builder.Default
    private String result = "PENDING";

    @Column(name = "interview_feedback", columnDefinition = "TEXT")
    private String interviewFeedback;

    @Column(name = "offer_received_date")
    private java.time.LocalDate offerReceivedDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "interview_coordinator_person_id")
    private Person interviewCoordinator;

    @Column(
            name = "interview_coordinator_feedback",
            columnDefinition = "TEXT"
    )
    private String interviewCoordinatorFeedback;

    @org.hibernate.annotations.CreationTimestamp
    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @org.hibernate.annotations.UpdateTimestamp
    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

}