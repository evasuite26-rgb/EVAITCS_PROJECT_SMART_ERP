package com.lms_erp.student.service.impl;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchCurriculumAssignment;
import com.lms_erp.batch.entity.BatchCurriculumTopicProgress;
import com.lms_erp.batch.enums.TopicProgressStatus;
import com.lms_erp.batch.repository.BatchCurriculumAssignmentRepository;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.repository.BatchCurriculumTopicProgressRepository;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.program.entity.CurriculumTopic;
import com.lms_erp.program.entity.CurriculumWeek;
import com.lms_erp.program.entity.CurriculumMilestone;
import com.lms_erp.program.repository.CurriculumTopicRepository;
import com.lms_erp.program.repository.CurriculumWeekRepository;
import com.lms_erp.program.repository.CurriculumMilestoneRepository;

import com.lms_erp.student.dto.AssessmentTopicResultRequest;
import com.lms_erp.student.dto.AssessmentTopicResultResponse;
import com.lms_erp.student.dto.StudentAssessmentRequest;
import com.lms_erp.student.dto.StudentAssessmentResponse;
import com.lms_erp.student.dto.StudentAssessmentStudentResponse;

import com.lms_erp.student.entity.*;

import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.enums.StudentAssessmentStatus;
import com.lms_erp.student.enums.MeetingType;
import com.lms_erp.student.repository.MeetingRepository;
import com.lms_erp.student.repository.StudentAssessmentRepository;
import com.lms_erp.student.repository.StudentAssessmentTopicResultRepository;
import com.lms_erp.student.repository.StudentBatchRepository;

