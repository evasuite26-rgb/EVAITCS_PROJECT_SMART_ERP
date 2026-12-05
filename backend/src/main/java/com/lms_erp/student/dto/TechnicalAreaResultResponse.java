package com.lms_erp.student.dto;

import com.lms_erp.student.enums.TechnicalArea;
import com.lms_erp.student.enums.TechnicalDifficulty;

public record TechnicalAreaResultResponse(
        TechnicalArea area,
        TechnicalDifficulty levelReached,
        String status,
        Integer answeredQuestions,
        //added by shweta for technical assessment
        Double averageRating,
        String result
) {
}