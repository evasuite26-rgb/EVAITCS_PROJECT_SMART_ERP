package com.lms_erp.program.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumWeekResponse {

    private Long curriculumWeekId;

    private Integer weekNumber;

    private String weekTitle;

    private String weekFocus;

    private Integer teachingDays;

    private Integer displayOrder;

    private List<CurriculumTopicResponse> topics;
}