package com.lms_erp.student.repository;

import com.lms_erp.student.entity.TechnicalQuestionRating;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TechnicalQuestionRatingRepository
        extends JpaRepository<TechnicalQuestionRating, Long> {

    Optional<TechnicalQuestionRating>
    findByScreeningSessionIdAndQuestionOrder(
            Long screeningSessionId,
            Integer questionOrder
    );

    List<TechnicalQuestionRating>
    findByScreeningSessionIdOrderByQuestionOrderAsc(
            Long screeningSessionId
    );
}