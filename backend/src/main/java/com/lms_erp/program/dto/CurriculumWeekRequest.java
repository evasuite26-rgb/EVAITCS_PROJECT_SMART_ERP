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
public class CurriculumWeekRequest {

    @NotNull(message = "Curriculum version ID is required")
    private Long curriculumVersionId;

    @NotNull(message = "Week number is required")
    @Min(value = 1, message = "Week number must be greater than 0")
    private Integer weekNumber;

    @NotBlank(message = "Week title is required")
    @Size(max = 255, message = "Week title cannot exceed 255 characters")
    private String weekTitle;

    private String weekFocus;

    @NotNull(message = "Teaching days is required")
    @Min(value = 1, message = "Teaching days must be greater than 0")
    @Builder.Default
    private Integer teachingDays = 5;

    @NotNull(message = "Display order is required")
    @Min(value = 1, message = "Display order must be greater than 0")
    private Integer displayOrder;
}