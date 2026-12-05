package com.lms_erp.student.repository;

import com.lms_erp.student.entity.ScreeningParameterRating;
import com.lms_erp.student.enums.CommunicationParameter;
import com.lms_erp.student.enums.ScreeningStage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ScreeningParameterRatingRepository
        extends JpaRepository<ScreeningParameterRating, Long> {

    Optional<ScreeningParameterRating>
    findByScreeningSessionIdAndStageAndParameterCodeAndAssessorPersonId(
            Long screeningSessionId,
            ScreeningStage stage,
            CommunicationParameter parameterCode,
            Long assessorPersonId
    );

    List<ScreeningParameterRating>
    findByDayZeroAssessmentIdAndStageAndAssessorPersonId(
            Long dayZeroAssessmentId,
            ScreeningStage stage,
            Long assessorPersonId
    );

    List<ScreeningParameterRating>
    findByScreeningSessionIdAndStage(
            Long screeningSessionId,
            ScreeningStage stage
    );
}