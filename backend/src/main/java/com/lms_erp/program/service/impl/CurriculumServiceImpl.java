package com.lms_erp.program.service.impl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.program.dto.CurriculumMilestoneRequest;
import com.lms_erp.program.dto.CurriculumMilestoneResponse;
import com.lms_erp.program.dto.CurriculumTopicRequest;
import com.lms_erp.program.dto.CurriculumTopicResponse;
import com.lms_erp.program.dto.CurriculumVersionRequest;
import com.lms_erp.program.dto.CurriculumVersionResponse;
import com.lms_erp.program.dto.CurriculumWeekRequest;
import com.lms_erp.program.dto.CurriculumWeekResponse;
import com.lms_erp.program.entity.CurriculumMilestone;
import com.lms_erp.program.entity.CurriculumTopic;
import com.lms_erp.program.entity.CurriculumWeek;
import com.lms_erp.program.entity.Program;
import com.lms_erp.program.entity.ProgramCurriculumVersion;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchCurriculumAssignment;
import com.lms_erp.batch.entity.BatchCurriculumTopicProgress;
import com.lms_erp.batch.enums.TopicProgressStatus;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.repository.BatchCurriculumAssignmentRepository;
import com.lms_erp.batch.repository.BatchCurriculumTopicProgressRepository;
import com.lms_erp.program.enums.CurriculumVersionStatus;
import com.lms_erp.program.repository.CurriculumMilestoneRepository;
import com.lms_erp.program.repository.CurriculumTopicRepository;
import com.lms_erp.program.repository.CurriculumWeekRepository;
import com.lms_erp.program.repository.ProgramCurriculumVersionRepository;
import com.lms_erp.program.repository.ProgramRepository;
import com.lms_erp.program.service.CurriculumService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class CurriculumServiceImpl implements CurriculumService {

    private final ProgramRepository programRepository;
    private final ProgramCurriculumVersionRepository curriculumVersionRepository;
    private final CurriculumWeekRepository curriculumWeekRepository;
    private final CurriculumTopicRepository curriculumTopicRepository;
    private final CurriculumMilestoneRepository curriculumMilestoneRepository;
    private final BatchRepository batchRepository;
    private final BatchCurriculumAssignmentRepository batchCurriculumAssignmentRepository;
    private final BatchCurriculumTopicProgressRepository batchCurriculumTopicProgressRepository;


    // =========================================================
    // CURRICULUM VERSION - READ
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<CurriculumVersionResponse> getCurriculumVersions(
            Long programId) {

        return curriculumVersionRepository
                .findByProgramProgramIdOrderByVersionNumberDesc(programId)
                .stream()
                .map(version -> CurriculumVersionResponse.builder()
                        .curriculumVersionId(
                                version.getCurriculumVersionId())
                        .programId(
                                version.getProgram().getProgramId())
                        .versionNumber(
                                version.getVersionNumber())
                        .versionName(
                                version.getVersionName())
                        .description(
                                version.getDescription())
                        .totalWeeks(
                                version.getTotalWeeks())
                        .status(
                                version.getStatus())
                        .weeks(List.of())
                        .milestones(List.of())
                        .build())
                .toList();
    }


    @Override
    @Transactional(readOnly = true)
    public CurriculumVersionResponse getCurriculumVersion(
            Long programId,
            Integer versionNumber) {

        ProgramCurriculumVersion version =
                curriculumVersionRepository
                        .findByProgramProgramIdAndVersionNumber(
                                programId,
                                versionNumber)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum version not found for programId: "
                                                + programId
                                                + ", version: "
                                                + versionNumber));

        return getCompleteCurriculum(
                version.getCurriculumVersionId());
    }


    @Override
    @Transactional(readOnly = true)
    public ProgramCurriculumVersion getCurriculumVersionById(
            Long curriculumVersionId) {

        return curriculumVersionRepository
                .findById(curriculumVersionId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Curriculum version not found: "
                                        + curriculumVersionId
                        )
                );
    }


    @Override
    @Transactional(readOnly = true)
    public CurriculumVersionResponse getCompleteCurriculum(
            Long curriculumVersionId) {

        ProgramCurriculumVersion version =
                getCurriculumVersionById(curriculumVersionId);

        List<CurriculumWeek> weeks =
                curriculumWeekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        List<CurriculumMilestone> milestones =
                curriculumMilestoneRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        List<CurriculumWeekResponse> weekResponses =
                weeks.stream()
                        .map(this::toWeekResponse)
                        .toList();

        List<CurriculumMilestoneResponse> milestoneResponses =
                milestones.stream()
                        .map(this::toMilestoneResponse)
                        .toList();

        return CurriculumVersionResponse.builder()
                .curriculumVersionId(
                        version.getCurriculumVersionId()
                )
                .programId(
                        version.getProgram().getProgramId()
                )
                .versionNumber(
                        version.getVersionNumber()
                )
                .versionName(
                        version.getVersionName()
                )
                .description(
                        version.getDescription()
                )
                .totalWeeks(
                        version.getTotalWeeks()
                )
                .status(
                        version.getStatus()
                )
                .weeks(weekResponses)
                .milestones(milestoneResponses)
                .build();
    }


    // =========================================================
    // CURRICULUM VERSION - CREATE
    // =========================================================

    @Override
    public CurriculumVersionResponse createCurriculumVersion(
            CurriculumVersionRequest request) {

        Program program =
                programRepository
                        .findById(request.getProgramId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Program not found: "
                                                + request.getProgramId()
                                )
                        );

        boolean versionExists =
                curriculumVersionRepository
                        .findByProgramProgramIdAndVersionNumber(
                                request.getProgramId(),
                                request.getVersionNumber()
                        )
                        .isPresent();

        if (versionExists) {
            throw new RuntimeException(
                    "Curriculum version "
                            + request.getVersionNumber()
                            + " already exists for program "
                            + request.getProgramId()
            );
        }

        if (curriculumVersionRepository.existsByProgramProgramIdAndVersionNameIgnoreCase(
                request.getProgramId(), request.getVersionName().trim())) {
            throw new RuntimeException("Curriculum version name already exists for this program: " + request.getVersionName());
        }

        ProgramCurriculumVersion version =
                ProgramCurriculumVersion.builder()
                        .program(program)
                        .versionNumber(request.getVersionNumber())
                        .versionName(request.getVersionName().trim())
                        .description(request.getDescription())
                        .totalWeeks(request.getTotalWeeks())
                        .status(CurriculumVersionStatus.DRAFT)
                        .build();

        ProgramCurriculumVersion saved =
                curriculumVersionRepository.save(version);

        // Start a new version as an independent copy of the latest published
        // curriculum for this program. All child rows receive new database IDs.
        curriculumVersionRepository
                .findByProgramProgramIdAndStatusOrderByVersionNumberDesc(
                        request.getProgramId(), CurriculumVersionStatus.PUBLISHED)
                .stream()
                .filter(source -> source.getVersionNumber() < saved.getVersionNumber())
                .findFirst()
                .ifPresent(source -> copyCurriculumContent(source, saved));

        return getCompleteCurriculum(
                saved.getCurriculumVersionId()
        );
    }

    private void copyCurriculumContent(ProgramCurriculumVersion source,
                                       ProgramCurriculumVersion target) {
        List<CurriculumWeek> sourceWeeks = curriculumWeekRepository
                .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                        source.getCurriculumVersionId());
        for (CurriculumWeek sourceWeek : sourceWeeks) {
            CurriculumWeek targetWeek = curriculumWeekRepository.save(CurriculumWeek.builder()
                    .curriculumVersion(target)
                    .weekNumber(sourceWeek.getWeekNumber())
                    .weekTitle(sourceWeek.getWeekTitle())
                    .weekFocus(sourceWeek.getWeekFocus())
                    .teachingDays(sourceWeek.getTeachingDays())
                    .displayOrder(sourceWeek.getDisplayOrder())
                    .build());
            List<CurriculumTopic> sourceTopics = curriculumTopicRepository
                    .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                            sourceWeek.getCurriculumWeekId());
            for (CurriculumTopic sourceTopic : sourceTopics) {
                CurriculumTopic targetTopic = curriculumTopicRepository.save(CurriculumTopic.builder()
                        .curriculumWeek(targetWeek)
                        .topicName(sourceTopic.getTopicName())
                        .topicDescription(sourceTopic.getTopicDescription())
                        .displayOrder(sourceTopic.getDisplayOrder())
                        .build());
            }
        }
        for (CurriculumMilestone sourceMilestone : curriculumMilestoneRepository
                .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                        source.getCurriculumVersionId())) {
            curriculumMilestoneRepository.save(CurriculumMilestone.builder()
                    .curriculumVersion(target)
                    .milestoneName(sourceMilestone.getMilestoneName())
                    .endWeekNumber(sourceMilestone.getEndWeekNumber())
                    .assessmentWindowDays(sourceMilestone.getAssessmentWindowDays())
                    .displayOrder(sourceMilestone.getDisplayOrder())
                    .build());
        }
    }


    // =========================================================
    // CURRICULUM VERSION - UPDATE
    // =========================================================

    @Override
    public CurriculumVersionResponse updateCurriculumVersion(
            Long curriculumVersionId,
            CurriculumVersionRequest request) {

        ProgramCurriculumVersion version =
                getCurriculumVersionById(curriculumVersionId);

        ensureDraft(version);

        /*
         * Program should not be changed while updating
         * an existing curriculum version.
         */
        if (!version.getProgram().getProgramId()
                .equals(request.getProgramId())) {

            throw new RuntimeException(
                    "Program cannot be changed for an existing curriculum version"
            );
        }

        /*
         * Version number cannot be changed to another
         * already existing version.
         */
        if (!version.getVersionNumber()
                .equals(request.getVersionNumber())) {

            boolean exists =
                    curriculumVersionRepository
                            .findByProgramProgramIdAndVersionNumber(
                                    request.getProgramId(),
                                    request.getVersionNumber()
                            )
                            .isPresent();

            if (exists) {
                throw new RuntimeException(
                        "Curriculum version "
                                + request.getVersionNumber()
                                + " already exists for this program"
                );
            }
        }

        boolean duplicateVersionName = curriculumVersionRepository
                .existsByProgramProgramIdAndVersionNameIgnoreCaseAndCurriculumVersionIdNot(
                        request.getProgramId(), request.getVersionName().trim(), curriculumVersionId);
        if (duplicateVersionName) {
            throw new RuntimeException("Curriculum version name already exists for this program: " + request.getVersionName());
        }

        version.setVersionNumber(
                request.getVersionNumber()
        );

        version.setVersionName(
                request.getVersionName().trim()
        );

        version.setDescription(
                request.getDescription()
        );

        version.setTotalWeeks(
                request.getTotalWeeks()
        );

        ProgramCurriculumVersion saved =
                curriculumVersionRepository.save(version);

        return getCompleteCurriculum(
                saved.getCurriculumVersionId()
        );
    }


    // =========================================================
    // CURRICULUM VERSION - PUBLISH
    // =========================================================

    @Override
    public CurriculumVersionResponse publishCurriculumVersion(
            Long curriculumVersionId) {

        ProgramCurriculumVersion version =
                getCurriculumVersionById(curriculumVersionId);

        if (version.getStatus()
                != CurriculumVersionStatus.DRAFT) {

            throw new RuntimeException(
                    "Only a DRAFT curriculum can be published"
            );
        }

        List<CurriculumWeek> weeks =
                curriculumWeekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        Integer totalWeeks = version.getTotalWeeks();

        if (totalWeeks == null || totalWeeks < 1) {
            throw new RuntimeException(
                    "Curriculum total weeks must be greater than zero"
            );
        }

        if (weeks.size() != totalWeeks) {
            throw new RuntimeException(
                    "Curriculum is configured for "
                            + totalWeeks
                            + " weeks, but only "
                            + weeks.size()
                            + " week(s) have been created"
            );
        }

        /*
         * Ensure every configured week number from 1 to totalWeeks exists.
         * The count check above alone is not sufficient if a week number
         * is missing and another number is duplicated in existing data.
         */
        for (int expectedWeekNumber = 1;
             expectedWeekNumber <= totalWeeks;
             expectedWeekNumber++) {

            final int requiredWeekNumber = expectedWeekNumber;

            boolean weekNumberExists = weeks.stream()
                    .anyMatch(week ->
                            week.getWeekNumber() != null
                                    && week.getWeekNumber() == requiredWeekNumber
                    );

            if (!weekNumberExists) {
                throw new RuntimeException(
                        "Week "
                                + requiredWeekNumber
                                + " is missing. Create all weeks from 1 to "
                                + totalWeeks
                                + " before publishing"
                );
            }
        }

        /*
         * Every configured week must have at least one topic.
         */
        for (CurriculumWeek week : weeks) {

            List<CurriculumTopic> topics =
                    curriculumTopicRepository
                            .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                    week.getCurriculumWeekId()
                            );

            if (topics.isEmpty()) {
                throw new RuntimeException(
                        "Week "
                                + week.getWeekNumber()
                                + " must contain at least one topic"
                );
            }

        }

        version.setStatus(
                CurriculumVersionStatus.PUBLISHED
        );

        version.setPublishedAt(
                UtcDateTime.now()
        );

        ProgramCurriculumVersion saved =
                curriculumVersionRepository.save(version);

        // Publish only affects same-program batches that have not started.
        // Close the previous assignment for history, then create a new active
        // assignment. ONGOING/COMPLETED/CANCELLED batches are never touched.
        LocalDate today = UtcDateTime.now().toLocalDate();
        List<Batch> batches = batchRepository.findAll().stream()
                .filter(batch -> batch.getProgram() != null
                        && Objects.equals(batch.getProgram().getProgramId(),
                        saved.getProgram().getProgramId()))
                .filter(batch -> batch.getStartDate() != null
                        && batch.getStartDate().isAfter(today))
                // Added by Srishti Nigam - 24 Nov 2026 - Upcoming is decided by start date
                // (start date is after today), not by the status master name. Auto-generated
                // batches copy the first batch's status (e.g. ONGOING), so the old
                // "UPCOMING" name check skipped them and they never got the new curriculum.
                // Only CANCELLED / COMPLETED batches are excluded here.
                .filter(batch -> batch.getBatchStatus() == null
                        || batch.getBatchStatus().getBatchStatusName() == null
                        || !List.of("CANCELLED", "COMPLETED").contains(
                        batch.getBatchStatus().getBatchStatusName()
                                .trim().toUpperCase()))
                .toList();

        for (Batch batch : batches) {
            BatchCurriculumAssignment current = batchCurriculumAssignmentRepository
                    .findByBatchBatchIdAndActiveTrue(batch.getBatchId()).orElse(null);
            if (current != null && Objects.equals(
                    current.getCurriculumVersion().getCurriculumVersionId(),
                    saved.getCurriculumVersionId())) {
                continue;
            }
            if (current != null) {
                current.setActive(false);
                current.setEffectiveTo(batch.getStartDate().minusDays(1));
                batchCurriculumAssignmentRepository.save(current);
            }
            BatchCurriculumAssignment next = BatchCurriculumAssignment.builder()
                    .batch(batch)
                    .curriculumVersion(saved)
                    .assignedAt(UtcDateTime.now())
                    .effectiveFrom(batch.getStartDate())
                    .active(true)
                    .build();
            batchCurriculumAssignmentRepository.save(next);

            // New topic IDs are expected in the cloned version. Preserve old
            // progress rows as historical data and seed the new version's
            // topics as NOT_STARTED for this not-yet-started batch.
            List<CurriculumTopic> targetTopics = curriculumTopicRepository
                    .findByCurriculumWeekCurriculumVersionCurriculumVersionIdOrderByCurriculumWeekWeekNumberAscDisplayOrderAsc(
                            saved.getCurriculumVersionId());
            Map<Long, BatchCurriculumTopicProgress> existingProgress =
                    batchCurriculumTopicProgressRepository.findByBatchBatchId(batch.getBatchId())
                            .stream().collect(Collectors.toMap(
                                    progress -> progress.getCurriculumTopic().getCurriculumTopicId(),
                                    progress -> progress, (a, b) -> a));
            List<BatchCurriculumTopicProgress> missing = targetTopics.stream()
                    .filter(topic -> !existingProgress.containsKey(topic.getCurriculumTopicId()))
                    .map(topic -> BatchCurriculumTopicProgress.builder()
                            .batch(batch)
                            .curriculumTopic(topic)
                            .status(TopicProgressStatus.NOT_STARTED)
                            .build())
                    .toList();
            if (!missing.isEmpty()) {
                batchCurriculumTopicProgressRepository.saveAll(missing);
            }
        }

        return getCompleteCurriculum(
                saved.getCurriculumVersionId()
        );
    }


    // =========================================================
    // CURRICULUM VERSION - ARCHIVE
    // =========================================================

    @Override
    public CurriculumVersionResponse archiveCurriculumVersion(
            Long curriculumVersionId) {

        ProgramCurriculumVersion version =
                getCurriculumVersionById(curriculumVersionId);

        if (version.getStatus()
                != CurriculumVersionStatus.PUBLISHED) {

            throw new RuntimeException(
                    "Only a PUBLISHED curriculum can be archived"
            );
        }

        version.setStatus(
                CurriculumVersionStatus.ARCHIVED
        );

        ProgramCurriculumVersion saved =
                curriculumVersionRepository.save(version);

        return getCompleteCurriculum(
                saved.getCurriculumVersionId()
        );
    }


    // =========================================================
    // WEEKS - CREATE
    // =========================================================

    @Override
    public CurriculumWeekResponse addWeek(
            Long curriculumVersionId,
            CurriculumWeekRequest request) {

        ProgramCurriculumVersion version =
                getCurriculumVersionById(curriculumVersionId);

        ensureDraft(version);

        /*
         * Request parent ID must match URL parent ID.
         */
        if (request.getCurriculumVersionId() != null
                && !curriculumVersionId.equals(
                request.getCurriculumVersionId())) {

            throw new RuntimeException(
                    "Curriculum version ID mismatch"
            );
        }

        validateWeekNumber(
                curriculumVersionId,
                request.getWeekNumber(),
                null
        );

        validateWeekDisplayOrder(
                curriculumVersionId,
                request.getDisplayOrder(),
                null
        );

        if (request.getWeekNumber() > version.getTotalWeeks()) {
            throw new RuntimeException(
                    "Week number cannot exceed total weeks: "
                            + version.getTotalWeeks()
            );
        }

        CurriculumWeek week =
                CurriculumWeek.builder()
                        .curriculumVersion(version)
                        .weekNumber(request.getWeekNumber())
                        .weekTitle(request.getWeekTitle())
                        .weekFocus(request.getWeekFocus())
                        .teachingDays(request.getTeachingDays())
                        .displayOrder(request.getDisplayOrder())
                        .build();

        CurriculumWeek saved =
                curriculumWeekRepository.save(week);

        return toWeekResponse(saved);
    }


    @Override
    public CurriculumVersionResponse copyFromPreviousPublishedVersion(
            Long curriculumVersionId) {

        ProgramCurriculumVersion target =
                getCurriculumVersionById(curriculumVersionId);

        // Copy is allowed only into a DRAFT version.
        ensureDraft(target);

        // Do not overwrite existing curriculum content.
        List<CurriculumWeek> existingWeeks =
                curriculumWeekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId);

        List<CurriculumMilestone> existingMilestones =
                curriculumMilestoneRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId);

        if (!existingWeeks.isEmpty() || !existingMilestones.isEmpty()) {
            throw new RuntimeException(
                    "This draft already contains curriculum content. "
                            + "Copy is allowed only into an empty draft.");
        }

        Long programId = target.getProgram().getProgramId();

        ProgramCurriculumVersion source =
                curriculumVersionRepository
                        .findByProgramProgramIdAndStatusOrderByVersionNumberDesc(
                                programId,
                                CurriculumVersionStatus.PUBLISHED)
                        .stream()
                        .filter(version ->
                                version.getVersionNumber()
                                        < target.getVersionNumber())
                        .findFirst()
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "No earlier published curriculum version "
                                                + "was found for this program."));

        // Reuse the existing helper. It creates independent child records.
        copyCurriculumContent(source, target);

        return getCompleteCurriculum(curriculumVersionId);
    }

    // =========================================================
    // WEEKS - UPDATE
    // =========================================================

    @Override
    public CurriculumWeekResponse updateWeek(
            Long curriculumWeekId,
            CurriculumWeekRequest request) {

        CurriculumWeek week =
                curriculumWeekRepository
                        .findById(curriculumWeekId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum week not found: "
                                                + curriculumWeekId
                                )
                        );

        ProgramCurriculumVersion version =
                week.getCurriculumVersion();

        ensureDraft(version);

        if (request.getCurriculumVersionId() != null
                && !version.getCurriculumVersionId()
                .equals(request.getCurriculumVersionId())) {

            throw new RuntimeException(
                    "Curriculum version ID mismatch"
            );
        }

        validateWeekNumber(
                version.getCurriculumVersionId(),
                request.getWeekNumber(),
                curriculumWeekId
        );

        validateWeekDisplayOrder(
                version.getCurriculumVersionId(),
                request.getDisplayOrder(),
                curriculumWeekId
        );

        if (request.getWeekNumber() > version.getTotalWeeks()) {
            throw new RuntimeException(
                    "Week number cannot exceed total weeks: "
                            + version.getTotalWeeks()
            );
        }

        week.setWeekNumber(
                request.getWeekNumber()
        );

        week.setWeekTitle(
                request.getWeekTitle()
        );

        week.setWeekFocus(
                request.getWeekFocus()
        );

        week.setTeachingDays(
                request.getTeachingDays()
        );

        week.setDisplayOrder(
                request.getDisplayOrder()
        );

        CurriculumWeek saved =
                curriculumWeekRepository.save(week);

        return toWeekResponse(saved);
    }


    // =========================================================
    // WEEKS - DELETE
    // =========================================================

    @Override
    public void deleteWeek(
            Long curriculumWeekId) {

        CurriculumWeek week =
                curriculumWeekRepository
                        .findById(curriculumWeekId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum week not found: "
                                                + curriculumWeekId
                                )
                        );

        ensureDraft(
                week.getCurriculumVersion()
        );

        /*
         * Topics are deleted automatically because
         * curriculum_topics -> curriculum_weeks
         * uses ON DELETE CASCADE in the database.
         */
        curriculumWeekRepository.delete(week);
    }


    // =========================================================
    // TOPICS - CREATE
    // =========================================================

    @Override
    public CurriculumTopicResponse addTopic(
            Long curriculumWeekId,
            CurriculumTopicRequest request) {

        CurriculumWeek week =
                curriculumWeekRepository
                        .findById(curriculumWeekId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum week not found: "
                                                + curriculumWeekId
                                )
                        );

        ensureDraft(
                week.getCurriculumVersion()
        );

        if (request.getCurriculumWeekId() != null
                && !curriculumWeekId.equals(
                request.getCurriculumWeekId())) {

            throw new RuntimeException(
                    "Curriculum week ID mismatch"
            );
        }

        // Topic display order is system-managed on CREATE. The current UI
        // intentionally hides this field, but older form state can still send
        // displayOrder=1 for every new topic. Ignore that stale value and append
        // the new topic after the highest existing order in this week.
        List<CurriculumTopic> existingTopics =
                curriculumTopicRepository
                        .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                curriculumWeekId
                        );

        int nextDisplayOrder = existingTopics.stream()
                .map(CurriculumTopic::getDisplayOrder)
                .filter(Objects::nonNull)
                .mapToInt(Integer::intValue)
                .max()
                .orElse(0) + 1;

        CurriculumTopic topic =
                CurriculumTopic.builder()
                        .curriculumWeek(week)
                        .topicName(request.getTopicName())
                        .topicDescription(request.getTopicDescription())
                        .displayOrder(nextDisplayOrder)
                        .build();

        CurriculumTopic saved =
                curriculumTopicRepository.save(topic);

        return toTopicResponse(saved);
    }


    // =========================================================
    // TOPICS - UPDATE
    // =========================================================

    @Override
    public CurriculumTopicResponse updateTopic(
            Long curriculumTopicId,
            CurriculumTopicRequest request) {

        CurriculumTopic topic =
                curriculumTopicRepository
                        .findById(curriculumTopicId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum topic not found: "
                                                + curriculumTopicId
                                )
                        );

        CurriculumWeek week =
                topic.getCurriculumWeek();

        ensureDraft(
                week.getCurriculumVersion()
        );

        if (request.getCurriculumWeekId() != null
                && !week.getCurriculumWeekId()
                .equals(request.getCurriculumWeekId())) {

            throw new RuntimeException(
                    "Curriculum week ID cannot be changed"
            );
        }

        // Display order is optional on update. Preserve the current order when
        // the client omits it; validate only an explicitly requested change.
        Integer requestedDisplayOrder = request.getDisplayOrder();
        if (requestedDisplayOrder != null
                && !requestedDisplayOrder.equals(topic.getDisplayOrder())) {
            validateTopicDisplayOrder(
                    week.getCurriculumWeekId(),
                    requestedDisplayOrder,
                    curriculumTopicId
            );
            topic.setDisplayOrder(requestedDisplayOrder);
        }

        topic.setTopicName(request.getTopicName());
        topic.setTopicDescription(request.getTopicDescription());

        CurriculumTopic saved =
                curriculumTopicRepository.save(topic);

        return toTopicResponse(saved);
    }


    // =========================================================
    // TOPICS - DELETE
    // =========================================================

    @Override
    public void deleteTopic(
            Long curriculumTopicId) {

        CurriculumTopic topic =
                curriculumTopicRepository
                        .findById(curriculumTopicId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum topic not found: "
                                                + curriculumTopicId
                                )
                        );

        ensureDraft(
                topic.getCurriculumWeek()
                        .getCurriculumVersion()
        );

        curriculumTopicRepository.delete(topic);
    }


    // =========================================================
    // MILESTONES - CREATE
    // =========================================================

    @Override
    public CurriculumMilestoneResponse addMilestone(
            Long curriculumVersionId,
            CurriculumMilestoneRequest request) {

        ProgramCurriculumVersion version =
                getCurriculumVersionById(curriculumVersionId);

        ensureDraft(version);

        if (request.getCurriculumVersionId() != null
                && !curriculumVersionId.equals(
                request.getCurriculumVersionId())) {

            throw new RuntimeException(
                    "Curriculum version ID mismatch"
            );
        }

        validateMilestoneWeek(
                request.getEndWeekNumber(),
                version.getTotalWeeks()
        );

        validateMilestoneWeekDuplicate(
                curriculumVersionId,
                request.getEndWeekNumber(),
                null
        );

        validateMilestoneDisplayOrder(
                curriculumVersionId,
                request.getDisplayOrder(),
                null
        );

        CurriculumMilestone milestone =
                CurriculumMilestone.builder()
                        .curriculumVersion(version)
                        .milestoneName(request.getMilestoneName())
                        .endWeekNumber(request.getEndWeekNumber())
                        .assessmentWindowDays(
                                request.getAssessmentWindowDays()
                        )
                        .displayOrder(
                                request.getDisplayOrder()
                        )
                        .build();

        CurriculumMilestone saved =
                curriculumMilestoneRepository.save(milestone);

        return toMilestoneResponse(saved);
    }


    // =========================================================
    // MILESTONES - UPDATE
    // =========================================================

    @Override
    public CurriculumMilestoneResponse updateMilestone(
            Long milestoneId,
            CurriculumMilestoneRequest request) {

        CurriculumMilestone milestone =
                curriculumMilestoneRepository
                        .findById(milestoneId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum milestone not found: "
                                                + milestoneId
                                )
                        );

        ProgramCurriculumVersion version =
                milestone.getCurriculumVersion();

        ensureDraft(version);

        if (request.getCurriculumVersionId() != null
                && !version.getCurriculumVersionId()
                .equals(request.getCurriculumVersionId())) {

            throw new RuntimeException(
                    "Curriculum version ID cannot be changed"
            );
        }

        validateMilestoneWeek(
                request.getEndWeekNumber(),
                version.getTotalWeeks()
        );

        validateMilestoneWeekDuplicate(
                version.getCurriculumVersionId(),
                request.getEndWeekNumber(),
                milestoneId
        );

        validateMilestoneDisplayOrder(
                version.getCurriculumVersionId(),
                request.getDisplayOrder(),
                milestoneId
        );

        milestone.setMilestoneName(
                request.getMilestoneName()
        );

        milestone.setEndWeekNumber(
                request.getEndWeekNumber()
        );

        milestone.setAssessmentWindowDays(
                request.getAssessmentWindowDays()
        );

        milestone.setDisplayOrder(
                request.getDisplayOrder()
        );

        CurriculumMilestone saved =
                curriculumMilestoneRepository.save(milestone);

        return toMilestoneResponse(saved);
    }


    // =========================================================
    // MILESTONES - DELETE
    // =========================================================

    @Override
    public void deleteMilestone(
            Long milestoneId) {

        CurriculumMilestone milestone =
                curriculumMilestoneRepository
                        .findById(milestoneId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Curriculum milestone not found: "
                                                + milestoneId
                                )
                        );

        ensureDraft(
                milestone.getCurriculumVersion()
        );

        curriculumMilestoneRepository.delete(milestone);
    }


    // =========================================================
    // VALIDATION - CURRICULUM STATUS
    // =========================================================

    private void ensureDraft(
            ProgramCurriculumVersion version) {

        if (version.getStatus()
                != CurriculumVersionStatus.DRAFT) {

            throw new RuntimeException(
                    "Only a DRAFT curriculum can be modified"
            );
        }
    }


    // =========================================================
    // VALIDATION - WEEK
    // =========================================================

    private void validateWeekNumber(
            Long curriculumVersionId,
            Integer weekNumber,
            Long currentWeekId) {

        List<CurriculumWeek> weeks =
                curriculumWeekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        boolean duplicate =
                weeks.stream()
                        .anyMatch(week ->
                                week.getWeekNumber()
                                        .equals(weekNumber)
                                        && !week.getCurriculumWeekId()
                                        .equals(currentWeekId)
                        );

        if (duplicate) {
            throw new RuntimeException(
                    "Week number "
                            + weekNumber
                            + " already exists in this curriculum"
            );
        }
    }


    private void validateWeekDisplayOrder(
            Long curriculumVersionId,
            Integer displayOrder,
            Long currentWeekId) {

        List<CurriculumWeek> weeks =
                curriculumWeekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        boolean duplicate =
                weeks.stream()
                        .anyMatch(week ->
                                week.getDisplayOrder()
                                        .equals(displayOrder)
                                        && !week.getCurriculumWeekId()
                                        .equals(currentWeekId)
                        );

        if (duplicate) {
            throw new RuntimeException(
                    "Display order "
                            + displayOrder
                            + " already exists for this curriculum"
            );
        }
    }


    // =========================================================
    // VALIDATION - TOPIC
    // =========================================================

    private void validateTopicDisplayOrder(
            Long curriculumWeekId,
            Integer displayOrder,
            Long currentTopicId) {

        List<CurriculumTopic> topics =
                curriculumTopicRepository
                        .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                curriculumWeekId
                        );

        boolean duplicate =
                topics.stream()
                        .anyMatch(topic ->
                                topic.getDisplayOrder()
                                        .equals(displayOrder)
                                        && !topic.getCurriculumTopicId()
                                        .equals(currentTopicId)
                        );

        if (duplicate) {
            throw new RuntimeException(
                    "Display order "
                            + displayOrder
                            + " already exists in this week"
            );
        }
    }


    // =========================================================
    // VALIDATION - MILESTONE
    // =========================================================

    private void validateMilestoneWeek(
            Integer endWeekNumber,
            Integer totalWeeks) {

        if (endWeekNumber > totalWeeks) {
            throw new RuntimeException(
                    "Milestone end week cannot exceed total weeks: "
                            + totalWeeks
            );
        }
    }


    private void validateMilestoneWeekDuplicate(
            Long curriculumVersionId,
            Integer endWeekNumber,
            Long currentMilestoneId) {

        List<CurriculumMilestone> milestones =
                curriculumMilestoneRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        boolean duplicate =
                milestones.stream()
                        .anyMatch(milestone ->
                                milestone.getEndWeekNumber()
                                        .equals(endWeekNumber)
                                        && !milestone.getMilestoneId()
                                        .equals(currentMilestoneId)
                        );

        if (duplicate) {
            throw new RuntimeException(
                    "A milestone already exists for Week "
                            + endWeekNumber
            );
        }
    }


    private void validateMilestoneDisplayOrder(
            Long curriculumVersionId,
            Integer displayOrder,
            Long currentMilestoneId) {

        List<CurriculumMilestone> milestones =
                curriculumMilestoneRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        boolean duplicate =
                milestones.stream()
                        .anyMatch(milestone ->
                                milestone.getDisplayOrder()
                                        .equals(displayOrder)
                                        && !milestone.getMilestoneId()
                                        .equals(currentMilestoneId)
                        );

        if (duplicate) {
            throw new RuntimeException(
                    "Display order "
                            + displayOrder
                            + " already exists for this curriculum"
            );
        }
    }


    // =========================================================
    // MAPPING - WEEK
    // =========================================================

    private CurriculumWeekResponse toWeekResponse(
            CurriculumWeek week) {

        List<CurriculumTopic> topics =
                curriculumTopicRepository
                        .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                week.getCurriculumWeekId()
                        );

        List<CurriculumTopicResponse> topicResponses =
                topics.stream()
                        .map(this::toTopicResponse)
                        .toList();

        return CurriculumWeekResponse.builder()
                .curriculumWeekId(
                        week.getCurriculumWeekId()
                )
                .weekNumber(
                        week.getWeekNumber()
                )
                .weekTitle(
                        week.getWeekTitle()
                )
                .weekFocus(
                        week.getWeekFocus()
                )
                .teachingDays(
                        week.getTeachingDays()
                )
                .displayOrder(
                        week.getDisplayOrder()
                )
                .topics(topicResponses)
                .build();
    }


    // =========================================================
    // MAPPING - TOPIC
    // =========================================================

    private CurriculumTopicResponse toTopicResponse(
            CurriculumTopic topic) {

        return CurriculumTopicResponse.builder()
                .curriculumTopicId(
                        topic.getCurriculumTopicId()
                )
                .topicName(
                        topic.getTopicName()
                )
                .topicDescription(
                        topic.getTopicDescription()
                )
                .displayOrder(
                        topic.getDisplayOrder()
                )
                .build();
    }


    // =========================================================
    // MAPPING - MILESTONE
    // =========================================================

    private CurriculumMilestoneResponse toMilestoneResponse(
            CurriculumMilestone milestone) {

        return CurriculumMilestoneResponse.builder()
                .milestoneId(
                        milestone.getMilestoneId()
                )
                .milestoneName(
                        milestone.getMilestoneName()
                )
                .endWeekNumber(
                        milestone.getEndWeekNumber()
                )
                .assessmentWindowDays(
                        milestone.getAssessmentWindowDays()
                )
                .displayOrder(
                        milestone.getDisplayOrder()
                )
                .build();
    }
}