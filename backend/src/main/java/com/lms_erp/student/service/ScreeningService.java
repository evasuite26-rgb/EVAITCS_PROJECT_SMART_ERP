package com.lms_erp.student.service;

import com.lms_erp.student.dto.*;

public interface ScreeningService {
    TechnicalAssessmentResponse startTechnicalScreening(
            Long personId,
            Long meetingId
    );

    TechnicalQuestionResponse getCurrentQuestion(
            Long personId,
            Long meetingId
    );

    TechnicalAssessmentResponse saveTechnicalRating(
            Long personId,
            Long meetingId,
            TechnicalRatingRequest request
    );

    TechnicalAssessmentResponse submitTechnicalScreening(
            Long personId,
            Long meetingId
    );

    TechnicalAssessmentResponse getTechnicalAssessment(
            Long personId,
            Long meetingId
    );

    CommunicationAssessmentResponse
    getCommunicationAssessment(
            Long personId,
            Long meetingId
    );

    CommunicationAssessmentResponse
    submitCommunicationAssessment(
            Long personId,
            Long meetingId,
            CommunicationAssessmentRequest request
    );
    CommunicationAssessmentResponse getCounsellorCommunicationAssessment(
            Long personId,
            Long studentPersonId
    );

    CommunicationAssessmentResponse submitCounsellorCommunicationAssessment(
            Long personId,
            Long studentPersonId,
            CommunicationAssessmentRequest request
    );

    // Added by Srishti Nigam | 03-Dec-2026 - Counsellor / Team Lead remark after the Project Coordinator assessment.
    ScreeningRemarkResponse getRemark(
            Long personId,
            Long meetingId
    );

    ScreeningRemarkResponse submitRemark(
            Long personId, Long meetingId, ScreeningRemarkRequest request
    );

    ScreeningRemarkResponse reviewRemark(
            Long personId, Long meetingId, ScreeningRemarkReviewRequest request
    );
}