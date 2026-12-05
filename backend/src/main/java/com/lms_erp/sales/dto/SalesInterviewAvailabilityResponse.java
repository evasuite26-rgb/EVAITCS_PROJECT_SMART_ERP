package com.lms_erp.sales.dto;

import java.time.LocalDate;
import java.util.List;

public record SalesInterviewAvailabilityResponse(

        LocalDate date,

        List<SalesInterviewResponse> interviews,

        List<String> availableStartTimes
) {
}