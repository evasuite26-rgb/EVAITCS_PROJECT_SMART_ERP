package com.lms_erp.student.dto;

import com.lms_erp.student.enums.CommunicationParameter;
import com.lms_erp.student.enums.ScreeningStage;
import com.lms_erp.student.enums.TechnicalRating;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CommunicationAssessmentResponse {

    private Long meetingId;

    private Long screeningSessionId;

    private ScreeningStage stage;

    private boolean completed;

    private Map<CommunicationParameter, TechnicalRating> ratings;

    private String feedback;
}