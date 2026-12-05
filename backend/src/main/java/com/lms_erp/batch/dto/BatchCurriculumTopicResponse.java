package com.lms_erp.batch.dto;

import com.lms_erp.batch.enums.TopicProgressStatus;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchCurriculumTopicResponse {

    private Long topicId;
    private String topicName;
    private String topicDescription;
    private Integer displayOrder;
    private TopicProgressStatus status;
    private boolean completed;
    private Long completedByPersonId;
}
