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
public class CurriculumTopicRequest {

    @NotNull(message = "Curriculum week ID is required")
    private Long curriculumWeekId;

    @NotBlank(message = "Topic name is required")
    @Size(max = 500, message = "Topic name cannot exceed 500 characters")
    private String topicName;

    private String topicDescription;

    // Optional: the backend assigns the next order when creating a topic.
    // During updates, omitting this field preserves the current order.
    @Min(value = 1, message = "Display order must be greater than 0")
    private Integer displayOrder;
}