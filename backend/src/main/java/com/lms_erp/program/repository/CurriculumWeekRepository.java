package com.lms_erp.program.repository;

import com.lms_erp.program.entity.CurriculumWeek;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CurriculumWeekRepository
        extends JpaRepository<CurriculumWeek, Long> {

    List<CurriculumWeek>
    findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
            Long curriculumVersionId
    );
}