package com.lms_erp.employee.dto;

import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateEmployeeFromApplicationRequest {

    private LocalDate joiningDate;

    private Long departmentId;
    private Long designationId;

    private String employmentType;

    private Long employeeStatusId;
    private Long workModeId;
    private Long shiftId;
    private Long locationId;

    private LocalDate probationEndDate;
}