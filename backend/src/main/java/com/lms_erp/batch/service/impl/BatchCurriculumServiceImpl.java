
package com.lms_erp.batch.service.impl;

import com.lms_erp.batch.dto.*;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchCurriculumAssignment;
import com.lms_erp.batch.entity.BatchCurriculumTopicProgress;
import com.lms_erp.batch.constants.BatchConstants;
import com.lms_erp.batch.enums.TopicProgressStatus;
import com.lms_erp.batch.repository.BatchCurriculumAssignmentRepository;
import com.lms_erp.batch.repository.BatchCurriculumTopicProgressRepository;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.service.BatchCurriculumService;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.program.entity.CurriculumMilestone;
import com.lms_erp.program.entity.CurriculumTopic;
import com.lms_erp.program.entity.CurriculumWeek;
import com.lms_erp.program.entity.ProgramCurriculumVersion;
import com.lms_erp.program.enums.CurriculumVersionStatus;
import com.lms_erp.program.repository.CurriculumMilestoneRepository;
import com.lms_erp.program.repository.CurriculumTopicRepository;
import com.lms_erp.program.repository.CurriculumWeekRepository;
import com.lms_erp.program.repository.ProgramCurriculumVersionRepository;
import com.lms_erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class BatchCurriculumServiceImpl implements BatchCurriculumService {

    private final BatchRepository batchRepository;
    private final BatchCurriculumAssignmentRepository assignmentRepository;
    private final BatchCurriculumTopicProgressRepository progressRepository;
    private final ProgramCurriculumVersionRepository curriculumVersionRepository;
    private final CurriculumWeekRepository weekRepository;
    private final CurriculumTopicRepository topicRepository;
    private final CurriculumMilestoneRepository milestoneRepository;
    private final com.lms_erp.batch.repository.BatchAssessmentTriggerRepository assessmentTriggerRepository;
    private final CurrentUserService currentUserService;
    @Override
    public BatchCurriculumAssignmentResponse assignCurriculum(
            BatchCurriculumAssignmentRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Curriculum assignment request is required");
        }

        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Batch not found: " + request.getBatchId()));

        ProgramCurriculumVersion version = curriculumVersionRepository
                .findById(request.getCurriculumVersionId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Curriculum version not found: " + request.getCurriculumVersionId()));

        if (version.getStatus() != CurriculumVersionStatus.PUBLISHED) {
            throw new IllegalArgumentException(
                    "Only a PUBLISHED curriculum can be assigned to a batch.");
        }

        if (batch.getProgram() == null || version.getProgram() == null
                || !Objects.equals(batch.getProgram().getProgramId(), version.getProgram().getProgramId())) {
            throw new IllegalArgumentException(
                    "Batch and curriculum must belong to the same program.");
        }

        Optional<BatchCurriculumAssignment> existing =
                assignmentRepository.findByBatchBatchIdAndActiveTrue(batch.getBatchId());

        if (existing.isPresent()) {
            BatchCurriculumAssignment current = existing.get();

            if (Objects.equals(current.getCurriculumVersion().getCurriculumVersionId(),
                    version.getCurriculumVersionId())) {
                // Older batches may have been assigned before topic-progress
                // rows were seeded. Reconcile the rows whenever the same
                // curriculum is requested again.
                ensureProgressRows(batch, version);
                return toAssignmentResponse(current);
            }

            throw new IllegalArgumentException(
                    "This batch already has an active curriculum. "
                            + "Create/assign the new curriculum version to a new batch instead of changing an active batch."
            );
        }

        BatchCurriculumAssignment assignment =
                BatchCurriculumAssignment.builder()
                        .batch(batch)
                        .curriculumVersion(version)
                        .assignedAt(UtcDateTime.now())
                        .assignedByPersonId(currentUserService.getCurrentPersonId())
                        .effectiveFrom(
                                request.getEffectiveFrom() != null
                                        ? request.getEffectiveFrom()
                                        : UtcDateTime.now().toLocalDate()
                        )
                        .active(true)
                        .build();

        assignment = assignmentRepository.save(assignment);

        // Progress belongs to the batch + topic, not to the assignment.
        // This matches the existing entity/schema design.
        ensureProgressRows(batch, version);

        return toAssignmentResponse(assignment);
    }
    @Override
    public BatchCurriculumAssignmentResponse migrateCurriculum(
            Long batchId,
            BatchCurriculumAssignmentRequest request) {

        if (batchId == null) {
            throw new IllegalArgumentException("Batch ID is required");
        }

        if (request == null || request.getCurriculumVersionId() == null) {
            throw new IllegalArgumentException(
                    "A curriculum version is required for migration");
        }

        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Batch not found: " + batchId));

        ProgramCurriculumVersion targetVersion =
                curriculumVersionRepository
                        .findById(request.getCurriculumVersionId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Curriculum version not found: "
                                        + request.getCurriculumVersionId()));

        if (targetVersion.getStatus() != CurriculumVersionStatus.PUBLISHED) {
            throw new IllegalArgumentException(
                    "Only a PUBLISHED curriculum can be assigned to a batch.");
        }

        if (batch.getProgram() == null || targetVersion.getProgram() == null
                || !Objects.equals(
                batch.getProgram().getProgramId(),
                targetVersion.getProgram().getProgramId())) {
            throw new IllegalArgumentException(
                    "Batch and curriculum must belong to the same program.");
        }

        BatchCurriculumAssignment current =
                assignmentRepository
                        .findByBatchBatchIdAndActiveTrue(batchId)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "This batch has no active curriculum to migrate. "
                                        + "Assign its first curriculum using the "
                                        + "normal assignment action."));

        if (Objects.equals(
                current.getCurriculumVersion().getCurriculumVersionId(),
                targetVersion.getCurriculumVersionId())) {
            throw new IllegalArgumentException(
                    "This curriculum version is already assigned to the batch.");
        }

        LocalDate effectiveFrom = request.getEffectiveFrom() != null
                ? request.getEffectiveFrom()
                : UtcDateTime.now().toLocalDate();

        if (current.getEffectiveFrom() != null
                && effectiveFrom.isBefore(current.getEffectiveFrom())) {
            throw new IllegalArgumentException(
                    "Migration effective date cannot be earlier than "
                            + "the current assignment's start date.");
        }
        if (effectiveFrom.isAfter(UtcDateTime.now().toLocalDate())) {
            throw new IllegalArgumentException(
                    "Migration effective date cannot be in the future."
            );
        }
        // Close the old assignment and preserve its history.
        LocalDate currentEndDate =
                effectiveFrom.isAfter(current.getEffectiveFrom())
                        ? effectiveFrom.minusDays(1)
                        : effectiveFrom;

        current.setEffectiveTo(currentEndDate);
        current.setActive(false);
        assignmentRepository.save(current);

        // Create a new active assignment for the target version.
        BatchCurriculumAssignment migrated =
                BatchCurriculumAssignment.builder()
                        .batch(batch)
                        .curriculumVersion(targetVersion)
                        .assignedAt(UtcDateTime.now())
                        .assignedByPersonId(
                                currentUserService.getCurrentPersonId())
                        .effectiveFrom(effectiveFrom)
                        .active(true)
                        .build();

        migrated = assignmentRepository.save(migrated);

        // Preserve existing progress and create missing progress rows
        // for topics belonging to the new curriculum version.
        ensureProgressRows(batch, targetVersion);

        return toAssignmentResponse(migrated);
    }
    @Override
    @Transactional(readOnly = true)
    public BatchCurriculumResponse getBatchCurriculum(Long batchId) {

        // =====================================================
        // 1. FIND BATCH
        // =====================================================

        Batch batch = batchRepository
                .findById(batchId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Batch not found: " + batchId
                        )
                );


        // =====================================================
        // 2. FIND ACTIVE CURRICULUM ASSIGNMENT
        // =====================================================

        BatchCurriculumAssignment assignment =
                assignmentRepository
                        .findByBatchBatchIdAndActiveTrue(batchId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "No active curriculum is assigned to batch: "
                                                + batchId
                                )
                        );


        // =====================================================
        // 3. GET CURRICULUM VERSION
        // =====================================================

        ProgramCurriculumVersion version =
                assignment.getCurriculumVersion();


        // =====================================================
        // 4. GET ALL CURRICULUM WEEKS
        // =====================================================

        List<CurriculumWeek> weeks =
                weekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                version.getCurriculumVersionId()
                        );


        // =====================================================
        // 5. GET EXISTING TOPIC PROGRESS
        // =====================================================

        Map<Long, BatchCurriculumTopicProgress> progressMap =
                progressRepository
                        .findByBatchBatchId(batchId)
                        .stream()
                        .collect(
                                Collectors.toMap(
                                        progress ->
                                                progress
                                                        .getCurriculumTopic()
                                                        .getCurriculumTopicId(),

                                        Function.identity(),

                                        (existing, duplicate) ->
                                                existing
                                )
                        );


        // =====================================================
        // 6. BUILD WEEK RESPONSES
        // =====================================================

        List<BatchCurriculumWeekResponse> weekResponses =
                new ArrayList<>();

        int completedWeeks = 0;


        for (CurriculumWeek week : weeks) {

            // -------------------------------------------------
            // Get topics belonging to this week
            // -------------------------------------------------

            List<CurriculumTopic> topics =
                    topicRepository
                            .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                    week.getCurriculumWeekId()
                            );


            // -------------------------------------------------
            // Convert topics into response objects
            // -------------------------------------------------

            List<BatchCurriculumTopicResponse> topicResponses =
                    topics
                            .stream()
                            .map(topic ->
                                    toTopicResponse(
                                            progressMap.get(
                                                    topic.getCurriculumTopicId()
                                            ),
                                            topic
                                    )
                            )
                            .toList();


            // -------------------------------------------------
            // Count completed topics
            // -------------------------------------------------

            int completedTopics =
                    (int) topicResponses
                            .stream()
                            .filter(
                                    BatchCurriculumTopicResponse::isCompleted
                            )
                            .count();


            // -------------------------------------------------
            // Determine whether complete week is finished
            // -------------------------------------------------

            boolean weekCompleted =
                    !topics.isEmpty()
                            && completedTopics == topics.size();


            if (weekCompleted) {
                completedWeeks++;
            }


            // -------------------------------------------------
            // Build week response
            // -------------------------------------------------

            weekResponses.add(
                    BatchCurriculumWeekResponse.builder()
                            .weekId(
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
                            .totalTopics(
                                    topics.size()
                            )
                            .completedTopics(
                                    completedTopics
                            )
                            .completed(
                                    weekCompleted
                            )
                            .topics(
                                    topicResponses
                            )
                            .build()
            );
        }


        // =====================================================
        // 7. CALCULATE CURRENT WEEK
        // =====================================================

        int currentWeek =
                calculateCurrentWeek(
                        batch,
                        version.getTotalWeeks()
                );

        // The trainer should not receive the entire future curriculum.
        // Curriculum is released milestone-by-milestone. At the start of
        // a new batch, the first assessment milestone (normally Week 3)
        // defines the first visible curriculum block.
        List<CurriculumMilestone> milestones =
                milestoneRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                version.getCurriculumVersionId()
                        );

        int visibleWeekLimit = calculateVisibleWeekLimit(
                currentWeek,
                version.getTotalWeeks(),
                milestones
        );

        List<BatchCurriculumWeekResponse> visibleWeekResponses =
                weekResponses.stream()
                        .filter(week -> week.getWeekNumber() <= visibleWeekLimit)
                        .toList();

        // =====================================================
        // 8. BUILD MILESTONE RESPONSES
        // =====================================================

        // Do not expose future assessment buttons. A milestone becomes
        // visible on the 5th day of its milestone week. The button can
        // still remain disabled until all required topics are completed.
        LocalDate today = UtcDateTime.now().toLocalDate();

        List<BatchCurriculumMilestoneResponse> milestoneResponses =
                milestones.stream()
                        .filter(milestone ->
                                isAssessmentWindowStarted(
                                        batch,
                                        milestone.getEndWeekNumber(),
                                        today
                                )
                        )
                        .map(milestone -> {

                            boolean topicsCompleted =
                                    areTopicsCompletedThroughWeek(
                                            weekResponses,
                                            milestone.getEndWeekNumber()
                                    );

                            boolean assessmentAvailable =
                                    isAssessmentWindowStarted(
                                            batch,
                                            milestone.getEndWeekNumber(),
                                            today
                                    );

                            return BatchCurriculumMilestoneResponse
                                    .builder()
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
                                    .topicsCompleted(
                                            topicsCompleted
                                    )
                                    .assessmentAvailable(
                                            assessmentAvailable
                                    )
                                    .build();
                        })
                        .toList();


        // =====================================================
        // 9. BUILD FINAL BATCH CURRICULUM RESPONSE
        // =====================================================

        return BatchCurriculumResponse
                .builder()
                .batchId(
                        batch.getBatchId()
                )
                .batchName(
                        batch.getBatchName()
                )
                .assignmentId(
                        assignment.getBatchCurriculumAssignmentId()
                )
                .curriculumVersionId(
                        version.getCurriculumVersionId()
                )
                .programName(
                        version
                                .getProgram()
                                .getProgramName()
                )
                .versionName(
                        version.getVersionName()
                )
                .totalWeeks(
                        version.getTotalWeeks()
                )
                .completedWeeks(
                        completedWeeks
                )
                .currentWeek(
                        currentWeek
                )
                .batchStartDate(
                        batch.getStartDate()
                )
                .weeks(
                        visibleWeekResponses
                )
                .milestones(
                        milestoneResponses
                )
                .build();
    }

    @Override
    public BatchCurriculumTopicResponse updateTopicProgress(
            Long batchId,
            Long topicId,
            UpdateTopicProgressRequest request) {

        if (request == null || request.getCompleted() == null) {
            throw new IllegalArgumentException("Completion status is required");
        }

        BatchCurriculumAssignment assignment =
                assignmentRepository.findByBatchBatchIdAndActiveTrue(batchId)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "No active curriculum is assigned to batch: " + batchId
                        ));

        Batch batch = assignment.getBatch();
        ProgramCurriculumVersion version = assignment.getCurriculumVersion();

        ensureProgressRows(batch, version);

        CurriculumTopic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Curriculum topic not found: " + topicId
                ));

        if (topic.getCurriculumWeek() == null
                || topic.getCurriculumWeek().getCurriculumVersion() == null
                || !Objects.equals(
                topic.getCurriculumWeek()
                        .getCurriculumVersion()
                        .getCurriculumVersionId(),
                version.getCurriculumVersionId())) {

            throw new IllegalArgumentException(
                    "Topic " + topicId +
                            " does not belong to the active curriculum of batch " + batchId
            );
        }

        BatchCurriculumTopicProgress progress =
                progressRepository
                        .findByBatchBatchIdAndCurriculumTopicCurriculumTopicId(
                                batchId,
                                topicId
                        )
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Unable to initialize topic progress for batch "
                                        + batchId
                                        + " and topic "
                                        + topicId
                        ));

        if (!Boolean.TRUE.equals(request.getCompleted())) {
            throw new IllegalArgumentException(
                    "A completed topic cannot be unchecked."
            );
        }

        if (progress.getStatus() == TopicProgressStatus.COMPLETED) {
            throw new IllegalArgumentException(
                    "This topic has already been completed and is locked."
            );
        }

        int currentWeek = calculateCurrentWeek(
                batch,
                version.getTotalWeeks()
        );

        List<CurriculumMilestone> milestones =
                milestoneRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                version.getCurriculumVersionId()
                        );

        CurriculumMilestone currentMilestone =
                findCurrentMilestone(currentWeek, milestones);

        if (currentMilestone == null) {
            throw new IllegalArgumentException(
                    "No active curriculum milestone found for Week " + currentWeek
            );
        }

        int milestoneStartWeek =
                getMilestoneStartWeek(currentMilestone, milestones);

        int milestoneEndWeek =
                currentMilestone.getEndWeekNumber();

        /*
         * Topic completion limit removed.
         * Trainers can complete any unlocked topic in the current
         * curriculum block without weekly or milestone percentage limits.
         *
         * The old restriction is intentionally kept commented below for
         * future reference if pacing rules are needed again.
         *
         * int totalMilestoneWeeks =
         *         milestoneEndWeek - milestoneStartWeek + 1;
         *
         * int totalMilestoneTopics =
         *         countTopicsBetweenWeeks(
         *                 version.getCurriculumVersionId(),
         *                 milestoneStartWeek,
         *                 milestoneEndWeek
         *         );
         *
         * long completedMilestoneTopics =
         *         countCompletedTopicsBetweenWeeks(
         *                 batchId,
         *                 milestoneStartWeek,
         *                 milestoneEndWeek
         *         );
         *
         * int allowedTopicCount =
         *         calculateAllowedTopicCount(
         *                 batch,
         *                 currentWeek,
         *                 milestoneStartWeek,
         *                 milestoneEndWeek,
         *                 totalMilestoneWeeks,
         *                 totalMilestoneTopics
         *         );
         *
         * boolean alreadyCompleted =
         *         progress.getStatus() == TopicProgressStatus.COMPLETED;
         *
         * if (!alreadyCompleted
         *         && completedMilestoneTopics >= allowedTopicCount) {
         *
         *     throw new IllegalArgumentException(
         *             "Topic completion limit reached for the current week. "
         *                     + "Maximum allowed progress is "
         *                     + calculateAllowedProgressPercent(
         *                     batch,
         *                     currentWeek,
         *                     milestoneStartWeek,
         *                     milestoneEndWeek,
         *                     totalMilestoneWeeks
         *             ) + "% for this milestone."
         *     );
         * }
         */

        progress.setStatus(TopicProgressStatus.COMPLETED);
        progress.setCompletedAt(UtcDateTime.now());
        progress.setCompletedByPersonId(
                currentUserService.getCurrentPersonId()
        );

        progress = progressRepository.save(progress);

        return toTopicResponse(
                progress,
                progress.getCurriculumTopic()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isAssessmentAvailable(Long batchId, Integer milestoneWeek) {

        if (batchId == null || milestoneWeek == null || milestoneWeek <= 0) {
            return false;
        }

        BatchCurriculumAssignment assignment =
                assignmentRepository
                        .findByBatchBatchIdAndActiveTrue(batchId)
                        .orElse(null);

        if (assignment == null) {
            return false;
        }

        Batch batch = assignment.getBatch();

        int totalWeeks =
                assignment
                        .getCurriculumVersion()
                        .getTotalWeeks();

        // Weeks 11 and 12 are post-training assessment windows.
        // They remain valid even when the assigned teaching curriculum ends at Week 9.
        if (milestoneWeek > totalWeeks
                && milestoneWeek != 11
                && milestoneWeek != 12) {
            return false;
        }

        /*
         * Assessment becomes available only from Day 5
         * of the assessment week.
         *
         * Topic completion is NOT required.
         */
        return isAssessmentWindowStarted(
                batch,
                milestoneWeek,
                UtcDateTime.now().toLocalDate()
        );
    }

    /**
     * Returns the last curriculum week that should be visible to the trainer.
     * The curriculum is released up to the next assessment milestone rather
     * than exposing all future weeks at once.
     */
    private int calculateVisibleWeekLimit(
            int currentWeek,
            int totalWeeks,
            List<CurriculumMilestone> milestones) {

        if (totalWeeks <= 0) {
            return 0;
        }

        if (currentWeek <= 0) {
            return Math.min(totalWeeks, firstMilestoneWeek(milestones));
        }

        Optional<Integer> nextMilestone = milestones.stream()
                .map(CurriculumMilestone::getEndWeekNumber)
                .filter(Objects::nonNull)
                .filter(week -> week >= currentWeek)
                .min(Integer::compareTo);

        return Math.min(
                totalWeeks,
                nextMilestone.orElse(currentWeek)
        );
    }

    private int firstMilestoneWeek(List<CurriculumMilestone> milestones) {
        return milestones.stream()
                .map(CurriculumMilestone::getEndWeekNumber)
                .filter(Objects::nonNull)
                .min(Integer::compareTo)
                .orElse(1);
    }

    /**
     * Assessment starts on Day 5 of the milestone week.
     * Example: if a batch starts on Monday, Week 3 Day 5 is Friday of Week 3.
     */
    private boolean isAssessmentWindowStarted(
            Batch batch,
            Integer milestoneWeek,
            LocalDate date) {

        if (batch == null
                || batch.getStartDate() == null
                || milestoneWeek == null
                || milestoneWeek <= 0
                || date == null) {
            return false;
        }

        LocalDate assessmentStartDate =
                batch.getStartDate()
                        .plusWeeks(milestoneWeek - 1L)
                        .plusDays(BatchConstants.ASSESSMENT_START_DAY_OFFSET);

        return !date.isBefore(assessmentStartDate);
    }

    /**
     * Ensures that every topic in the assigned curriculum has a progress row
     * for this batch. This is intentionally idempotent and also repairs older
     * batches created before progress rows were seeded.
     */
    private void ensureProgressRows(
            Batch batch,
            ProgramCurriculumVersion version) {

        if (batch == null || version == null) {
            return;
        }

        List<CurriculumTopic> topics = topicRepository
                .findByCurriculumWeekCurriculumVersionCurriculumVersionIdOrderByCurriculumWeekWeekNumberAscDisplayOrderAsc(
                        version.getCurriculumVersionId());

        Map<Long, BatchCurriculumTopicProgress> existingProgress =
                progressRepository.findByBatchBatchId(batch.getBatchId())
                        .stream()
                        .collect(Collectors.toMap(
                                p -> p.getCurriculumTopic().getCurriculumTopicId(),
                                Function.identity(),
                                (a, b) -> a));

        List<BatchCurriculumTopicProgress> missing = topics.stream()
                .filter(topic -> !existingProgress.containsKey(topic.getCurriculumTopicId()))
                .map(topic -> BatchCurriculumTopicProgress.builder()
                        .batch(batch)
                        .curriculumTopic(topic)
                        .status(TopicProgressStatus.NOT_STARTED)
                        .build())
                .toList();

        if (!missing.isEmpty()) {
            progressRepository.saveAll(missing);
        }
    }

    private BatchCurriculumAssignmentResponse toAssignmentResponse(
            BatchCurriculumAssignment assignment) {

        ProgramCurriculumVersion version =
                assignment.getCurriculumVersion();

        return BatchCurriculumAssignmentResponse.builder()
                .batchCurriculumAssignmentId(
                        assignment.getBatchCurriculumAssignmentId()
                )
                .batchId(
                        assignment.getBatch().getBatchId()
                )
                .curriculumVersionId(
                        version.getCurriculumVersionId()
                )
                .curriculumVersionName(
                        version.getVersionName()
                )
                .versionNumber(
                        version.getVersionNumber()
                )
                .effectiveFrom(
                        assignment.getEffectiveFrom()
                )
                .effectiveTo(
                        assignment.getEffectiveTo()
                )
                .assignedAt(assignment.getAssignedAt())
                .assignedByPersonId(assignment.getAssignedByPersonId())
                .active(
                        assignment.getActive()
                )

                .build();
    }

    private BatchCurriculumTopicResponse toTopicResponse(
            BatchCurriculumTopicProgress progress,
            CurriculumTopic topic) {

        TopicProgressStatus status = progress == null
                ? TopicProgressStatus.NOT_STARTED
                : progress.getStatus();

        return BatchCurriculumTopicResponse.builder()
                .topicId(topic.getCurriculumTopicId())
                .topicName(topic.getTopicName())
                .topicDescription(topic.getTopicDescription())
                .displayOrder(topic.getDisplayOrder())
                .status(status)
                .completed(status == TopicProgressStatus.COMPLETED)
                .completedByPersonId(
                        progress != null
                                ? progress.getCompletedByPersonId()
                                : null
                )
                .build();
    }

    private boolean areTopicsCompletedThroughWeek(
            List<BatchCurriculumWeekResponse> weeks,
            int endWeek) {

        List<BatchCurriculumWeekResponse> relevantWeeks = weeks.stream()
                .filter(w -> w.getWeekNumber() <= endWeek)
                .toList();

        if (relevantWeeks.isEmpty()) {
            return false;
        }

        return relevantWeeks.stream()
                .allMatch(BatchCurriculumWeekResponse::isCompleted);
    }
    private CurriculumMilestone findCurrentMilestone(
            int currentWeek,
            List<CurriculumMilestone> milestones) {

        return milestones.stream()
                .filter(milestone ->
                        milestone.getEndWeekNumber() != null
                                && milestone.getEndWeekNumber() >= currentWeek)
                .min(Comparator.comparing(
                        CurriculumMilestone::getEndWeekNumber
                ))
                .orElse(null);
    }

    private int getMilestoneStartWeek(
            CurriculumMilestone milestone,
            List<CurriculumMilestone> milestones) {

        return milestones.stream()
                .filter(item ->
                        item.getEndWeekNumber() != null
                                && item.getEndWeekNumber()
                                < milestone.getEndWeekNumber())
                .map(CurriculumMilestone::getEndWeekNumber)
                .max(Integer::compareTo)
                .map(previousEndWeek -> previousEndWeek + 1)
                .orElse(1);
    }

    private int countTopicsBetweenWeeks(
            Long curriculumVersionId,
            int milestoneStartWeek,
            int milestoneEndWeek) {

        List<CurriculumWeek> weeks =
                weekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        return weeks.stream()
                .filter(week ->
                        week.getWeekNumber() >= milestoneStartWeek
                                && week.getWeekNumber() <= milestoneEndWeek
                )
                .mapToInt(week ->
                        topicRepository
                                .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                        week.getCurriculumWeekId()
                                )
                                .size()
                )
                .sum();
    }

    private long countCompletedTopicsBetweenWeeks(
            Long batchId,
            int milestoneStartWeek,
            int milestoneEndWeek) {

        return progressRepository
                .findByBatchBatchId(batchId)
                .stream()
                .filter(progress ->
                        progress.getStatus() == TopicProgressStatus.COMPLETED
                                && progress.getCurriculumTopic() != null
                                && progress.getCurriculumTopic().getCurriculumWeek() != null
                                && progress.getCurriculumTopic()
                                .getCurriculumWeek()
                                .getWeekNumber() >= milestoneStartWeek
                                && progress.getCurriculumTopic()
                                .getCurriculumWeek()
                                .getWeekNumber() <= milestoneEndWeek
                )
                .count();
    }
    private int calculateAllowedTopicCount(
            Batch batch,
            int currentWeek,
            int milestoneStartWeek,
            int milestoneEndWeek,
            int totalMilestoneWeeks,
            int totalMilestoneTopics) {

        /*
         * New milestone pacing rule:
         *
         * - Topics from ANY week inside the current milestone may be
         *   completed. There is no weekly percentage cap.
         * - Before the milestone's final week is complete, at least two
         *   topics must remain incomplete.
         * - After the final week is complete, all milestone topics may
         *   be completed.
         *
         * The topic count is calculated from the actual curriculum, so
         * this works for different programs and curriculum versions.
         */
        if (totalMilestoneTopics <= 0) {
            return 0;
        }

        if (currentWeek > milestoneEndWeek) {
            return totalMilestoneTopics;
        }

        int topicsToKeepIncomplete =
                Math.min(2, totalMilestoneTopics);

        return Math.max(
                0,
                totalMilestoneTopics - topicsToKeepIncomplete
        );
    }

    private double calculateAllowedProgressRatio(
            Batch batch,
            int currentWeek,
            int milestoneStartWeek,
            int milestoneEndWeek,
            int totalMilestoneWeeks) {

        /*
         * Kept for compatibility with the existing service.
         * Weekly percentage-based pacing is no longer used.
         */
        return currentWeek > milestoneEndWeek ? 1.0 : 0.0;
    }

    private int calculateAllowedProgressPercent(
            Batch batch,
            int currentWeek,
            int milestoneStartWeek,
            int milestoneEndWeek,
            int totalMilestoneWeeks) {

        /*
         * Percentage-based pacing is no longer used for validation.
         * Full completion is allowed only after the final week is complete.
         */
        return currentWeek > milestoneEndWeek ? 100 : 0;
    }

    private boolean isMilestoneFinalCompletionDay(
            Batch batch,
            int milestoneEndWeek) {

        /*
         * Kept for compatibility with the existing service.
         * Full milestone completion is allowed only after the batch
         * moves beyond the milestone's final week.
         */
        if (batch == null || batch.getStartDate() == null) {
            return false;
        }

        long days =
                ChronoUnit.DAYS.between(
                        batch.getStartDate(),
                        UtcDateTime.now().toLocalDate()
                );

        int currentWeek = (int) (days / 7) + 1;

        return currentWeek > milestoneEndWeek;
    }

    private int calculateCurrentWeek(Batch batch, int totalWeeks) {
        if (batch == null || batch.getStartDate() == null || totalWeeks <= 0) {
            return 0;
        }

        LocalDate today = UtcDateTime.now().toLocalDate();
        LocalDate startDate = batch.getStartDate();

        if (today.isBefore(startDate)) {
            return 0;
        }

        long elapsedDays = ChronoUnit.DAYS.between(startDate, today);
        int currentWeek = (int) (elapsedDays / 7) + 1;

        // Do not cap elapsed batch weeks at curriculum teaching weeks.
        // Week 11/12 are post-training assessment windows, and the trainer
        // dashboard needs the actual elapsed week to expose those assessments.
        return currentWeek;
    }
}
