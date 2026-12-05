package com.lms_erp.student.dto;

import com.lms_erp.student.enums.TechnicalArea;
import com.lms_erp.student.enums.TechnicalDifficulty;

public record TechnicalQuestionSeed(
        TechnicalArea area,
        String thread,
        TechnicalDifficulty difficulty,
        String questionText,
        String modelAnswer
) {
}