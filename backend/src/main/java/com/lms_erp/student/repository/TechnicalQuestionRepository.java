package com.lms_erp.student.repository;

import com.lms_erp.student.entity.TechnicalQuestion;
import com.lms_erp.student.enums.TechnicalArea;
import com.lms_erp.student.enums.TechnicalDifficulty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TechnicalQuestionRepository
        extends JpaRepository<TechnicalQuestion, Long> {

    List<TechnicalQuestion> findByAreaAndDifficultyAndActiveTrue(
            TechnicalArea area,
            TechnicalDifficulty difficulty
    );

    List<TechnicalQuestion> findByAreaAndDifficultyAndActiveTrueOrderByQuestionIdAsc(
            TechnicalArea area,
            TechnicalDifficulty difficulty
    );
}