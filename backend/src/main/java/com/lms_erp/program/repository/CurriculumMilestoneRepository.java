package com.lms_erp.program.repository;

import com.lms_erp.program.entity.CurriculumMilestone;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CurriculumMilestoneRepository
        extends JpaRepository<CurriculumMilestone, Long> {

    List<CurriculumMilestone>
    findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
            Long curriculumVersionId
    );
}