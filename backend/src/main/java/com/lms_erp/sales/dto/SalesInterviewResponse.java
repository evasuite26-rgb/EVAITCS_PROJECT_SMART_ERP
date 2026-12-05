package com.lms_erp.sales.dto;

import com.lms_erp.sales.enums.*;

import java.time.LocalDateTime;

public record SalesInterviewResponse(

        Long interviewId,

        Long studentPersonId,

        String studentName,

        Long salesPersonId,

        String salesPersonName,

        String clientCompanyName,

        SalesInterviewRoundType roundType,

        SalesInterviewMode interviewMode,

        LocalDateTime scheduledStart,

        LocalDateTime scheduledEnd,

        LocalDateTime roomReservedFrom,

        SalesInterviewStatus status,

        String result
) {
}