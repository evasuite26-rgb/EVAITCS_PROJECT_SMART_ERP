package com.lms_erp.student.dto;

import com.lms_erp.student.enums.ScreeningSessionStatus;

import java.time.LocalDateTime;
import java.util.List;

public record TechnicalAssessmentResponse(
        Long screeningSessionId,
        Long meetingId,
        Long personId,
        String studentName,
        ScreeningSessionStatus status,
        Integer totalQuestions,
        Integer answeredQuestions,
        Double technicalLevelAverage,
        Double overallRating,
        String result,
        Boolean allAreasCompleted,
        LocalDateTime completedAt,
        TechnicalQuestionResponse currentQuestion,
        List<TechnicalAreaResultResponse> areaResults,
        List<TechnicalQuestionReviewResponse> questionReviews,
        CommunicationAssessmentResponse trainerCommunicationAssessment,
        CommunicationAssessmentResponse counsellorCommunicationAssessment
) {
}