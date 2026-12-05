package com.lms_erp.student.dto;

import com.lms_erp.student.enums.TechnicalRating;

public record TechnicalRatingRequest(
        Integer questionOrder,
        TechnicalRating rating
) {}