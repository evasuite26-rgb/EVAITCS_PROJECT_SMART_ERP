package com.lms_erp.student.service;

import com.lms_erp.batch.dto.AssessmentStudentResponse;
import com.lms_erp.student.dto.CancelMeetingRequest;
import com.lms_erp.student.dto.MeetingParticipantResponse;
import com.lms_erp.student.dto.MeetingRequest;
import com.lms_erp.student.dto.MeetingResponse;
import com.lms_erp.student.enums.MeetingParticipantType;
import com.lms_erp.student.enums.MeetingStatus;

import java.util.List;

public interface MeetingService {

    List<MeetingParticipantResponse> getParticipants(
            MeetingParticipantType type
    );

    MeetingResponse createMeeting(
            MeetingRequest request
    );

    List<MeetingResponse> getMyMeetings();

    List<MeetingResponse> getMyMeetings(
            MeetingStatus status
    );

    MeetingResponse getMeeting(
            Long meetingId
    );

    MeetingResponse startMeeting(
            Long meetingId
    );

    /**
     * Throws 403 when the logged-in counsellor may not schedule this
     * assessment (leave exception: reassigned to someone else / pending).
     */
    void validateAssessmentSchedulingAccess(
            Long batchId,
            Integer assessmentWeek
    );

    MeetingResponse updateStatus(
            Long meetingId,
            MeetingStatus status
    );

    boolean isTechnicalAssessmentCompleted(
            Long studentPersonId
    );

    boolean isCounsellorCommunicationCompleted(
            Long studentPersonId
    );

    boolean isFinalReviewCommunicationCompleted(
            Long studentPersonId
    );

    void completeFinalReviewMeeting(Long studentPersonId);

    List<AssessmentStudentResponse> getBatchAssessmentStudents(
            Long batchId,
            Integer assessmentWeek
    );

    MeetingResponse scheduleBatchAssessment(
            MeetingRequest request,
            Long batchId,
            Integer assessmentWeek
    );
    // Trainer accepts or rejects an assessment request.
    MeetingResponse respondToAssessment(
            Long meetingId,
            MeetingStatus status
    );
    List<MeetingResponse> getTrainerAssessmentRequests();
    // Returns all assessment requests assigned to the trainer,
    // including SCHEDULED, ACCEPTED and REJECTED records.
    List<MeetingResponse> getAssignedAssessmentRequests();
    MeetingResponse scheduleExternalTrainerAssessment(
            MeetingRequest request,
            Long batchId,
            Integer assessmentWeek
    );
    MeetingResponse startExternalTrainerAssessment(Long meetingId);

    // Counsellor sends an enrolled student's "Convert to Employee" request
    // (with meeting details) to an Admin for approval.
    MeetingResponse scheduleEmployeeConversion(MeetingRequest request);

    // True when an open conversion meeting exists and the student is not yet an employee.
    boolean isEmployeeConversionApproved(Long studentPersonId);

    // Marks the approved conversion request COMPLETED once the employee is created.
    void completeEmployeeConversion(Long studentPersonId);

    // Latest conversion request status for the student (null if none).
    MeetingStatus getEmployeeConversionStatus(Long studentPersonId);

    MeetingResponse cancelMeeting(
            Long meetingId,
            CancelMeetingRequest request
    );
}