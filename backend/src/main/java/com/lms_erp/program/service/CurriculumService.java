package com.lms_erp.program.service;

import com.lms_erp.program.dto.CurriculumMilestoneRequest;
import com.lms_erp.program.dto.CurriculumMilestoneResponse;
import com.lms_erp.program.dto.CurriculumTopicRequest;
import com.lms_erp.program.dto.CurriculumTopicResponse;
import com.lms_erp.program.dto.CurriculumVersionRequest;
import com.lms_erp.program.dto.CurriculumVersionResponse;
import com.lms_erp.program.dto.CurriculumWeekRequest;
import com.lms_erp.program.dto.CurriculumWeekResponse;
import com.lms_erp.program.entity.ProgramCurriculumVersion;

import java.util.List;

public interface CurriculumService {

    // =========================
    // CURRICULUM VERSION - READ
    // =========================

    List<CurriculumVersionResponse> getCurriculumVersions(
            Long programId
    );

    CurriculumVersionResponse getCurriculumVersion(
            Long programId,
            Integer versionNumber
    );

    ProgramCurriculumVersion getCurriculumVersionById(
            Long curriculumVersionId
    );

    CurriculumVersionResponse getCompleteCurriculum(
            Long curriculumVersionId
    );


    // =========================
    // CURRICULUM VERSION - WRITE
    // =========================

    CurriculumVersionResponse createCurriculumVersion(
            CurriculumVersionRequest request
    );

    /** Copy the latest earlier published version into an empty draft version. */
    CurriculumVersionResponse copyFromPreviousPublishedVersion(Long curriculumVersionId);

    CurriculumVersionResponse updateCurriculumVersion(
            Long curriculumVersionId,
            CurriculumVersionRequest request
    );

    CurriculumVersionResponse publishCurriculumVersion(
            Long curriculumVersionId
    );

    CurriculumVersionResponse archiveCurriculumVersion(
            Long curriculumVersionId
    );


    // =========================
    // WEEKS
    // =========================

    CurriculumWeekResponse addWeek(
            Long curriculumVersionId,
            CurriculumWeekRequest request
    );

    CurriculumWeekResponse updateWeek(
            Long curriculumWeekId,
            CurriculumWeekRequest request
    );

    void deleteWeek(
            Long curriculumWeekId
    );


    // =========================
    // TOPICS
    // =========================

    CurriculumTopicResponse addTopic(
            Long curriculumWeekId,
            CurriculumTopicRequest request
    );

    CurriculumTopicResponse updateTopic(
            Long curriculumTopicId,
            CurriculumTopicRequest request
    );

    void deleteTopic(
            Long curriculumTopicId
    );



    // =========================
    // MILESTONES
    // =========================

    CurriculumMilestoneResponse addMilestone(
            Long curriculumVersionId,
            CurriculumMilestoneRequest request
    );

    CurriculumMilestoneResponse updateMilestone(
            Long milestoneId,
            CurriculumMilestoneRequest request
    );

    void deleteMilestone(
            Long milestoneId
    );
}