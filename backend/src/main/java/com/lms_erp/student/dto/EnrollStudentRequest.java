package com.lms_erp.student.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class EnrollStudentRequest {

    private String enrollmentType;

    // =====================================================
    // STUDENT
    // =====================================================

    private Long batchId;


    // =====================================================
    // EMPLOYEE
    // =====================================================

    private String employeeCode;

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