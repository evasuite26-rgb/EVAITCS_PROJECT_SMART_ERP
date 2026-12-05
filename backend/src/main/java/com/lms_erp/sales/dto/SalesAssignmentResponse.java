package com.lms_erp.sales.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class SalesAssignmentResponse {

    private int assignedCount;

    private Long salesEmployeePersonId;

    private String message;
}