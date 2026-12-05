package com.lms_erp.sales.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class SalesTeamMemberResponse {

    // Sales team capacity response
    private Long employeePersonId;

    private String employeeName;

    private long assignedCount;

    private int maxCapacity;

    private long remainingCapacity;
}