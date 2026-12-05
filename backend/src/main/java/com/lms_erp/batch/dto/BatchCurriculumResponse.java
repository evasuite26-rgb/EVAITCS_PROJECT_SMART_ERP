package com.lms_erp.batch.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchCurriculumResponse {

    private Long batchId;
    private String batchName;
    private Long assignmentId;
    private Long curriculumVersionId;
    private String programName;
    private String versionName;
    private Integer totalWeeks;
    private Integer completedWeeks;
    private Integer currentWeek;
    private java.time.LocalDate batchStartDate;
    private List<BatchCurriculumWeekResponse> weeks;
    private List<BatchCurriculumMilestoneResponse> milestones;
}
