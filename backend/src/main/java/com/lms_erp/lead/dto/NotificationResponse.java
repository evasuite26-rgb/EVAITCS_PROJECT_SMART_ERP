package com.lms_erp.lead.dto;

import com.lms_erp.lead.enums.NotificationType;

import com.lms_erp.student.enums.MeetingStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class NotificationResponse {

    private Long notificationId;

    private String title;

    private String message;

    // Lets the UI render special notices (e.g. EMPLOYEE_CREDENTIALS).
    private String entityType;

    private NotificationType notificationType;

    private Long leadPersonId;


    // =====================================================
    // FOLLOW-UP
    // =====================================================

    private Long followupId;

    private Long studentPersonId;


    // =====================================================
    // SMS / FOLLOW-UP DETAILS
    // =====================================================

    private String actionResult;

    private LocalDateTime nextFollowupAt;

    private LocalDateTime callbackScheduledAt;


    // =====================================================
    // READ STATUS
    // =====================================================

    private Boolean isRead;


    // =====================================================
    // CREATED AT
    // =====================================================

    private LocalDateTime createdAt;
    private Boolean meetingScheduled;

    private MeetingStatus meetingStatus;
    private Long batchId;
    // Added by Shweta - Sales notification details
    private String studentName;
    private String employeeName;
    private LocalDateTime assignedAt;
    private LocalDateTime scheduledStart;
    private String roundType;
    private Boolean profileCompleted;
    private Long interviewId;
    private Boolean assignmentActive;
    private LocalDateTime profileCreatedAt;
    // Added by Shweta - 2026-10-24
    private Long salesStudentAssignmentId;

    // Student absence alert / follow-up notifications
    private Long absenceIncidentId;
}