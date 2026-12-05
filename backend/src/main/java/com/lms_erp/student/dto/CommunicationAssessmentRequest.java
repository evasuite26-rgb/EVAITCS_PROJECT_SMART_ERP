package com.lms_erp.student.dto;

import com.lms_erp.student.enums.TechnicalRating;
import lombok.Data;

import java.util.Map;

@Data
public class CommunicationAssessmentRequest {

    private Map<String, TechnicalRating> ratings;

    private String feedback;
}