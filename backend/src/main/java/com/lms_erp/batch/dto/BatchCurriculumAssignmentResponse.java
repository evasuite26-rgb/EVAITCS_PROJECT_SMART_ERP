package com.lms_erp.batch.dto;

import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchCurriculumAssignmentResponse {

    private Long batchCurriculumAssignmentId;

    private Long batchId;

    private Long curriculumVersionId;

    private String curriculumVersionName;

    private Integer versionNumber;

    private LocalDate effectiveFrom;

    private LocalDate effectiveTo;

    private Boolean active;

    private LocalDateTime assignedAt;

    private Long assignedByPersonId;
}