package com.lms_erp.sales.entity;

import com.lms_erp.person.entity.Person;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sales_interview_slot_holds")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesInterviewSlotHold {

 @Id
 @GeneratedValue(strategy = GenerationType.IDENTITY)
 @Column(name = "sales_interview_slot_hold_id")
 private Long salesInterviewSlotHoldId;

 @ManyToOne(fetch = FetchType.LAZY, optional = false)
 @JoinColumn(name = "student_person_id", nullable = false)
 private Person student;

 @ManyToOne(fetch = FetchType.LAZY, optional = false)
 @JoinColumn(name = "sales_person_id", nullable = false)
 private Person salesPerson;

 @ManyToOne(fetch = FetchType.LAZY, optional = false)
 @JoinColumn(name = "sales_client_id", nullable = false)
 private SalesClient client;

 @ManyToOne(fetch = FetchType.LAZY)
 @JoinColumn(name = "sales_client_contact_id")
 private SalesClientContact contact;

 @ManyToOne(fetch = FetchType.LAZY)
 @JoinColumn(name = "sales_client_job_id")
 private SalesClientJob job;

 @Column(name = "round_type", nullable = false, length = 50)
 private String roundType;

 @Column(name = "interview_mode", nullable = false, length = 30)
 private String interviewMode;

 @Column(name = "slot_start", nullable = false)
 private LocalDateTime slotStart;

 @Column(name = "slot_end", nullable = false)
 private LocalDateTime slotEnd;

 @Column(name = "hold_group_id", length = 36)
 private String holdGroupId;

 @Column(name = "hold_status", nullable = false, length = 20)
 private String holdStatus = "ACTIVE";

 @Column(name = "response_due_at")
 private LocalDateTime responseDueAt;

 @Column(name = "release_requested_at")
 private LocalDateTime releaseRequestedAt;

 @Column(name = "release_request_reason", length = 500)
 private String releaseRequestReason;

 @ManyToOne(fetch = FetchType.LAZY)
 @JoinColumn(name = "released_by_person_id")
 private Person releasedBy;

 @Column(name = "release_reason", length = 500)
 private String releaseReason;

 @Column(name = "released_at")
 private LocalDateTime releasedAt;

 @ManyToOne(fetch = FetchType.LAZY)
 @JoinColumn(name = "converted_interview_id")
 private SalesInterview convertedInterview;

 @Column(name = "created_at", insertable = false, updatable = false)
 private LocalDateTime createdAt;

 @Column(name = "updated_at", insertable = false, updatable = false)
 private LocalDateTime updatedAt;
}