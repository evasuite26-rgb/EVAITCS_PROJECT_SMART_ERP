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
public class CurriculumMilestoneRequest {

    @NotNull(message = "Curriculum version ID is required")
    private Long curriculumVersionId;

    @NotBlank(message = "Milestone name is required")
    @Size(max = 150, message = "Milestone name cannot exceed 150 characters")
    private String milestoneName;

    @NotNull(message = "End week number is required")
    @Min(value = 1, message = "End week number must be greater than 0")
    private Integer endWeekNumber;

    @NotNull(message = "Assessment window days is required")
    @Min(value = 1, message = "Assessment window days must be greater than 0")
    @Builder.Default
    private Integer assessmentWindowDays = 5;

    @NotNull(message = "Display order is required")
    @Min(value = 1, message = "Display order must be greater than 0")
    private Integer displayOrder;
}