import com.lms_erp.student.service.StudentAssessmentService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class StudentAssessmentServiceImpl
        implements StudentAssessmentService {

    private final StudentAssessmentRepository assessmentRepository;
    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;
    private final StudentAssessmentTopicResultRepository
            topicResultRepository;

    private final BatchCurriculumAssignmentRepository
            assignmentRepository;

    private final CurriculumWeekRepository weekRepository;

    private final CurriculumTopicRepository topicRepository;

    private final BatchRepository batchRepository;

    private final BatchCurriculumTopicProgressRepository progressRepository;

    private final CurriculumMilestoneRepository milestoneRepository;

    private final StudentBatchRepository studentBatchRepository;
    private final MeetingRepository meetingRepository;

    // ============================================================
    // GET OR CREATE ASSESSMENT
    // ============================================================

    @Override
    public StudentAssessmentResponse getOrCreateAssessment(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType,
            Long evaluatorPersonId
    ) {

        validateBasicParameters(
                batchId,
                studentPersonId,
                assessmentWeek,
                evaluatorType
        );

        if (evaluatorPersonId == null) {
            throw new IllegalArgumentException(
                    "Evaluator person id is required"
            );
        }

        BatchCurriculumAssignment assignment =
                getActiveCurriculumAssignment(batchId);

        validateAssessmentWeek(
                assignment,
                assessmentWeek
        );

        StudentAssessment assessment =
                assessmentRepository
                        .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                batchId,
                                studentPersonId,
                                assessmentWeek,
                                evaluatorType
                        )
                        .orElse(null);

        if (assessment == null) {

            assessment = new StudentAssessment();

            assessment.setBatchId(batchId);
            assessment.setStudentPersonId(studentPersonId);
            assessment.setAssessmentWeek(assessmentWeek);
            assessment.setEvaluatorType(
                    evaluatorType.trim().toUpperCase()
            );
            assessment.setEvaluatorPersonId(
                    evaluatorPersonId
            );

            assessment.setStatus(StudentAssessmentStatus.IN_PROGRESS);

            assessment =
                    assessmentRepository.save(assessment);
        }

        List<Long> eligibleTopicIds =
                assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                        ? List.of()
                        : getAssessmentTopics(
                        assignment,
                        batchId,
                        studentPersonId,
                        assessmentWeek
                ).stream()
                        .map(CurriculumTopic::getCurriculumTopicId)
                        .toList();

        return toResponse(assessment, eligibleTopicIds);
    }


    // ============================================================
    // SAVE ASSESSMENT
    // ============================================================

    @Override
    public StudentAssessmentResponse saveAssessment(
            StudentAssessmentRequest request
    ) {

        // ============================================================
        // 1. VALIDATE REQUEST
        // ============================================================

        if (request == null) {
            throw new IllegalArgumentException(
                    "Assessment request is required"
            );
        }

        validateBasicParameters(
                request.batchId(),
                request.studentPersonId(),
                request.assessmentWeek(),
                request.evaluatorType()
        );

        if (request.topics() == null ||
                request.topics().isEmpty()) {

            throw new IllegalArgumentException(
                    "Assessment topics are required"
            );
        }


        // ============================================================
        // 2. GET ACTIVE CURRICULUM
        // ============================================================

        BatchCurriculumAssignment assignment =
                getActiveCurriculumAssignment(
                        request.batchId()
                );


        // ============================================================
        // 3. GET EXPECTED TOPICS FOR THIS ASSESSMENT
        //
        // Week 3 -> Week 1 + 2 + 3
        // Week 5 -> Week 4 + 5
        // Week 7 -> Week 6 + 7
        // Week 9 -> Week 8 + 9
        // ============================================================

        List<CurriculumTopic> expectedTopics =
                getAssessmentTopics(
                        assignment,
                        request.batchId(),
                        request.studentPersonId(),
                        request.assessmentWeek()
                );

        if (expectedTopics.isEmpty()) {

            throw new IllegalArgumentException(
                    "No curriculum topics found for assessment week "
                            + request.assessmentWeek()
            );
        }


        // ============================================================
        // 4. VALIDATE REQUESTED TOPICS
        // ============================================================

        Set<Long> requestedTopicIds =
                new HashSet<>();

        for (AssessmentTopicResultRequest topicRequest
                : request.topics()) {

            if (topicRequest == null) {

                throw new IllegalArgumentException(
                        "Invalid topic assessment"
                );
            }

            if (topicRequest.curriculumTopicId() == null) {

                throw new IllegalArgumentException(
                        "Curriculum topic id is required"
                );
            }

            /*
             * Prevent duplicate topic IDs.
             */
            if (!requestedTopicIds.add(
                    topicRequest.curriculumTopicId()
            )) {

                throw new IllegalArgumentException(
                        "Duplicate curriculum topic found: "
                                + topicRequest.curriculumTopicId()
                );
            }

            /*
             * Validate:
             * BEGINNER
             * INTERMEDIATE
             * ADVANCED
             */
            validatePerformanceLevel(
                    topicRequest.performanceLevel()
            );

            /*
             * Comment is required.
             */
            validateComment(
                    topicRequest.comment()
            );
        }


        // ============================================================
        // 5. GET EXPECTED TOPIC IDs
        // ============================================================

        Set<Long> expectedTopicIds =
                expectedTopics.stream()
                        .map(
                                CurriculumTopic::getCurriculumTopicId
                        )
                        .collect(
                                java.util.stream.Collectors.toSet()
                        );


        // ============================================================
        // 6. MAKE SURE EVERY EXPECTED TOPIC IS SUBMITTED
        // ============================================================

        if (!requestedTopicIds.equals(
                expectedTopicIds
        )) {

            Set<Long> missingTopics =
                    new HashSet<>(
                            expectedTopicIds
                    );

            missingTopics.removeAll(
                    requestedTopicIds
            );

            Set<Long> extraTopics =
                    new HashSet<>(
                            requestedTopicIds
                    );

            extraTopics.removeAll(
                    expectedTopicIds
            );

            throw new IllegalArgumentException(
                    "Assessment topics are incomplete. "
                            + "Missing topics: "
                            + missingTopics
                            + ", invalid topics: "
                            + extraTopics
            );
        }


        // ============================================================
        // 7. FIND EXISTING ASSESSMENT
        // ============================================================

        StudentAssessment assessment =
                assessmentRepository
                        .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                request.batchId(),
                                request.studentPersonId(),
                                request.assessmentWeek(),
                                request.evaluatorType()
                        )
                        .orElse(null);


        // ============================================================
        // 8. ASSESSMENT MUST HAVE BEEN STARTED
        // ============================================================

        if (assessment == null) {

            throw new IllegalArgumentException(
                    "Assessment has not been initialized. "
                            + "Start the assessment before submitting it."
            );
        }


        // ============================================================
        // 9. DON'T ALLOW RE-SUBMISSION
        // ============================================================

        if (assessment.getStatus() == StudentAssessmentStatus.COMPLETED) {

            throw new IllegalArgumentException(
                    "This assessment has already been completed"
            );
        }


        // ============================================================
        // 10. GET EXISTING TOPIC RESULTS
        //
        // This allows updating an assessment if needed
        // before final completion.
        // ============================================================

        List<StudentAssessmentTopicResult> existingResults =
                topicResultRepository.findByStudentAssessmentId(
                        assessment.getStudentAssessmentId()
                );

        Map<Long, StudentAssessmentTopicResult> resultMap =
                new HashMap<>();

        for (StudentAssessmentTopicResult result
                : existingResults) {

            resultMap.put(
                    result.getCurriculumTopicId(),
                    result
            );
        }


        // ============================================================
        // 11. SAVE EACH TOPIC RESULT
        // ============================================================

        for (AssessmentTopicResultRequest topicRequest
                : request.topics()) {

            StudentAssessmentTopicResult result =
                    resultMap.get(
                            topicRequest.curriculumTopicId()
                    );

            /*
             * Create result if it doesn't exist.
             */
            if (result == null) {

                result =
                        new StudentAssessmentTopicResult();

                result.setStudentAssessmentId(
                        assessment.getStudentAssessmentId()
                );

                result.setCurriculumTopicId(
                        topicRequest.curriculumTopicId()
                );
            }

            /*
             * Save performance level.
             */
            result.setPerformanceLevel(
                    topicRequest
                            .performanceLevel()
                            .trim()
                            .toUpperCase()
            );

            /*
             * Save trainer comment.
             */
            result.setComment(
                    topicRequest
                            .comment()
                            .trim()
            );

            topicResultRepository.save(result);
        }


        // ============================================================
        // 12. MARK STUDENT ASSESSMENT COMPLETED
        // ============================================================

        assessment.setStatus(StudentAssessmentStatus.COMPLETED);

        LocalDateTime completedAt =
                UtcDateTime.now();

        assessment.setCompletedAt(
                completedAt
        );

        assessment =
                assessmentRepository.save(
                        assessment
                );


        // ============================================================
        // 13. COMPLETE EXTERNAL TRAINER MEETING
        //
        // Class Trainer does not use the external meeting
        // completion logic.
        // ============================================================

        if ("EXTERNAL_TRAINER".equalsIgnoreCase(
                assessment.getEvaluatorType()
        )) {

            completeAssessmentMeeting(
                    assessment
            );

            notificationService
                    .removeAssessmentRequiredNotificationIfBatchWeekCompleted(
                            assessment.getBatchId(),
                            assessment.getAssessmentWeek()
                    );
        }


        // ============================================================
        // 14. RETURN COMPLETED ASSESSMENT
        // ============================================================

        return toResponse(
                assessment
        );
    }

    // ============================================================
    // GET EXISTING ASSESSMENT
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public StudentAssessmentResponse getAssessment(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType
    ) {

        validateBasicParameters(
                batchId,
                studentPersonId,
                assessmentWeek,
                evaluatorType
        );

        validateAssessmentResultAccess(
                batchId,
                studentPersonId,
                assessmentWeek,
                evaluatorType
        );

        StudentAssessment assessment =
                assessmentRepository
                        .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                batchId,
                                studentPersonId,
                                assessmentWeek,
                                evaluatorType.trim().toUpperCase()
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Assessment not found"
                                )
                        );

        List<Long> eligibleTopicIds =
                assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                        ? List.of()
                        : getAssessmentTopics(
                        assignmentRepository
                                .findByBatchBatchIdAndActiveTrue(batchId)
                                .orElseThrow(() ->
                                             new IllegalArgumentException(
                                                     "No active curriculum is assigned to batch: "
                                                     + batchId
                                             )
                                ),
                        batchId,
                        studentPersonId,
                        assessmentWeek
                ).stream()
                        .map(CurriculumTopic::getCurriculumTopicId)
                        .toList();

        return toResponse(assessment, eligibleTopicIds);
    }


    private void validateAssessmentResultAccess(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType
    ) {

        boolean isAdmin =
                currentUserService.hasAdminAccess();

        boolean isTrainer =
                currentUserService.hasRole("TRAINER");

        boolean isExternalTrainer =
                currentUserService.hasRole("EXTERNAL_TRAINER");

        if (isAdmin) {
            return;
        }

        if ("CLASS_TRAINER".equalsIgnoreCase(evaluatorType)) {

            if (!isTrainer) {
                throw new IllegalArgumentException(
                        "You are not authorized to view trainer assessment results"
                );
            }

            return;
        }

        if ("EXTERNAL_TRAINER".equalsIgnoreCase(evaluatorType)) {

            StudentAssessment externalAssessment =
                    assessmentRepository
                            .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                    batchId,
                                    studentPersonId,
                                    assessmentWeek,
                                    "EXTERNAL_TRAINER"
                            )
                            .orElseThrow(() ->
                                    new IllegalArgumentException(
                                            "External Trainer assessment not found"
                                    )
                            );

            if (isExternalTrainer) {

                Long currentPersonId =
                        currentUserService.getCurrentPersonId();

                if (!currentPersonId.equals(
                        externalAssessment.getEvaluatorPersonId()
                )) {
                    throw new IllegalArgumentException(
                            "You are not authorized to view this assessment result"
                    );
                }

                return;
            }

            if (isTrainer) {

                boolean trainerCompleted =
                        assessmentRepository
                                .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                        batchId,
                                        studentPersonId,
                                        assessmentWeek,
                                        "CLASS_TRAINER"
                                )
                                .map(assessment ->
                                        assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                                )
                                .orElse(false);

                if (!trainerCompleted) {
                    throw new IllegalArgumentException(
                            "External Trainer result is available only after the Trainer assessment is completed"
                    );
                }

                return;
            }
        }

        throw new IllegalArgumentException(
                "You are not authorized to view this assessment result"
        );
    }


    // ============================================================
    // GET VISIBLE ASSESSMENT RESULTS
    // ============================================================
    //
    // ADMIN:
    //   - CLASS_TRAINER result
    //   - EXTERNAL_TRAINER result
    //
    // TRAINER:
    //   - CLASS_TRAINER result
    //   - EXTERNAL_TRAINER result only after CLASS_TRAINER is completed
    //
    // EXTERNAL_TRAINER:
    //   - only their own EXTERNAL_TRAINER result
    //
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public List<StudentAssessmentResponse> getVisibleAssessmentResults(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek
    ) {
        if (batchId == null || studentPersonId == null || assessmentWeek == null) {
            throw new IllegalArgumentException(
                    "Batch id, student person id and assessment week are required"
            );
        }

        boolean isAdmin = currentUserService.hasAdminAccess();
        boolean isTrainer = currentUserService.hasRole("TRAINER");
        boolean isExternalTrainer = currentUserService.hasRole("EXTERNAL_TRAINER");

        if (!isAdmin && !isTrainer && !isExternalTrainer) {
            throw new IllegalArgumentException(
                    "You are not authorized to view assessment results"
            );
        }

        List<StudentAssessmentResponse> responses = new ArrayList<>();

        if (isAdmin || isTrainer) {
            // Trainers/Admins can see both completed evaluator results for the student.
            for (String evaluatorType : List.of("CLASS_TRAINER", "EXTERNAL_TRAINER")) {
                assessmentRepository
                        .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                batchId, studentPersonId, assessmentWeek, evaluatorType
                        )
                        .filter(a -> a.getStatus() == StudentAssessmentStatus.COMPLETED)
                        .map(this::toResponse)
                        .ifPresent(responses::add);
            }
        } else {
            // An External Trainer can only see their own completed assessment.
            Long currentPersonId = currentUserService.getCurrentPersonId();
            assessmentRepository
                    .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                            batchId, studentPersonId, assessmentWeek, "EXTERNAL_TRAINER"
                    )
                    .filter(a -> a.getStatus() == StudentAssessmentStatus.COMPLETED)
                    .filter(a -> currentPersonId != null
                            && currentPersonId.equals(a.getEvaluatorPersonId()))
                    .map(this::toResponse)
                    .ifPresent(responses::add);
        }

        return responses;
    }

    // ============================================================
    // STUDENT'S OWN COMPLETED ASSESSMENT RESULTS
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public List<StudentAssessmentResponse> getStudentAssessmentResults(
            Long studentPersonId
    ) {
        if (studentPersonId == null) {
            throw new IllegalArgumentException("Student person id is required");
        }

        return assessmentRepository
                .findByStudentPersonIdAndStatusOrderByBatchIdAscAssessmentWeekAscEvaluatorTypeAsc(
                        studentPersonId,
                        StudentAssessmentStatus.COMPLETED
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }


    // ============================================================
    // STUDENT ASSESSMENT COMPLETED?
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public boolean isAssessmentCompleted(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType
    ) {

        return assessmentRepository
                .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                        batchId,
                        studentPersonId,
                        assessmentWeek,
                        evaluatorType
                )
                .map(
                        assessment ->
                                assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                )
                .orElse(false);
    }


    // ============================================================
    // COMPLETE BATCH ASSESSMENT?
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public boolean isBatchAssessmentCompleted(
            Long batchId,
            Integer assessmentWeek,
            String evaluatorType
    ) {

        long totalAssessments =
                assessmentRepository
                        .countByBatchIdAndAssessmentWeekAndEvaluatorType(
                                batchId,
                                assessmentWeek,
                                evaluatorType
                        );

        if (totalAssessments == 0) {
            return false;
        }

        long completedAssessments =
                assessmentRepository
                        .countByBatchIdAndAssessmentWeekAndEvaluatorTypeAndStatus(
                                batchId,
                                assessmentWeek,
                                evaluatorType,
                                StudentAssessmentStatus.COMPLETED
                        );

        return totalAssessments ==
                completedAssessments;
    }


    // ============================================================
    // GET ACTIVE CURRICULUM
    // ============================================================

    private BatchCurriculumAssignment
    getActiveCurriculumAssignment(
            Long batchId
    ) {

        return assignmentRepository
                .findByBatchBatchIdAndActiveTrue(
                        batchId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "No active curriculum is assigned to batch: "
                                        + batchId
                        )
                );
    }


    // ============================================================
    // VALIDATE ASSESSMENT WEEK
    // ============================================================

    private void validateAssessmentWeek(
            BatchCurriculumAssignment assignment,
            Integer assessmentWeek
    ) {

        if (assessmentWeek == null ||
                assessmentWeek <= 0) {

            throw new IllegalArgumentException(
                    "Assessment week must be greater than zero"
            );
        }

        /*
         * Actual assessment weeks.
         */
        if (assessmentWeek != 3 &&
                assessmentWeek != 5 &&
                assessmentWeek != 7 &&
                assessmentWeek != 9 &&
                assessmentWeek != 11 &&
                assessmentWeek != 12) {

            throw new IllegalArgumentException(
                    "Invalid assessment week. "
                            + "Assessment is available only for "
                            + "weeks 3, 5, 7, 9, 11 and 12"
            );
        }

        Integer totalWeeks =
                assignment
                        .getCurriculumVersion()
                        .getTotalWeeks();

        if (totalWeeks == null ||
                (assessmentWeek <= 9 && assessmentWeek > totalWeeks)) {

            throw new IllegalArgumentException(
                    "Assessment week "
                            + assessmentWeek
                            + " is outside the curriculum"
            );
        }
    }


    // ============================================================
    // GET ASSESSMENT TOPICS
    // ============================================================
    private List<CurriculumTopic> getAssessmentTopics(
            BatchCurriculumAssignment assignment,
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek
    ) {

        Long curriculumVersionId =
                assignment
                        .getCurriculumVersion()
                        .getCurriculumVersionId();

        List<CurriculumWeek> weeks =
                weekRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        // Week 11 is the comprehensive assessment: include every topic
        // from the assigned curriculum version, regardless of progress
        // status or earlier milestone assessment history.
        if (assessmentWeek == 11) {
            List<CurriculumTopic> allTopics = new ArrayList<>();
            for (CurriculumWeek week : weeks) {
                allTopics.addAll(topicRepository
                        .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                week.getCurriculumWeekId()));
            }
            allTopics.sort(Comparator
                    .comparing((CurriculumTopic topic) ->
                            topic.getCurriculumWeek().getWeekNumber())
                    .thenComparing(CurriculumTopic::getDisplayOrder));
            return allTopics;
        }

        int startWeek = findAssessmentStartWeek(
                curriculumVersionId, assessmentWeek
        );

        Map<Long, TopicProgressStatus> progressMap =
                progressRepository
                        .findByBatchBatchId(batchId)
                        .stream()
                        .filter(progress ->
                                progress.getCurriculumTopic() != null
                        )
                        .collect(
                                java.util.stream.Collectors.toMap(
                                        progress ->
                                                progress.getCurriculumTopic()
                                                        .getCurriculumTopicId(),
                                        BatchCurriculumTopicProgress::getStatus,
                                        (first, second) -> first
                                )
                        );

        Set<Long> previouslyAssessedTopicIds =
                new HashSet<>();

        List<StudentAssessment> previousAssessments =
                assessmentRepository
                        .findByStudentPersonIdAndAssessmentWeekLessThanAndStatus(
                                studentPersonId,
                                assessmentWeek,
                                StudentAssessmentStatus.COMPLETED
                        );

        for (StudentAssessment previousAssessment : previousAssessments) {
            topicResultRepository
                    .findByStudentAssessmentId(
                            previousAssessment.getStudentAssessmentId()
                    )
                    .forEach(result ->
                            previouslyAssessedTopicIds.add(
                                    result.getCurriculumTopicId()
                            )
                    );
        }

        List<CurriculumTopic> topics =
                new ArrayList<>();

        for (CurriculumWeek week : weeks) {

            int weekNumber = week.getWeekNumber();

            if (weekNumber > assessmentWeek) {
                continue;
            }

            List<CurriculumTopic> weekTopics =
                    topicRepository
                            .findByCurriculumWeekCurriculumWeekIdOrderByDisplayOrderAsc(
                                    week.getCurriculumWeekId()
                            );

            for (CurriculumTopic topic : weekTopics) {

                TopicProgressStatus status =
                        progressMap.getOrDefault(
                                topic.getCurriculumTopicId(),
                                TopicProgressStatus.NOT_STARTED
                        );

                boolean completed =
                        status == TopicProgressStatus.COMPLETED;

                if (weekNumber >= startWeek &&
                        weekNumber <= assessmentWeek) {

                    // Current assessment window:
                    // only completed topics are assessed.
                    if (completed) {
                        topics.add(topic);
                    }

                } else if (weekNumber < startWeek) {

                    // Previous milestones:
                    // carry only topics that were not assessed earlier
                    // and have now been completed.
                    if (completed &&
                            !previouslyAssessedTopicIds.contains(
                                    topic.getCurriculumTopicId()
                            )) {
                        topics.add(topic);
                    }
                }
            }
        }

        topics.sort(
                Comparator
                        .comparing(
                                (CurriculumTopic topic) ->
                                        topic.getCurriculumWeek()
                                                .getWeekNumber()
                        )
                        .thenComparing(
                                CurriculumTopic::getDisplayOrder
                        )
        );

        return topics;
    }

    private int findAssessmentStartWeek(
            Long curriculumVersionId,
            Integer assessmentWeek
    ) {

        List<CurriculumMilestone> milestones =
                milestoneRepository
                        .findByCurriculumVersionCurriculumVersionIdOrderByDisplayOrderAsc(
                                curriculumVersionId
                        );

        CurriculumMilestone current = milestones.stream()
                .filter(milestone ->
                        Objects.equals(
                                milestone.getEndWeekNumber(),
                                assessmentWeek
                        )
                )
                .findFirst()
                .orElse(null);

        if (current == null) {
            return assessmentWeek == 3
                    ? 1
                    : Math.max(1, assessmentWeek - 1);
        }

        return milestones.stream()
                .filter(milestone ->
                        milestone.getEndWeekNumber() != null &&
                                milestone.getEndWeekNumber() <
                                        current.getEndWeekNumber()
                )
                .map(CurriculumMilestone::getEndWeekNumber)
                .max(Integer::compareTo)
                .map(previousEndWeek -> previousEndWeek + 1)
                .orElse(1);
    }


    // ============================================================
    // VALIDATE BASIC PARAMETERS
    // ============================================================

    private void validateBasicParameters(
            Long batchId,
            Long studentPersonId,
            Integer assessmentWeek,
            String evaluatorType
    ) {

        if (batchId == null) {

            throw new IllegalArgumentException(
                    "Batch id is required"
            );
        }

        if (studentPersonId == null) {

            throw new IllegalArgumentException(
                    "Student person id is required"
            );
        }

        if (assessmentWeek == null) {

            throw new IllegalArgumentException(
                    "Assessment week is required"
            );
        }

        if (evaluatorType == null ||
                evaluatorType.trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "Evaluator type is required"
            );
        }

        String normalized =
                evaluatorType
                        .trim()
                        .toUpperCase();

        if (!normalized.equals(
                "CLASS_TRAINER"
        ) &&
                !normalized.equals(
                        "EXTERNAL_TRAINER"
                )) {

            throw new IllegalArgumentException(
                    "Invalid evaluator type. "
                            + "Allowed values: "
                            + "CLASS_TRAINER, EXTERNAL_TRAINER"
            );
        }
    }


    // ============================================================
    // VALIDATE PERFORMANCE LEVEL
    // ============================================================

    private void validatePerformanceLevel(
            String performanceLevel
    ) {

        if (performanceLevel == null ||
                performanceLevel.trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "Performance level is required"
            );
        }

        String normalized =
                performanceLevel
                        .trim()
                        .toUpperCase();

        if (!normalized.equals("FAIL") &&
                !normalized.equals("BEGINNER") &&
                !normalized.equals("INTERMEDIATE") &&
                !normalized.equals("ADVANCED")) {

            throw new IllegalArgumentException(
                    "Invalid performance level. "
                            + "Allowed values: "
                            + "FAIL, BEGINNER, INTERMEDIATE, ADVANCED"
            );
        }
    }


    // ============================================================
    // VALIDATE COMMENT
    // ============================================================

    private void validateComment(
            String comment
    ) {

        if (comment == null ||
                comment.trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "Comment is required for every topic"
            );
        }
    }


    // Derived analytics only; trainers never enter numeric marks.
    private Integer scoreFor(String performanceLevel) {
        if (performanceLevel == null) return null;
        return switch (performanceLevel.trim().toUpperCase()) {
            case "FAIL", "POOR" -> 2;
            case "BEGINNER" -> 5;
            case "INTERMEDIATE" -> 7;
            case "ADVANCED" -> 10;
            default -> null;
        };
    }

    private Double calculateAssessmentAverage(List<AssessmentTopicResultResponse> topics) {
        if (topics == null || topics.isEmpty()) return null;
        var average = topics.stream()
                .map(AssessmentTopicResultResponse::derivedScore)
                .filter(Objects::nonNull)
                .mapToInt(Integer::intValue)
                .average();
        return average.isPresent()
                ? Math.round(average.getAsDouble() * 100.0) / 100.0
                : null;
    }

    private String performanceLabel(Double average) {
        if (average == null || average.isNaN()) return null;
        if (average < 3.0) return "Poor";
        if (average < 6.0) return "Beginner";
        if (average < 8.0) return "Intermediate";
        return "Advanced";
    }

    // ============================================================
    // RESPONSE MAPPING
    // ============================================================

    private StudentAssessmentResponse toResponse(
            StudentAssessment assessment
    ) {
        return toResponse(assessment, List.of());
    }

    private StudentAssessmentResponse toResponse(
            StudentAssessment assessment,
            List<Long> eligibleTopicIds
    ) {

        List<StudentAssessmentTopicResult> results =
                topicResultRepository
                        .findByStudentAssessmentId(
                                assessment
                                        .getStudentAssessmentId()
                        );

        List<AssessmentTopicResultResponse>
                topicResponses =
                results.stream()
                        .map(
                                this::toTopicResultResponse
                        )
                        .toList();

        return new StudentAssessmentResponse(
                assessment.getStudentAssessmentId(),
                assessment.getBatchId(),
                assessment.getStudentPersonId(),
                assessment.getAssessmentWeek(),
                assessment.getEvaluatorType(),
                assessment.getEvaluatorPersonId(),
                assessment.getStatus(),
                assessment.getCreatedAt(),
                assessment.getUpdatedAt(),
                assessment.getCompletedAt(),
                topicResponses,
                eligibleTopicIds == null
                        ? List.of()
                        : eligibleTopicIds,
                assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                        ? calculateAssessmentAverage(topicResponses) : null,
                assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                        ? performanceLabel(calculateAssessmentAverage(topicResponses)) : null
        );
    }


    // ============================================================
    // TOPIC RESULT RESPONSE
    // ============================================================

    private AssessmentTopicResultResponse
    toTopicResultResponse(
            StudentAssessmentTopicResult result
    ) {

        CurriculumTopic topic =
                topicRepository
                        .findById(
                                result
                                        .getCurriculumTopicId()
                        )
                        .orElse(null);

        if (topic == null) {

            return new AssessmentTopicResultResponse(
                    result
                            .getStudentAssessmentTopicResultId(),
                    result.getCurriculumTopicId(),
                    "Unknown Topic",
                    null,
                    null,
                    result.getPerformanceLevel(),
                    result.getComment(),
                    scoreFor(result.getPerformanceLevel())
            );
        }

        return new AssessmentTopicResultResponse(
                result
                        .getStudentAssessmentTopicResultId(),
                result.getCurriculumTopicId(),
                topic.getTopicName(),
                topic
                        .getCurriculumWeek()
                        .getWeekNumber(),
                topic.getDisplayOrder(),
                result.getPerformanceLevel(),
                result.getComment(),
                scoreFor(result.getPerformanceLevel())
        );
    }


    // ============================================================
    // GET BATCH STUDENTS FOR ASSESSMENT
    // ============================================================

    @Override
    @Transactional(readOnly = true)
    public List<StudentAssessmentStudentResponse>
    getBatchStudentsForAssessment(
            Long batchId,
            Integer assessmentWeek
    ) {

        if (batchId == null) {

            throw new IllegalArgumentException(
                    "Batch id is required"
            );
        }

        if (assessmentWeek == null) {

            throw new IllegalArgumentException(
                    "Assessment week is required"
            );
        }

        // Assessment week is supplied by the configured curriculum milestone.
        // Do not hardcode a fixed list of assessment weeks here.

        /*
         * Make sure batch exists.
         */
        Batch batch =
                batchRepository
                        .findById(batchId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Batch not found: "
                                                + batchId
                                )
                        );

        /*
         * Reuse existing StudentBatch relationship.
         *
         * We do NOT create another student-batch logic.
         */
        List<StudentBatch> studentBatches =
                studentBatchRepository
                        .findByBatch(batch);

        List<StudentAssessmentStudentResponse>
                responses =
                new ArrayList<>();

        for (StudentBatch studentBatch
                : studentBatches) {

            StudentApplication studentApplication =
                    studentBatch
                            .getStudentApplication();

            if (studentApplication == null) {
                continue;
            }

            /*
             * Correct relationship:
             *
             * StudentApplication
             *       ↓
             * Person
             *       ↓
             * personId
             */
            if (studentApplication.getPerson() == null) {
                continue;
            }

            Long studentPersonId =
                    studentApplication
                            .getPerson()
                            .getPersonId();

            if (studentPersonId == null) {
                continue;
            }

            /*
             * Student full name.
             */
            String firstName =
                    studentApplication
                            .getPerson()
                            .getFirstName();

            String lastName =
                    studentApplication
                            .getPerson()
                            .getLastName();

            StringBuilder name =
                    new StringBuilder();

            if (firstName != null &&
                    !firstName.trim().isEmpty()) {

                name.append(
                        firstName.trim()
                );
            }

            if (lastName != null &&
                    !lastName.trim().isEmpty()) {

                if (!name.isEmpty()) {
                    name.append(" ");
                }

                name.append(
                        lastName.trim()
                );
            }

            String studentName =
                    name.isEmpty()
                            ? "N/A"
                            : name.toString();

            /*
             * This flag represents CLASS TRAINER
             * assessment completion.
             *
             * External Trainer assessment is separate
             * because evaluatorType is part of the
             * assessment identity.
             */
            StudentAssessment classAssessment =
                    assessmentRepository
                            .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                    batchId, studentPersonId, assessmentWeek, "CLASS_TRAINER"
                            )
                            .filter(a -> a.getStatus() == StudentAssessmentStatus.COMPLETED)
                            .orElse(null);

            StudentAssessment externalAssessment =
                    assessmentRepository
                            .findByBatchIdAndStudentPersonIdAndAssessmentWeekAndEvaluatorType(
                                    batchId, studentPersonId, assessmentWeek, "EXTERNAL_TRAINER"
                            )
                            .filter(a -> a.getStatus() == StudentAssessmentStatus.COMPLETED)
                            .orElse(null);

            StudentAssessmentResponse classResult =
                    classAssessment == null ? null : toResponse(classAssessment);
            StudentAssessmentResponse externalResult =
                    externalAssessment == null ? null : toResponse(externalAssessment);

            responses.add(
                    new StudentAssessmentStudentResponse(
                            studentPersonId,
                            studentName,
                            classAssessment != null,
                            externalAssessment != null,
                            classResult == null ? null : classResult.assessmentAverage(),
                            classResult == null ? null : classResult.assessmentPerformanceLevel(),
                            externalResult == null ? null : externalResult.assessmentAverage(),
                            externalResult == null ? null : externalResult.assessmentPerformanceLevel()
                    )
            );
        }

        /*
         * Sort students alphabetically.
         */
        responses.sort(
                Comparator.comparing(
                        StudentAssessmentStudentResponse
                                ::getStudentName,
                        String.CASE_INSENSITIVE_ORDER
                )
        );

        return responses;
    }
    // ============================================================
