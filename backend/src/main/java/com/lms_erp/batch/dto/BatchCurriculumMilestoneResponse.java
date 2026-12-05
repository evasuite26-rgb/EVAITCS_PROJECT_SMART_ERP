package com.lms_erp.batch.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchCurriculumMilestoneResponse {

    private Long milestoneId;
    private String milestoneName;
    private Integer endWeekNumber;
    private Integer assessmentWindowDays;
    private Integer displayOrder;

    private boolean topicsCompleted;
    private boolean assessmentAvailable;
}
