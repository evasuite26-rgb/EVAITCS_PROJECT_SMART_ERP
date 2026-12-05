package com.lms_erp.program.dto;

import com.lms_erp.program.enums.CurriculumVersionStatus;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumVersionResponse {

    private Long curriculumVersionId;

    private Long programId;

    private Integer versionNumber;

    private String versionName;

    private String description;

    private Integer totalWeeks;

    private CurriculumVersionStatus status;

    private List<CurriculumWeekResponse> weeks;

    private List<CurriculumMilestoneResponse> milestones;
}