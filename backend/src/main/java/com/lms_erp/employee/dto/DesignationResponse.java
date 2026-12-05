package com.lms_erp.employee.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DesignationResponse {

    private Long designationId;
    private String designationName;

    /** Legacy compatibility value; equals organizationalLevelCode for new records. */
    private String designationLevel;

    private Long organizationalLevelId;
    private String organizationalLevelCode;
    private String organizationalLevelName;

    private String roleName;
    private Long roleId;
    private Long departmentId;
    private String departmentName;
}
