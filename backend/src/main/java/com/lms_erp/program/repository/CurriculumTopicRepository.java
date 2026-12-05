package com.lms_erp.program.repository;

import com.lms_erp.program.entity.CurriculumTopic;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CurriculumTopicRepository
        extends JpaRepository<CurriculumTopic, Long> {

    List<CurriculumTopic>
    findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
            Long curriculumWeekId
    );

    List<CurriculumTopic>
    findByCurriculumWeekCurriculumVersionCurriculumVersionIdOrderByCurriculumWeekWeekNumberAscDisplayOrderAsc(
            Long curriculumVersionId
    );
}