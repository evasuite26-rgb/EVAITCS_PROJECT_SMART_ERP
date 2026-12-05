package com.lms_erp.student.dto;

import com.lms_erp.student.enums.TechnicalArea;
import com.lms_erp.student.enums.TechnicalDifficulty;
import com.lms_erp.student.enums.TechnicalRating;

public record TechnicalQuestionReviewResponse(
        Integer questionOrder,
        TechnicalArea area,
        String thread,
        TechnicalDifficulty difficulty,
        String questionText,
        TechnicalRating rating
) {
}