package com.lms_erp.program.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumVersionRequest {

    @NotNull(message = "Program ID is required")
    private Long programId;

    @NotNull(message = "Version number is required")
    @Min(value = 1, message = "Version number must be greater than 0")
    private Integer versionNumber;

    @NotBlank(message = "Version name is required")
    @Size(max = 100, message = "Version name cannot exceed 100 characters")
    private String versionName;

    private String description;

    @NotNull(message = "Total weeks is required")
    @Min(value = 1, message = "Total weeks must be greater than 0")
    private Integer totalWeeks;
}