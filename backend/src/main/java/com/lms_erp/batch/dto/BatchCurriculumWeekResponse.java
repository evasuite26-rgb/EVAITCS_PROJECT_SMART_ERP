package com.lms_erp.batch.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchCurriculumWeekResponse {

    private Long weekId;
    private Integer weekNumber;
    private String weekTitle;
    private String weekFocus;
    private Integer teachingDays;
    private Integer totalTopics;
    private Integer completedTopics;
    private boolean completed;
    private List<BatchCurriculumTopicResponse> topics;
}
