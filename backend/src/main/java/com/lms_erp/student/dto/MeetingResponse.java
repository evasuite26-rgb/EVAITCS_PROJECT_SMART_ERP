package com.lms_erp.student.dto;

import com.lms_erp.student.enums.MeetingMode;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.enums.MeetingType;

import java.time.LocalDateTime;

public record MeetingResponse(
        Long batchId,
        Integer assessmentWeek,
        Long meetingId,
        Long studentPersonId,
        String studentName,
        Long counselorPersonId,
        String counselorName,
        Long participantPersonId,
        String participantName,
        String participantRole,
        MeetingType meetingType,
        MeetingMode meetingMode,
        LocalDateTime scheduledAt,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        MeetingStatus status,
        LocalDateTime createdAt,
        String rejectionReason
) {
}