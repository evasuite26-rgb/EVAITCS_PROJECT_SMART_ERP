package com.lms_erp.student.dto;

import lombok.Data;
import lombok.ToString;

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

    private String workEmail;

    private LocalDate joiningDate;

    private Long departmentId;

    private Long designationId;

    private String employmentType;

    private Long employeeStatusId;

    private Long workModeId;



    private Long locationId;

    private LocalDate probationEndDate;

    @Deprecated
    private Long coordinatorPersonId;
}