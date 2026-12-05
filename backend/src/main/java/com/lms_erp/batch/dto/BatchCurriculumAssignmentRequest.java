package com.lms_erp.batch.dto;

import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchCurriculumAssignmentRequest {

    private Long batchId;

    private Long curriculumVersionId;

    private Long assignedByPersonId;

    private LocalDate effectiveFrom;
}