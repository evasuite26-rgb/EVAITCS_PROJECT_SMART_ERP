package com.lms_erp.program.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CurriculumTopicResponse {

    private Long curriculumTopicId;

    private String topicName;

    private String topicDescription;

    private Integer displayOrder;

}