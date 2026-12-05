package com.lms_erp.employee.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrganizationalLevelResponse {

    private Long organizationalLevelId;
    private String levelCode;
    private String levelName;
    private Integer levelRank;
    private String description;
}
