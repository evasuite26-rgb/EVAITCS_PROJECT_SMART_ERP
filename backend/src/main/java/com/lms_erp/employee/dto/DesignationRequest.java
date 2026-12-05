package com.lms_erp.employee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DesignationRequest {

    @NotBlank(message = "Designation name is required")
    @Size(max = 100, message = "Designation name cannot exceed 100 characters")
    private String designationName;

    /** Legacy input accepted for older clients. Prefer organizationalLevelId. */
    @Size(max = 20, message = "Designation level cannot exceed 20 characters")
    private String designationLevel;

    private Long organizationalLevelId;

    @NotNull(message = "Role is required")
    private Long roleId;

    @NotNull(message = "Department is required")
    private Long departmentId;
}
