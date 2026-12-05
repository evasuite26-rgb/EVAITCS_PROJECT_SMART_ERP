package com.lms_erp.sales.dto;

import com.lms_erp.sales.enums.*;
import java.time.LocalDateTime;

public record SalesSchedulerInterviewResponse(
        Long interviewId,
        Long studentPersonId,
        String studentName,
        Long salesPersonId,
        String salesPersonName,
        Long clientId,

        String clientName,
        Long contactId,
        String contactName,
        String contactEmail,
        Long clientJobId,
        String externalJobId,
        String erpJobCode,
        String jobTitle,
        SalesInterviewRoundType roundType,
        SalesInterviewMode interviewMode,
        LocalDateTime scheduledStart,
        LocalDateTime scheduledEnd,
        Integer durationMinutes,
        String notes,
        String meetingLink,
        SalesInterviewStatus status,
        String result,
        Long coordinatorPersonId,
        String coordinatorName,
        String interviewCoordinatorFeedback,
        String interviewFeedback,
        java.time.LocalDate offerReceivedDate,Long salesStudentAssignmentId
) {}