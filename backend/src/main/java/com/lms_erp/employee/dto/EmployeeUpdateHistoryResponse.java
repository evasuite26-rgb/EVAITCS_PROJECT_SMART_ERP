package com.lms_erp.employee.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeUpdateHistoryResponse {

    private Long historyId;
    private String fieldName;
    private String previousValue;
    private String updatedValue;
    private LocalDateTime changedAt;
    private String changedByName;
}
