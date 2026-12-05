package com.lms_erp.student.dto;

import com.lms_erp.student.enums.MeetingMode;
import com.lms_erp.student.enums.MeetingParticipantType;
import com.lms_erp.student.enums.MeetingType;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record MeetingRequest(
        Long batchId,
        Integer assessmentWeek,
        @NotNull(message = "Student person id is required")
        Long studentPersonId,

        MeetingType meetingType,

        @NotNull(message = "Participant type is required")
        MeetingParticipantType participantType,

        @NotNull(message = "Participant person id is required")
        Long participantPersonId,

        @NotNull(message = "Scheduled date and time is required")
        @Future(message = "Meeting date and time must be in the future")
        LocalDateTime scheduledAt,

        @NotNull(message = "Meeting mode is required")
        MeetingMode meetingMode

) {
}