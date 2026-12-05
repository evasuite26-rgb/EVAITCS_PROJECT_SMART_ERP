package com.lms_erp.program.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumMilestoneResponse {

    private Long milestoneId;

    private String milestoneName;

    private Integer endWeekNumber;

    private Integer assessmentWindowDays;

    private Integer displayOrder;
}