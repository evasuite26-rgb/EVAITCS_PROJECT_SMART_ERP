package com.lms_erp.batch.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateTopicProgressRequest {

    @NotNull(message = "Completion status is required")
    private Boolean completed;
}