// START EXTERNAL TRAINER ASSESSMENT
// ============================================================

    // ============================================================
// START EXTERNAL TRAINER ASSESSMENT
// ============================================================

    @Override
    public StudentAssessmentResponse startExternalTrainerAssessment(
            Long meetingId,
            Long evaluatorPersonId
    ) {

        // ------------------------------------------------------------
        // 1. Validate input
        // ------------------------------------------------------------

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        if (evaluatorPersonId == null) {
            throw new IllegalArgumentException(
                    "Evaluator person id is required"
            );
        }


        // ------------------------------------------------------------
        // 2. Find meeting
        // ------------------------------------------------------------

        Meeting meeting =
                meetingRepository
                        .findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found: "
                                                + meetingId
                                )
                        );


        // ------------------------------------------------------------
        // 3. Make sure this is a batch assessment meeting
        // ------------------------------------------------------------

        if (meeting.getMeetingType()
                != MeetingType.BATCH_ASSESSMENT) {

            throw new IllegalArgumentException(
                    "This meeting is not a batch assessment"
            );
        }


        // ------------------------------------------------------------
        // 4. Make sure an External Trainer is assigned
        // ------------------------------------------------------------

        if (meeting.getParticipantPersonId() == null) {

            throw new IllegalArgumentException(
                    "No External Trainer is assigned to this assessment"
            );
        }


        // ------------------------------------------------------------
        // 5. Only assigned External Trainer can open/start
        // ------------------------------------------------------------

        if (!evaluatorPersonId.equals(
                meeting.getParticipantPersonId()
        )) {

            throw new IllegalArgumentException(
                    "Only the assigned External Trainer can start this assessment"
            );
        }


        // ------------------------------------------------------------
        // 6. Required meeting information
        // ------------------------------------------------------------

        if (meeting.getBatchId() == null) {

            throw new IllegalArgumentException(
                    "Batch id is missing from assessment meeting"
            );
        }

        if (meeting.getStudentPersonId() == null) {

            throw new IllegalArgumentException(
                    "Student person id is missing from assessment meeting"
            );
        }

        if (meeting.getAssessmentWeek() == null) {

            throw new IllegalArgumentException(
                    "Assessment week is missing from assessment meeting"
            );
        }

        if (meeting.getScheduledAt() == null) {

            throw new IllegalArgumentException(
                    "Assessment scheduled time is not configured"
            );
        }


        // ------------------------------------------------------------
        // 7. If already IN_PROGRESS
        //
        // The assessment has already been started.
        // Return the existing assessment instead of
        // creating another one.
        //
        // No 15-minute validation is required here because
        // the assessment has already legitimately started.
        // ------------------------------------------------------------

        if (meeting.getStatus()
                == MeetingStatus.IN_PROGRESS) {

            /*
             * The meeting is already started. Return the existing
             * assessment, or recreate it if the assessment header is
             * missing. This keeps the External Trainer able to reopen
             * an in-progress assessment after a page refresh.
             */
            return getOrCreateAssessment(
                    meeting.getBatchId(),
                    meeting.getStudentPersonId(),
                    meeting.getAssessmentWeek(),
                    "EXTERNAL_TRAINER",
                    evaluatorPersonId
            );
        }


        // ------------------------------------------------------------
        // 8. New assessment must be ACCEPTED
        // ------------------------------------------------------------

        if (meeting.getStatus()
                != MeetingStatus.ACCEPTED) {

            throw new IllegalArgumentException(
                    "Assessment must be accepted before it can be started"
            );
        }


        // ------------------------------------------------------------
        // 9. Check 15-minute start window
        //
        // Example:
        //
        // Scheduled = 10:00 AM
        //
        // Start allowed = 9:45 AM
        //
        // Before 9:45 -> reject
        // 9:45 onwards -> allow
        // ------------------------------------------------------------

        LocalDateTime now =
                UtcDateTime.now();

        LocalDateTime startWindow =
                meeting.getScheduledAt()
                        .minusMinutes(15);

        if (now.isBefore(startWindow)) {

            throw new IllegalArgumentException(
                    "Assessment can only be started "
                            + "15 minutes before the scheduled time"
            );
        }


        // ------------------------------------------------------------
        // 10. Create / get External Trainer assessment
        // ------------------------------------------------------------

        StudentAssessmentResponse assessment =
                getOrCreateAssessment(
                        meeting.getBatchId(),
                        meeting.getStudentPersonId(),
                        meeting.getAssessmentWeek(),
                        "EXTERNAL_TRAINER",
                        evaluatorPersonId
                );


        // ------------------------------------------------------------
        // 11. Mark meeting as IN_PROGRESS
        // ------------------------------------------------------------

        meeting.setStatus(
                MeetingStatus.IN_PROGRESS
        );

        meeting.setStartedAt(now);

        meetingRepository.save(meeting);


        // ------------------------------------------------------------
        // 12. Return assessment
        // ------------------------------------------------------------

        return assessment;
    }

    private void completeAssessmentMeeting(
            StudentAssessment assessment
    ) {

        List<Meeting> meetings =
                meetingRepository
                        .findByStudentPersonIdAndMeetingTypeOrderByScheduledAtAsc(
                                assessment.getStudentPersonId(),
                                MeetingType.BATCH_ASSESSMENT
                        );

        for (Meeting meeting : meetings) {

            if (!assessment.getBatchId().equals(
                    meeting.getBatchId()
            )) {
                continue;
            }

            if (!assessment.getAssessmentWeek().equals(
                    meeting.getAssessmentWeek()
            )) {
                continue;
            }

            if (meeting.getParticipantPersonId() == null ||
                    !meeting.getParticipantPersonId().equals(
                            assessment.getEvaluatorPersonId()
                    )) {
                continue;
            }

            if (meeting.getStatus()
                    == MeetingStatus.IN_PROGRESS) {

                meeting.setStatus(
                        MeetingStatus.COMPLETED
                );

                meeting.setCompletedAt(
                        UtcDateTime.now()
                );

                meetingRepository.save(meeting);

                break;
            }
        }
    }
}