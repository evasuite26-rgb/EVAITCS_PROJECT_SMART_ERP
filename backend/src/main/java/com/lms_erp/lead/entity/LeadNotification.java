package com.lms_erp.lead.entity;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.student.entity.StudentApplication;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeadNotification {

    // =====================================================
    // PRIMARY KEY
    // =====================================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    private Long notificationId;


    // Generic notification recipient and related entity context.
    @Column(name = "recipient_person_id")
    private Long recipientPersonId;

    @Column(name = "entity_type", length = 50)
    private String entityType;

    @Column(name = "entity_id")
    private Long entityId;

    // =====================================================
    // EMPLOYEE / USER WHO RECEIVES NOTIFICATION
    // =====================================================


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "employee_person_id"
    )
    private Employee employee;


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "student_person_id"
    )
    private StudentApplication student;



    // =====================================================
    // LEAD RELATED TO NOTIFICATION
    //
    // Lead ka PK = person_id
    // Isliye lead_person_id -> leads.person_id
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "lead_person_id"
    )
    private Lead lead;

    // =====================================================
    // FOLLOW-UP RELATED TO NOTIFICATION
    //
    // IMPORTANT:
    //
    // Specific callback ko notification se link karega.
    //
    // Example:
    //
    // Followup #101
    //      |
    //      +---- CALLBACK_REMINDER
    //      |
    //      +---- CALLBACK_DUE
    //
    // =====================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "followup_id"
    )
    private LeadFollowup followup;



    // =====================================================
    // TITLE
    // =====================================================

    @Column(
            name = "title",
            nullable = false,
            length = 255
    )
    private String title;


    // =====================================================
    // MESSAGE
    // =====================================================

    @Column(
            name = "message",
            columnDefinition = "TEXT"
    )
    private String message;


    // =====================================================
    // NOTIFICATION TYPE
    // =====================================================

    @Enumerated(EnumType.STRING)
    @Column(
            name = "notification_type",
            length = 50
    )
    private NotificationType notificationType;


    // =====================================================
    // READ STATUS
    // =====================================================

    @Builder.Default
    @Column(
            name = "is_read",
            nullable = false
    )
    private Boolean isRead = false;


    // =====================================================
    // CREATED AT
    // =====================================================
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id")
    private Batch batch;
    @Column(
            name = "created_at",
            insertable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    //    added by shweta for sales
    @Column(name = "interview_id")
    private Long interviewId;

    // Added by Shweta - Link notification to its Sales slot hold
    @Column(name = "sales_slot_hold_id")
    private Long salesSlotHoldId;


    // Added by Shweta
// Exact Sales assignment responsible for lifecycle notification.
    @Column(name = "sales_student_assignment_id")
    private Long salesStudentAssignmentId;


    /**
     * Backward-compatible bridge while legacy producers are migrated.
     * New reads use recipientPersonId; entityType/entityId identify context,
     * not the recipient.
     */
    @PrePersist
    @PreUpdate
    private void populateGenericNotificationReferences() {
        if (recipientPersonId == null) {
            if (employee != null) recipientPersonId = employee.getPersonId();
            else if (student != null) recipientPersonId = student.getPersonId();
        }
        if (entityType == null || entityId == null) {
            if (followup != null) {
                entityType = "LEAD_FOLLOWUP";
                entityId = followup.getFollowupId();
            } else if (lead != null) {
                entityType = "CANDIDATE";
                entityId = lead.getPersonId();
            } else if (batch != null) {
                entityType = "BATCH";
                entityId = batch.getBatchId();
            } else if (interviewId != null) {
                entityType = "SALES_INTERVIEW";
                entityId = interviewId;
            } else if (salesSlotHoldId != null) {
                entityType = "SALES_SLOT_HOLD";
                entityId = salesSlotHoldId;
            } else if (salesStudentAssignmentId != null) {
                entityType = "SALES_STUDENT_ASSIGNMENT";
                entityId = salesStudentAssignmentId;
            } else if (student != null) {
                entityType = "STUDENT_APPLICATION";
                entityId = student.getPersonId();
            }
        }
    }
}
