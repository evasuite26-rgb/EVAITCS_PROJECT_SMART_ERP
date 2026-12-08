package com.lms_erp.student.service.impl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.*;
import com.lms_erp.student.entity.*;
import com.lms_erp.student.enums.CommunicationParameter;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.enums.MeetingType;
import com.lms_erp.student.enums.ScreeningSessionStatus;
import com.lms_erp.student.enums.ScreeningRemarkStatus;
import com.lms_erp.student.enums.ScreeningStage;
import com.lms_erp.student.enums.TechnicalArea;
import com.lms_erp.student.enums.TechnicalDifficulty;
import com.lms_erp.student.enums.TechnicalRating;
import com.lms_erp.student.repository.*;
import com.lms_erp.student.service.ScreeningService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ScreeningServiceImpl implements ScreeningService {

    private final ScreeningSessionRepository screeningSessionRepository;
    private final TechnicalQuestionRepository technicalQuestionRepository;
    private final TechnicalQuestionRatingRepository technicalQuestionRatingRepository;
    private final MeetingRepository meetingRepository;
    private final CurrentUserService currentUserService;
    private final StudentApplicationRepository studentApplicationRepository;
    private final NotificationService notificationService;
    private final ScreeningParameterRatingRepository screeningParameterRatingRepository;
    private final PersonRepository personRepository;
    // Added by Srishti Nigam - 3-12-26 - Stores the internal Counsellor / Team Lead remark.
    private final ScreeningRemarkRepository screeningRemarkRepository;
    // Added by Srishti Nigam | 03-Dec-2026 - Sends approval tasks to Admin and Team Lead reviewers.
    private final EmployeeRepository employeeRepository;

    private static final List<TechnicalArea> AREAS = List.of(
            TechnicalArea.FRONTEND,
            TechnicalArea.JAVA,
            TechnicalArea.SPRING,
            TechnicalArea.AWS
    );

    private static final int MAX_QUESTIONS_PER_AREA = 5;

    private static final int ASSESSMENT_DURATION_MINUTES = 30;

    @Override
    public TechnicalAssessmentResponse startTechnicalScreening(
            Long personId,
            Long meetingId
    ) {
        Meeting meeting =
                validateTechnicalMeetingParticipant(
                        personId,
                        meetingId
                );

        ScreeningSession session =
                screeningSessionRepository
                        .findByMeetingId(meetingId)
                        .orElseGet(
                                () -> createSession(meeting)
                        );

        if (session.getStatus()
                == ScreeningSessionStatus.COMPLETED) {

            return buildAssessmentResponse(
                    session,
                    meeting
            );
        }

        TechnicalQuestionRating current =
                getLastRating(
                        session.getScreeningSessionId()
                );

        if (current == null) {
            createFirstQuestion(session);
        }

        return buildAssessmentResponse(
                session,
                meeting
        );
    }

    @Override
    @Transactional(readOnly = true)
    public TechnicalQuestionResponse getCurrentQuestion(
            Long personId,
            Long meetingId
    ) {
        Meeting meeting =
                validateActiveTechnicalMeeting(
                        personId,
                        meetingId
                );

        validateAssessmentTime(meeting);

        ScreeningSession session =
                getInProgressSession(
                        meeting.getMeetingId()
                );

        TechnicalQuestionRating current =
                getLastRating(
                        session.getScreeningSessionId()
                );

        if (current == null) {
            throw new IllegalStateException(
                    "No technical question is available"
            );
        }

        if (current.getRating() != null) {
            throw new IllegalStateException(
                    "Current technical question has already been rated"
            );
        }

        return toQuestionResponse(current);
    }

    @Override
    public TechnicalAssessmentResponse saveTechnicalRating(
            Long personId,
            Long meetingId,
            TechnicalRatingRequest request
    ) {
        if (request == null
                || request.questionOrder() == null
                || request.rating() == null) {

            throw new IllegalArgumentException(
                    "Question order and rating are required"
            );
        }

        // Added by Srishti Nigam - 2-12-26 - Technical questions accept only Yes (EXCELLENT) or No (POOR).
        if (request.rating() != TechnicalRating.EXCELLENT
                && request.rating() != TechnicalRating.POOR) {

            throw new IllegalArgumentException(
                    "Rating must be Yes or No"
            );
        }

        Meeting meeting =
                validateActiveTechnicalMeeting(
                        personId,
                        meetingId
                );

        validateAssessmentTime(meeting);

        ScreeningSession session =
                getInProgressSession(
                        meeting.getMeetingId()
                );

        TechnicalQuestionRating current =
                technicalQuestionRatingRepository
                        .findByScreeningSessionIdAndQuestionOrder(
                                session.getScreeningSessionId(),
                                request.questionOrder()
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Technical question not found"
                                )
                        );

        TechnicalQuestionRating latest =
                getLastRating(
                        session.getScreeningSessionId()
                );

        if (latest == null
                || !latest.getQuestionOrder()
                .equals(request.questionOrder())) {

            throw new IllegalStateException(
                    "This is not the current technical question"
            );
        }

        if (current.getRating() != null) {
            throw new IllegalStateException(
                    "This technical question has already been rated"
            );
        }

        current.setRating(
                request.rating()
        );

        technicalQuestionRatingRepository.save(
                current
        );

        advanceFromRatedQuestion(
                session,
                current
        );

        return buildAssessmentResponse(
                session,
                meeting
        );
    }

    @Override
    public TechnicalAssessmentResponse submitTechnicalScreening(
            Long personId,
            Long meetingId
    ) {
        Meeting meeting =
                validateTechnicalMeetingParticipant(
                        personId,
                        meetingId
                );

        ScreeningSession session =
                screeningSessionRepository
                        .findByMeetingId(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Technical assessment session not found"
                                )
                        );

        if (session.getStatus()
                == ScreeningSessionStatus.COMPLETED) {

            return buildAssessmentResponse(
                    session,
                    meeting
            );
        }

        if (meeting.getStatus()
                != MeetingStatus.IN_PROGRESS) {

            throw new IllegalStateException(
                    "This technical assessment is not active"
            );
        }

        validateAssessmentTime(meeting);

        List<TechnicalQuestionRating> ratings =
                technicalQuestionRatingRepository
                        .findByScreeningSessionIdOrderByQuestionOrderAsc(
                                session.getScreeningSessionId()
                        );

        if (ratings.isEmpty()) {
            throw new IllegalStateException(
                    "No technical questions have been answered"
            );
        }

        boolean unansweredExists =
                ratings.stream()
                        .anyMatch(
                                rating ->
                                        rating.getRating() == null
                        );

        if (unansweredExists) {
            throw new IllegalStateException(
                    "All technical questions must be rated before submitting"
            );
        }

        if (!allAreasCompleted(ratings)) {
            throw new IllegalStateException(
                    "All technical areas must be completed before submitting"
            );
        }

        session.setStatus(
                ScreeningSessionStatus.COMPLETED
        );

        screeningSessionRepository.save(session);

        meeting.setStatus(
                MeetingStatus.COMPLETED
        );

        meeting.setCompletedAt(
                UtcDateTime.now()
        );

        meetingRepository.save(meeting);

        // Assessment is submitted -> the ITA's "Meeting Scheduled" / reminder
        // notice and the counsellor's copy are no longer pending.
        notificationService.resolveScreeningMeetingNotifications(
                meeting.getStudentPersonId(),
                meeting.getParticipantPersonId(),
                meeting.getCounselorPersonId()
        );
        notifyCounsellorTechnicalAssessmentCompleted(meeting);

        return buildAssessmentResponse(
                session,
                meeting
        );
    }

    @Override
    @Transactional(readOnly = true)
    public TechnicalAssessmentResponse getTechnicalAssessment(
            Long personId,
            Long meetingId
    ) {
        Meeting meeting =
                validateTechnicalAssessmentAccess(
                        personId,
                        meetingId
                );

        ScreeningSession session =
                screeningSessionRepository
                        .findByMeetingId(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Technical assessment session not found"
                                )
                        );

        // Added by Srishti Nigam | 04-Dec-2026 - PC -> own only, Counsellor -> own only, Team Lead and Admin -> both.
        // Communication feedback visibility:
        //  - Project Coordinator -> only his own feedback
        //  - Counsellor          -> only his own feedback
        //  - Counsellor Team Lead and Admin -> both feedbacks
        //  - Technical question ratings -> Project Coordinator, Admin
        TechnicalAssessmentResponse full =
                buildAssessmentResponse(
                        session,
                        meeting
                );

        boolean admin =
                currentUserService.hasAdminAccess();

        boolean projectCoordinator =
                personId.equals(
                        meeting.getParticipantPersonId()
                );

        boolean teamLead =
                currentUserService.isCounsellorTeamLead();

        // Plain counsellor = assigned counsellor of this meeting who is not acting as Team Lead.
        boolean counsellor =
                personId.equals(
                        meeting.getCounselorPersonId()
                )
                        && !teamLead;

        boolean showProjectCoordinatorFeedback =
                admin || teamLead || projectCoordinator;

        boolean showCounsellorFeedback =
                admin || teamLead || counsellor;

        boolean showQuestionReviews =
                admin || projectCoordinator;

        return new TechnicalAssessmentResponse(
                full.screeningSessionId(),
                full.meetingId(),
                full.personId(),
                full.studentName(),
                full.status(),
                full.totalQuestions(),
                full.answeredQuestions(),
                full.technicalLevelAverage(),
                full.overallRating(),
                full.result(),
                full.allAreasCompleted(),
                full.completedAt(),
                full.currentQuestion(),
                full.areaResults(),
                showQuestionReviews
                        ? full.questionReviews()
                        : java.util.List.of(),
                showProjectCoordinatorFeedback
                        ? full.trainerCommunicationAssessment()
                        : null,
                showCounsellorFeedback
                        ? full.counsellorCommunicationAssessment()
                        : null
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CommunicationAssessmentResponse getCommunicationAssessment(
            Long personId,
            Long meetingId
    ) {
        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        Meeting meeting =
                meetingRepository
                        .findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        validateCommunicationReviewer(
                personId,
                meeting
        );

        // Added by Srishti Nigam - 3-12-26 - Project Coordinator feedback is private:
        // the counsellor / team lead cannot read it from this endpoint, only the
        // Project Coordinator who wrote it (or Admin) can.
        if (meeting.getMeetingType() == MeetingType.TECHNICAL_SCREEN
                && !personId.equals(meeting.getParticipantPersonId())
                && !currentUserService.hasAdminAccess()) {
            throw new IllegalArgumentException(
                    "You are not authorized to view the Project Coordinator feedback"
            );
        }

        ScreeningSession session =
                screeningSessionRepository
                        .findByMeetingId(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Screening session not found"
                                )
                        );

        ScreeningStage stage =
                resolveCommunicationStage(
                        meeting
                );

        List<ScreeningParameterRating> ratings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                stage
                        );

        return buildCommunicationAssessmentResponse(
                meeting,
                session,
                stage,
                ratings
        );
    }

    @Override
    public CommunicationAssessmentResponse submitCommunicationAssessment(
            Long personId,
            Long meetingId,
            CommunicationAssessmentRequest request
    ) {
        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        if (request == null
                || request.getRatings() == null) {
            throw new IllegalArgumentException(
                    "Communication assessment ratings are required"
            );
        }

        if (request.getFeedback() == null
                || request.getFeedback().trim().isBlank()) {

            throw new IllegalArgumentException(
                    "Feedback is required"
            );
        }

        Meeting meeting =
                meetingRepository
                        .findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        validateCommunicationReviewer(
                personId,
                meeting
        );

        ScreeningSession session =
                screeningSessionRepository
                        .findByMeetingId(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Screening session not found"
                                )
                        );

        // Correction 9: Meeting type base validation
        if (meeting.getMeetingType() == MeetingType.TECHNICAL_SCREEN) {

            if (session.getStatus()
                    != ScreeningSessionStatus.COMPLETED) {

                throw new IllegalStateException(
                        "Technical assessment must be completed before communication assessment"
                );
            }

        } else if (meeting.getMeetingType() == MeetingType.FINAL_REVIEW) {

            if (meeting.getStatus() != MeetingStatus.IN_PROGRESS) {
                throw new IllegalStateException(
                        "Final review meeting must be in progress"
                );
            }

            if (session.getStatus()
                    != ScreeningSessionStatus.IN_PROGRESS) {

                throw new IllegalStateException(
                        "Final review communication assessment is not active"
                );
            }
        }

        ScreeningStage stage =
                resolveCommunicationStage(
                        meeting
                );

        validateAllCommunicationParameters(
                request.getRatings()
        );

        List<ScreeningParameterRating> existingRatings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                stage
                        );

        if (!existingRatings.isEmpty()) {
            throw new IllegalStateException(
                    "Communication assessment has already been submitted"
            );
        }

        for (CommunicationParameter parameter :
                CommunicationParameter.values()) {

            TechnicalRating rating =
                    request.getRatings()
                            .get(parameter.name());

            ScreeningParameterRating entity =
                    new ScreeningParameterRating();

            entity.setScreeningSessionId(
                    session.getScreeningSessionId()
            );
            entity.setDayZeroAssessmentId(null);

            entity.setStage(stage);

            entity.setParameterCode(
                    parameter
            );

            entity.setAssessorPersonId(
                    personId
            );

            entity.setRating(
                    rating
            );

            screeningParameterRatingRepository.save(
                    entity
            );
        }

        // Added by Shweta - 2026-11-30
// Communication assessment submission completes the assessment session,
// but the Final Review meeting remains IN_PROGRESS until enrollment succeeds.

        session.setFeedback(
                request.getFeedback().trim()
        );

        session.setStatus(
                ScreeningSessionStatus.COMPLETED
        );

        screeningSessionRepository.save(session);


        return buildCommunicationAssessmentResponse(
                meeting,
                session,
                stage,
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                stage
                        )
        );
    }

    private Optional<ScreeningSession> findStandaloneCommunicationSession(
            Long studentPersonId
    ) {
        return screeningSessionRepository
                .findFirstByPersonIdAndMeetingIdIsNullOrderByScreeningSessionIdDesc(
                        studentPersonId
                );
    }

    private ScreeningSession createStandaloneCommunicationSession(
            Long studentPersonId
    ) {
        ScreeningSession session =
                new ScreeningSession();

        session.setMeetingId(null);
        session.setPersonId(studentPersonId);
        session.setStatus(
                ScreeningSessionStatus.IN_PROGRESS
        );

        return screeningSessionRepository.save(session);
    }

    // Correction 14: Access validation for Counsellor
    private StudentApplication validateCounsellorCommunicationAccess(
            Long personId,
            Long studentPersonId
    ) {
        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonId(studentPersonId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Student application not found"
                                )
                        );

        Employee counsellor =
                application.getCounselor();

        if (counsellor == null
                || !personId.equals(counsellor.getPersonId())) {

            throw new IllegalArgumentException(
                    "Only the assigned counsellor can complete the communication assessment"
            );
        }

        return application;
    }

    // Correction 15: Implementation for getCounsellorCommunicationAssessment
    @Override
    @Transactional(readOnly = true)
    public CommunicationAssessmentResponse getCounsellorCommunicationAssessment(
            Long personId,
            Long studentPersonId
    ) {
        // Counsellor feedback is visible to the assigned Counsellor and Admin only.
        // Team Lead and Project Coordinator are rejected by the check below.
        if (!currentUserService.hasAdminAccess()) {
            validateCounsellorCommunicationAccess(
                    personId,
                    studentPersonId
            );
        }

        ScreeningSession session =
                findStandaloneCommunicationSession(
                        studentPersonId
                ).orElse(null);

        if (session == null) {
            return new CommunicationAssessmentResponse(
                    null,
                    null,
                    ScreeningStage.COMMUNICATION_REVIEW,
                    false,
                    new java.util.EnumMap<>(
                            CommunicationParameter.class
                    ),
                    null
            );
        }

        List<ScreeningParameterRating> ratings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                ScreeningStage.COMMUNICATION_REVIEW
                        );

        return buildCommunicationAssessmentResponse(
                null,
                session,
                ScreeningStage.COMMUNICATION_REVIEW,
                ratings
        );
    }

    // Correction 16: Implementation for submitCounsellorCommunicationAssessment
    @Override
    public CommunicationAssessmentResponse submitCounsellorCommunicationAssessment(
            Long personId,
            Long studentPersonId,
            CommunicationAssessmentRequest request
    ) {
        validateCounsellorCommunicationAccess(
                personId,
                studentPersonId
        );

        if (request == null
                || request.getRatings() == null) {

            throw new IllegalArgumentException(
                    "Communication assessment ratings are required"
            );
        }

        if (request.getFeedback() == null
                || request.getFeedback().trim().isBlank()) {

            throw new IllegalArgumentException(
                    "Feedback is required"
            );
        }

        validateAllCommunicationParameters(
                request.getRatings()
        );

        ScreeningSession session =
                findStandaloneCommunicationSession(
                        studentPersonId
                ).orElseGet(() ->
                        createStandaloneCommunicationSession(
                                studentPersonId
                        )
                );

        Meeting meeting = null;

        List<ScreeningParameterRating> existingRatings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                ScreeningStage.COMMUNICATION_REVIEW
                        );

        if (!existingRatings.isEmpty()) {
            throw new IllegalStateException(
                    "Communication assessment has already been submitted"
            );
        }

        for (CommunicationParameter parameter :
                CommunicationParameter.values()) {

            ScreeningParameterRating entity =
                    new ScreeningParameterRating();

            entity.setScreeningSessionId(
                    session.getScreeningSessionId()
            );
            entity.setDayZeroAssessmentId(null);

            entity.setStage(
                    ScreeningStage.COMMUNICATION_REVIEW
            );

            entity.setParameterCode(
                    parameter
            );

            entity.setAssessorPersonId(
                    personId
            );

            entity.setRating(
                    request.getRatings()
                            .get(parameter.name())
            );

            screeningParameterRatingRepository.save(entity);
        }

        session.setFeedback(
                request.getFeedback().trim()
        );

        session.setStatus(
                ScreeningSessionStatus.COMPLETED
        );

        screeningSessionRepository.save(session);

        return buildCommunicationAssessmentResponse(
                meeting,
                session,
                ScreeningStage.COMMUNICATION_REVIEW,
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                ScreeningStage.COMMUNICATION_REVIEW
                        )
        );
    }

    private Meeting validateTechnicalMeetingParticipant(
            Long personId,
            Long meetingId
    ) {
        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        Meeting meeting =
                meetingRepository
                        .findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        if (!personId.equals(
                meeting.getParticipantPersonId()
        )) {
            throw new IllegalArgumentException(
                    "Only the meeting participant can access this technical assessment"
            );
        }

        if (meeting.getMeetingType()
                != MeetingType.TECHNICAL_SCREEN) {

            throw new IllegalArgumentException(
                    "This meeting is not a technical screening meeting"
            );
        }

        if (meeting.getStatus() != MeetingStatus.IN_PROGRESS
                && meeting.getStatus() != MeetingStatus.COMPLETED) {

            throw new IllegalArgumentException(
                    "Technical assessment is not available"
            );
        }

        return meeting;
    }

    private Meeting validateActiveTechnicalMeeting(
            Long personId,
            Long meetingId
    ) {
        Meeting meeting =
                validateTechnicalMeetingParticipant(
                        personId,
                        meetingId
                );

        if (meeting.getStatus()
                != MeetingStatus.IN_PROGRESS) {

            throw new IllegalStateException(
                    "This technical assessment has already been submitted"
            );
        }

        return meeting;
    }

    private void validateAssessmentTime(
            Meeting meeting
    ) {
        if (meeting.getStartedAt() == null) {
            throw new IllegalStateException(
                    "Meeting start time is not available"
            );
        }

        LocalDateTime deadline =
                meeting.getStartedAt()
                        .plusMinutes(
                                ASSESSMENT_DURATION_MINUTES
                        );

        if (UtcDateTime.now().isAfter(deadline)) {
            throw new IllegalStateException(
                    "The 30-minute technical assessment time has expired"
            );
        }
    }

    // Correction 18: Changed participantPersonId to studentPersonId
    private ScreeningSession createSession(
            Meeting meeting
    ) {
        ScreeningSession session =
                new ScreeningSession();

        session.setMeetingId(
                meeting.getMeetingId()
        );

        session.setPersonId(
                meeting.getStudentPersonId()
        );

        session.setStatus(
                ScreeningSessionStatus.IN_PROGRESS
        );

        return screeningSessionRepository.save(
                session
        );
    }

    private void createFirstQuestion(
            ScreeningSession session
    ) {
        TechnicalQuestion question =
                getRandomQuestion(
                        TechnicalArea.FRONTEND,
                        TechnicalDifficulty.EASY,
                        Set.of()
                );

        saveQuestion(
                session,
                question,
                1
        );
    }

    private void advanceFromRatedQuestion(
            ScreeningSession session,
            TechnicalQuestionRating current
    ) {
        TechnicalArea currentArea =
                parseArea(
                        current.getAreaSnapshot()
                );

        TechnicalDifficulty currentDifficulty =
                parseDifficulty(
                        current.getDifficultySnapshot()
                );

        List<TechnicalQuestionRating> allAsked =
                technicalQuestionRatingRepository
                        .findByScreeningSessionIdOrderByQuestionOrderAsc(
                                session.getScreeningSessionId()
                        );

        long currentAreaQuestionsCount =
                allAsked.stream()
                        .filter(
                                rating ->
                                        parseArea(
                                                rating.getAreaSnapshot()
                                        ) == currentArea
                        )
                        .count();

        boolean areaDone =
                isAreaComplete(
                        currentArea,
                        currentDifficulty,
                        current.getRating()
                )
                        || currentAreaQuestionsCount
                        >= MAX_QUESTIONS_PER_AREA;

        if (areaDone) {

            TechnicalArea nextArea =
                    nextArea(currentArea);

            if (nextArea == null) {
                screeningSessionRepository.save(session);
                return;
            }

            Set<Long> askedQuestionIds =
                    allAsked.stream()
                            .map(
                                    TechnicalQuestionRating::getQuestionId
                            )
                            .collect(Collectors.toSet());

            TechnicalQuestion nextQuestion =
                    getRandomQuestion(
                            nextArea,
                            TechnicalDifficulty.EASY,
                            askedQuestionIds
                    );

            saveQuestion(
                    session,
                    nextQuestion,
                    current.getQuestionOrder() + 1
            );

            return;
        }

        TechnicalDifficulty nextDifficulty =
                determineNextDifficulty(
                        current.getRating(),
                        currentDifficulty
                );

        Set<Long> askedQuestionIds =
                allAsked.stream()
                        .map(
                                TechnicalQuestionRating::getQuestionId
                        )
                        .collect(Collectors.toSet());

        TechnicalQuestion nextQuestion =
                getRandomQuestion(
                        currentArea,
                        nextDifficulty,
                        askedQuestionIds
                );

        saveQuestion(
                session,
                nextQuestion,
                current.getQuestionOrder() + 1
        );
    }

    private boolean isAreaComplete(
            TechnicalArea area,
            TechnicalDifficulty difficulty,
            TechnicalRating rating
    ) {
        if (rating == TechnicalRating.POOR) {
            return true;
        }

        return difficulty == TechnicalDifficulty.HARD
                && (
                rating == TechnicalRating.GOOD
                        || rating == TechnicalRating.EXCELLENT
        );
    }

    private TechnicalDifficulty determineNextDifficulty(
            TechnicalRating rating,
            TechnicalDifficulty currentDifficulty
    ) {
        if (rating == null) {
            throw new IllegalStateException(
                    "Current question has no rating"
            );
        }

        return switch (rating) {
            case EXCELLENT, GOOD ->
                    harderDifficulty(
                            currentDifficulty
                    );

            case FAIR ->
                    currentDifficulty;

            case POOR ->
                    TechnicalDifficulty.EASY;
        };
    }

    private TechnicalDifficulty harderDifficulty(
            TechnicalDifficulty difficulty
    ) {
        return switch (difficulty) {
            case EASY ->
                    TechnicalDifficulty.MEDIUM;

            case MEDIUM ->
                    TechnicalDifficulty.HARD;

            case HARD ->
                    TechnicalDifficulty.HARD;
        };
    }

    private TechnicalArea nextArea(
            TechnicalArea current
    ) {
        int index =
                AREAS.indexOf(current);

        if (index < 0
                || index == AREAS.size() - 1) {

            return null;
        }

        return AREAS.get(index + 1);
    }

    private TechnicalQuestion getRandomQuestion(
            TechnicalArea area,
            TechnicalDifficulty difficulty,
            Set<Long> excludedQuestionIds
    ) {
        List<TechnicalQuestion> questions =
                technicalQuestionRepository
                        .findByAreaAndDifficultyAndActiveTrue(
                                area,
                                difficulty
                        );

        if (questions.isEmpty()) {
            throw new IllegalStateException(
                    "No active technical questions available for "
                            + area
                            + " / "
                            + difficulty
            );
        }

        List<TechnicalQuestion> available =
                questions.stream()
                        .filter(
                                question ->
                                        !excludedQuestionIds.contains(
                                                question.getQuestionId()
                                        )
                        )
                        .toList();

        if (available.isEmpty()) {
            available = questions;
        }

        return available.get(
                (int) (
                        Math.random()
                                * available.size()
                )
        );
    }

    private TechnicalQuestionRating saveQuestion(
            ScreeningSession session,
            TechnicalQuestion question,
            int questionOrder
    ) {
        TechnicalQuestionRating rating =
                new TechnicalQuestionRating();

        rating.setScreeningSessionId(
                session.getScreeningSessionId()
        );

        rating.setQuestionId(
                question.getQuestionId()
        );

        rating.setQuestionTextSnapshot(
                question.getQuestionText()
        );

        rating.setAreaSnapshot(
                question.getArea().name()
        );

        rating.setThreadSnapshot(
                question.getThread()
        );

        rating.setDifficultySnapshot(
                question.getDifficulty().name()
        );

        rating.setQuestionOrder(
                questionOrder
        );

        rating.setRating(null);

        return technicalQuestionRatingRepository.save(
                rating
        );
    }

    private TechnicalQuestionRating getLastRating(
            Long sessionId
    ) {
        List<TechnicalQuestionRating> ratings =
                technicalQuestionRatingRepository
                        .findByScreeningSessionIdOrderByQuestionOrderAsc(
                                sessionId
                        );

        if (ratings.isEmpty()) {
            return null;
        }

        return ratings.get(
                ratings.size() - 1
        );
    }

    private ScreeningSession getInProgressSession(
            Long meetingId
    ) {
        ScreeningSession session =
                screeningSessionRepository
                        .findByMeetingId(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Technical screening session not found"
                                )
                        );

        if (session.getStatus()
                != ScreeningSessionStatus.IN_PROGRESS) {

            throw new IllegalStateException(
                    "Technical assessment has already been submitted"
            );
        }

        return session;
    }

    private TechnicalQuestionResponse toQuestionResponse(
            TechnicalQuestionRating rating
    ) {
        return new TechnicalQuestionResponse(
                rating.getScreeningSessionId(),
                rating.getQuestionOrder(),
                parseArea(
                        rating.getAreaSnapshot()
                ),
                rating.getThreadSnapshot(),
                parseDifficulty(
                        rating.getDifficultySnapshot()
                ),
                rating.getQuestionTextSnapshot()
        );
    }

    private TechnicalArea parseArea(
            String value
    ) {
        if (value == null
                || value.isBlank()) {

            throw new IllegalStateException(
                    "Technical area is missing"
            );
        }

        try {
            return TechnicalArea.valueOf(
                    value.trim().toUpperCase()
            );
        } catch (IllegalArgumentException exception) {
            throw new IllegalStateException(
                    "Invalid technical area: "
                            + value
            );
        }
    }

    private TechnicalDifficulty parseDifficulty(
            String value
    ) {
        if (value == null
                || value.isBlank()) {

            throw new IllegalStateException(
                    "Technical difficulty is missing"
            );
        }

        try {
            return TechnicalDifficulty.valueOf(
                    value.trim().toUpperCase()
            );
        } catch (IllegalArgumentException exception) {
            throw new IllegalStateException(
                    "Invalid technical difficulty: "
                            + value
            );
        }
    }

    private boolean allAreasCompleted(
            List<TechnicalQuestionRating> ratings
    ) {
        return AREAS.stream()
                .allMatch(
                        area ->
                                isAreaCompletedFromHistory(
                                        area,
                                        ratings
                                )
                );
    }

    private boolean isAreaCompletedFromHistory(
            TechnicalArea area,
            List<TechnicalQuestionRating> ratings
    ) {
        List<TechnicalQuestionRating> areaRatings =
                ratings.stream()
                        .filter(
                                rating ->
                                        parseArea(
                                                rating.getAreaSnapshot()
                                        ) == area
                        )
                        .toList();

        if (areaRatings.isEmpty()) {
            return false;
        }

        if (areaRatings.size()
                >= MAX_QUESTIONS_PER_AREA) {

            return true;
        }

        TechnicalQuestionRating last =
                areaRatings.get(
                        areaRatings.size() - 1
                );

        TechnicalRating rating =
                last.getRating();

        TechnicalDifficulty difficulty =
                parseDifficulty(
                        last.getDifficultySnapshot()
                );

        return rating == TechnicalRating.POOR
                || (
                difficulty == TechnicalDifficulty.HARD
                        && (
                        rating == TechnicalRating.GOOD
                                || rating == TechnicalRating.EXCELLENT
                )
        );
    }

    private TechnicalAssessmentResponse buildAssessmentResponse(
            ScreeningSession session,
            Meeting meeting
    ) {
        List<TechnicalQuestionRating> ratings =
                technicalQuestionRatingRepository
                        .findByScreeningSessionIdOrderByQuestionOrderAsc(
                                session.getScreeningSessionId()
                        );

        int answered =
                (int) ratings.stream()
                        .filter(
                                rating ->
                                        rating.getRating() != null
                        )
                        .count();

        boolean allAreasCompleted =
                allAreasCompleted(ratings);

        Double technicalLevelAverage =
                allAreasCompleted
                        ? calculateTechnicalLevelAverage(
                        ratings
                )
                        : null;

        List<TechnicalAreaResultResponse> areaResults =
                buildAreaResults(ratings);

        Double overallRating =
                allAreasCompleted
                        ? areaResults.stream()
                        .filter(area -> area.averageRating() != null)
                        .mapToDouble(TechnicalAreaResultResponse::averageRating)
                        .average()
                        .orElse(0.0)
                        : null;

        String result =
                allAreasCompleted
                        ? calculateRatingResult(overallRating)
                        : null;

        TechnicalQuestionResponse currentQuestion =
                null;

        if (session.getStatus()
                == ScreeningSessionStatus.IN_PROGRESS
                && !ratings.isEmpty()) {

            TechnicalQuestionRating current =
                    ratings.get(
                            ratings.size() - 1
                    );

            if (current.getRating() == null) {
                currentQuestion =
                        toQuestionResponse(current);
            }
        }

        Person person =
                personRepository
                        .findById(meeting.getStudentPersonId())
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Student person not found"
                                )
                        );

        String studentName =
                (
                        person.getFirstName()
                                + " "
                                + person.getLastName()
                ).trim();

        CommunicationAssessmentResponse trainerCommunicationAssessment =
                buildTechnicalCommunicationAssessment(
                        meeting,
                        session
                );

        CommunicationAssessmentResponse counsellorCommunicationAssessment =
                buildCounsellorCommunicationAssessment(
                        meeting.getStudentPersonId()
                );
        return new TechnicalAssessmentResponse(
                session.getScreeningSessionId(),
                meeting.getMeetingId(),
                meeting.getStudentPersonId(),
                studentName,
                session.getStatus(),
                ratings.size(),
                answered,
                technicalLevelAverage,
                overallRating,
                result,
                allAreasCompleted,
                meeting.getCompletedAt(),
                currentQuestion,
                areaResults,
                buildQuestionReviews(ratings),
                trainerCommunicationAssessment,
                counsellorCommunicationAssessment
        );
    }

    private Double calculateTechnicalLevelAverage(
            List<TechnicalQuestionRating> ratings
    ) {
        double total = 0;

        for (TechnicalArea area : AREAS) {

            List<TechnicalQuestionRating> areaRatings =
                    ratings.stream()
                            .filter(
                                    item ->
                                            parseArea(
                                                    item.getAreaSnapshot()
                                            ) == area
                            )
                            .toList();

            TechnicalDifficulty reached =
                    highestReachedDifficulty(
                            areaRatings
                    );

            if (reached != null) {
                total += difficultyRank(reached);
            }
        }

        return total / AREAS.size();
    }

    private TechnicalDifficulty highestReachedDifficulty(
            List<TechnicalQuestionRating> ratings
    ) {
        return ratings.stream()
                .filter(
                        rating ->
                                rating.getRating()
                                        == TechnicalRating.GOOD
                                        || rating.getRating()
                                        == TechnicalRating.EXCELLENT
                )
                .map(
                        rating ->
                                parseDifficulty(
                                        rating.getDifficultySnapshot()
                                )
                )
                .max(
                        Comparator.comparingInt(
                                this::difficultyRank
                        )
                )
                .orElse(null);
    }

    private int difficultyRank(
            TechnicalDifficulty difficulty
    ) {
        return switch (difficulty) {
            case EASY -> 1;
            case MEDIUM -> 2;
            case HARD -> 3;
        };
    }

    // Added by Srishti Nigam - 2-12-26 - Score out of 10: 0-2 Poor, 3-4 Fair, 5-7 Good, 8-10 Excellent.
    private String calculateRatingResult(
            Double scoreOutOfTen
    ) {
        if (scoreOutOfTen == null) {
            return null;
        }

        long score = Math.round(scoreOutOfTen);

        if (score >= 8) {
            return "EXCELLENT";
        }

        if (score >= 5) {
            return "GOOD";
        }

        if (score >= 3) {
            return "FAIR";
        }

        return "POOR";
    }

    // Added by Srishti Nigam - 2-12-26 - Area score out of 10 = share of Yes answers (old GOOD/EXCELLENT count as Yes).
    private Double calculateAverageRating(
            List<TechnicalQuestionRating> ratings
    ) {
        List<TechnicalQuestionRating> answered = ratings.stream()
                .filter(rating -> rating.getRating() != null)
                .toList();

        if (answered.isEmpty()) {
            return null;
        }

        long yesCount = answered.stream()
                .filter(rating ->
                        rating.getRating() == TechnicalRating.EXCELLENT
                                || rating.getRating() == TechnicalRating.GOOD)
                .count();

        return Math.round(yesCount * 1000.0 / answered.size()) / 100.0;
    }

    private List<TechnicalAreaResultResponse> buildAreaResults(
            List<TechnicalQuestionRating> ratings
    ) {
        return AREAS.stream()
                .map(
                        area -> {

                            List<TechnicalQuestionRating> areaRatings =
                                    ratings.stream()
                                            .filter(
                                                    rating ->
                                                            parseArea(
                                                                    rating.getAreaSnapshot()
                                                            ) == area
                                            )
                                            .toList();

                            TechnicalDifficulty levelReached =
                                    highestReachedDifficulty(
                                            areaRatings
                                    );

                            String status =
                                    isAreaCompletedFromHistory(
                                            area,
                                            ratings
                                    )
                                            ? "COMPLETED"
                                            : "IN_PROGRESS";

                            int answeredQuestions =
                                    (int) areaRatings.stream()
                                            .filter(
                                                    rating ->
                                                            rating.getRating() != null
                                            )
                                            .count();

                            Double averageRating =
                                    calculateAverageRating(areaRatings);

                            String areaResult =
                                    calculateRatingResult(averageRating);

                            return new TechnicalAreaResultResponse(
                                    area,
                                    levelReached,
                                    status,
                                    answeredQuestions,
                                    averageRating,
                                    areaResult
                            );
                        }
                )
                .toList();
    }

    private List<TechnicalQuestionReviewResponse> buildQuestionReviews(
            List<TechnicalQuestionRating> ratings
    ) {
        return ratings.stream()
                .map(
                        rating ->
                                new TechnicalQuestionReviewResponse(
                                        rating.getQuestionOrder(),
                                        parseArea(
                                                rating.getAreaSnapshot()
                                        ),
                                        rating.getThreadSnapshot(),
                                        parseDifficulty(
                                                rating.getDifficultySnapshot()
                                        ),
                                        rating.getQuestionTextSnapshot(),
                                        rating.getRating()
                                )
                )
                .toList();
    }

    private void notifyCounsellorTechnicalAssessmentCompleted(Meeting meeting) {

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonId(meeting.getStudentPersonId())
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Student application not found"
                                )
                        );

        Employee counsellor =
                application.getCounselor();

        if (counsellor == null) {
            throw new IllegalStateException(
                    "Counsellor is not assigned to this application"
            );

        }

        // Added by Srishti Nigam - 3-12-26 - Notification now asks the assigned Counsellor / Team Lead to record a remark.
        notificationService.notifyEmployee(
                counsellor,
                application,
                null,
                "Technical Assessment Submitted - Remark Required",
                "The Project Coordinator has submitted the technical assessment. "
                        + "Please view the result, speak with the student and record your remark.",
                NotificationType.TECHNICAL_ASSESSMENT_COMPLETED
        );
    }

    // ============================================================
    // Added by Srishti Nigam | 03-Dec-2026 - COUNSELLOR REMARK + ADMIN / TEAM LEAD APPROVAL.
    // Project Coordinator submits assessment -> assigned Counsellor submits remark
    // -> Admin / Counsellor Team Lead approves or rejects -> Counsellor is notified.
    // ============================================================
    private Meeting validateRemarkMeeting(Long meetingId) {
        Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new IllegalArgumentException("Meeting not found"));
        if (meeting.getMeetingType() != MeetingType.TECHNICAL_SCREEN || meeting.getStatus() != MeetingStatus.COMPLETED) {
            throw new IllegalStateException("Remark workflow is available only after the Technical Assessment is submitted");
        }
        return meeting;
    }

    private Employee getAssignedRemarkOwner(Meeting meeting) {
        StudentApplication application = studentApplicationRepository.findByPersonPersonId(meeting.getStudentPersonId())
                .orElseThrow(() -> new IllegalArgumentException("Student application not found"));
        Employee owner = application.getCounselor();
        if (owner == null) throw new IllegalStateException("No Counsellor is assigned to this application");
        return owner;
    }

    private String resolveRemarkAuthorRole(Employee owner) {
        String roleName = owner.getDesignation() != null && owner.getDesignation().getRole() != null
                ? owner.getDesignation().getRole().getRoleName() : null;
        return "COUNSELLOR_TEAM_LEAD".equalsIgnoreCase(roleName) ? "TEAM_LEAD" : "COUNSELLOR";
    }

    @Override
    @Transactional(readOnly = true)
    public ScreeningRemarkResponse getRemark(Long personId, Long meetingId) {
        Meeting meeting = validateRemarkMeeting(meetingId);
        Employee owner = getAssignedRemarkOwner(meeting);
        ScreeningRemark remark = screeningRemarkRepository.findByMeetingId(meetingId).orElse(null);
        boolean assignedCounsellor = personId != null && personId.equals(owner.getPersonId());
        boolean reviewer = currentUserService.hasAdminAccess() || currentUserService.hasRole("COUNSELLOR_TEAM_LEAD");
        if (!assignedCounsellor && !reviewer) throw new IllegalArgumentException("You are not authorized to view this remark");
        if (remark == null) return new ScreeningRemarkResponse(meetingId, meeting.getStudentPersonId(), owner.getPersonId(), resolveRemarkAuthorRole(owner), null, false, assignedCounsellor, null, null, null, null, null, null);
        return toRemarkResponse(remark, assignedCounsellor && "PENDING".equals(remark.getApprovalStatus()), reviewer);
    }

    @Override
    public ScreeningRemarkResponse submitRemark(Long personId, Long meetingId, ScreeningRemarkRequest request) {
        Meeting meeting = validateRemarkMeeting(meetingId);
        Employee owner = getAssignedRemarkOwner(meeting);
        if (personId == null || !personId.equals(owner.getPersonId())) throw new IllegalArgumentException("Only the assigned Counsellor can submit this remark");
        if (request == null || request.remark() == null || request.remark().isBlank()) throw new IllegalArgumentException("Remark is required");
        if (screeningRemarkRepository.existsByMeetingId(meetingId)) throw new IllegalStateException("Remark has already been submitted");

        ScreeningRemark entity = new ScreeningRemark();
        entity.setMeetingId(meetingId);
        entity.setStudentPersonId(meeting.getStudentPersonId());
        entity.setAuthorPersonId(personId);
        entity.setAuthorRole(resolveRemarkAuthorRole(owner));
        entity.setRemark(request.remark().trim());
        entity.setApprovalStatus(ScreeningRemarkStatus.PENDING.name());
        ScreeningRemark saved = screeningRemarkRepository.save(entity);

        // Added by Srishti Nigam | 04-Dec-2026 - remove Counsellor's 'Remark Required' notification after remark submit.
        // Remark form is done -> the Counsellor's "Remark Required" notification must disappear.
        notificationService.resolveTechnicalAssessmentCompletedNotification(meeting.getStudentPersonId());

        StudentApplication application = studentApplicationRepository.findByPersonPersonId(meeting.getStudentPersonId()).orElseThrow();
        List<Employee> reviewers = new ArrayList<>(employeeRepository.findAllAdmins());
        reviewers.addAll(employeeRepository.findAllCounsellorTeamLeads());
        notificationService.notifyEmployees(reviewers.stream().filter(e -> !e.getPersonId().equals(personId)).distinct().toList(), application, null,
                "Technical Assessment Remark - Approval Required", "The assigned Counsellor has submitted a remark. Please review and approve or reject it.", NotificationType.TECHNICAL_REMARK_APPROVAL_REQUIRED);
        return toRemarkResponse(saved, false, false);
    }

    @Override
    public ScreeningRemarkResponse reviewRemark(Long personId, Long meetingId, ScreeningRemarkReviewRequest request) {
        if (!(currentUserService.hasAdminAccess() || currentUserService.hasRole("COUNSELLOR_TEAM_LEAD"))) {
            throw new IllegalArgumentException("Only Admin or Team Lead can review this remark");
        }
        if (request == null || request.decision() == null) throw new IllegalArgumentException("Decision is required");
        String decision = request.decision().trim().toUpperCase(Locale.ROOT);
        if (!decision.equals("APPROVED") && !decision.equals("REJECTED")) throw new IllegalArgumentException("Decision must be APPROVED or REJECTED");
        ScreeningRemark remark = screeningRemarkRepository.findByMeetingId(meetingId).orElseThrow(() -> new IllegalArgumentException("Remark not found"));
        if (!"PENDING".equals(remark.getApprovalStatus())) throw new IllegalStateException("This remark has already been reviewed");
        remark.setApprovalStatus(decision);
        remark.setReviewedByPersonId(personId);
        remark.setReviewerRole(currentUserService.hasAdminAccess() ? "ADMIN" : "TEAM_LEAD");
        remark.setReviewNote(request.reviewNote() == null ? null : request.reviewNote().trim());
        remark.setReviewedAt(LocalDateTime.now());
        ScreeningRemark saved = screeningRemarkRepository.save(remark);

        // Added by Srishti Nigam | 04-Dec-2026 - remove approval notification for both Admin and Team Lead after one decision.
        // Either Admin or Team Lead decided -> remove the approval notification for BOTH of them.
        notificationService.resolveTechnicalRemarkApprovalNotifications(saved.getStudentPersonId());

        StudentApplication application = studentApplicationRepository.findByPersonPersonId(saved.getStudentPersonId()).orElseThrow();
        Employee counsellor = application.getCounselor();
        notificationService.notifyEmployee(counsellor, application, null,
                decision.equals("APPROVED") ? "Technical Assessment Remark Approved" : "Technical Assessment Remark Rejected",
                decision.equals("APPROVED") ? "Your remark was accepted. Click to open the application and schedule the meeting with Admin." : "Your remark was rejected. The workflow is stopped and no meeting can be scheduled.",
                decision.equals("APPROVED") ? NotificationType.TECHNICAL_REMARK_APPROVED : NotificationType.TECHNICAL_REMARK_REJECTED);
        return toRemarkResponse(saved, false, true);
    }

    private ScreeningRemarkResponse toRemarkResponse(ScreeningRemark remark, boolean canSubmit, boolean reviewer) {
        return new ScreeningRemarkResponse(remark.getMeetingId(), remark.getStudentPersonId(), remark.getAuthorPersonId(),
                remark.getAuthorRole(), remark.getRemark(), true, canSubmit, remark.getApprovalStatus(),
                remark.getReviewedByPersonId(), remark.getReviewerRole(), remark.getReviewNote(), remark.getCreatedAt(), remark.getReviewedAt());
    }

    private void validateCommunicationReviewer(
            Long personId,
            Meeting meeting
    ) {
        if (meeting.getMeetingType()
                == MeetingType.TECHNICAL_SCREEN) {

            boolean counsellor =
                    personId.equals(
                            meeting.getCounselorPersonId()
                    );

            boolean technicalAssessor =
                    personId.equals(
                            meeting.getParticipantPersonId()
                    );

            if (!counsellor && !technicalAssessor) {
                throw new IllegalArgumentException(
                        "Only the assigned counsellor or technical assessor can complete the communication assessment"
                );
            }

            return;
        }

        if (meeting.getMeetingType()
                == MeetingType.FINAL_REVIEW) {

            // Added by Srishti Nigam | 04-Dec-2026 - Admin AND Counsellor Team Lead both have access
            // to the Final Review communication assessment (not only the assigned Admin).
            boolean finalReviewReviewer =
                    currentUserService.hasAdminAccess()
                            || currentUserService.isCounsellorTeamLead();

            if (!personId.equals(
                    meeting.getParticipantPersonId()
            ) && !finalReviewReviewer) {

                throw new IllegalArgumentException(
                        "Only the assigned admin or team lead can complete the communication assessment"
                );
            }

            return;
        }

        throw new IllegalArgumentException(
                "Communication assessment is not available for this meeting"
        );
    }

    private ScreeningStage resolveCommunicationStage(
            Meeting meeting
    ) {
        if (meeting.getMeetingType()
                == MeetingType.TECHNICAL_SCREEN) {

            return ScreeningStage.COMMUNICATION_REVIEW;
        }

        if (meeting.getMeetingType()
                == MeetingType.FINAL_REVIEW) {

            return ScreeningStage.FINAL_REVIEW;
        }

        throw new IllegalArgumentException(
                "Communication assessment is not available for this meeting"
        );
    }

    private void validateAllCommunicationParameters(
            java.util.Map<String, TechnicalRating> ratings
    ) {
        for (CommunicationParameter parameter :
                CommunicationParameter.values()) {

            TechnicalRating rating =
                    ratings.get(
                            parameter.name()
                    );

            if (rating == null) {
                throw new IllegalArgumentException(
                        "Rating is required for "
                                + parameter.name()
                );
            }
        }
    }

    // Correction 17: Handled null meeting check for standalone case
    private CommunicationAssessmentResponse buildCommunicationAssessmentResponse(
            Meeting meeting,
            ScreeningSession session,
            ScreeningStage stage,
            List<ScreeningParameterRating> ratings
    ) {
        java.util.Map<CommunicationParameter, TechnicalRating>
                ratingMap =
                new java.util.EnumMap<>(
                        CommunicationParameter.class
                );

        for (ScreeningParameterRating rating :
                ratings) {

            ratingMap.put(
                    rating.getParameterCode(),
                    rating.getRating()
            );
        }

        boolean completed =
                ratingMap.size()
                        == CommunicationParameter.values().length;

        return new CommunicationAssessmentResponse(
                meeting != null
                        ? meeting.getMeetingId()
                        : null,
                session.getScreeningSessionId(),
                stage,
                completed,
                ratingMap,
                session.getFeedback()
        );
    }

    private CommunicationAssessmentResponse buildTechnicalCommunicationAssessment(
            Meeting meeting,
            ScreeningSession session
    ) {
        List<ScreeningParameterRating> ratings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                ScreeningStage.COMMUNICATION_REVIEW
                        );

        return buildCommunicationAssessmentResponse(
                meeting,
                session,
                ScreeningStage.COMMUNICATION_REVIEW,
                ratings
        );
    }
    // Added by Shweta
    private CommunicationAssessmentResponse buildCounsellorCommunicationAssessment(
            Long studentPersonId
    ) {
        ScreeningSession session =
                findStandaloneCommunicationSession(
                        studentPersonId
                ).orElse(null);

        if (session == null) {
            return new CommunicationAssessmentResponse(
                    null,
                    null,
                    ScreeningStage.COMMUNICATION_REVIEW,
                    false,
                    new java.util.EnumMap<>(
                            CommunicationParameter.class
                    ),
                    null
            );
        }

        List<ScreeningParameterRating> ratings =
                screeningParameterRatingRepository
                        .findByScreeningSessionIdAndStage(
                                session.getScreeningSessionId(),
                                ScreeningStage.COMMUNICATION_REVIEW
                        );

        return buildCommunicationAssessmentResponse(
                null,
                session,
                ScreeningStage.COMMUNICATION_REVIEW,
                ratings
        );
    }

    private Meeting validateTechnicalAssessmentAccess(
            Long personId,
            Long meetingId
    ) {
        if (personId == null) {
            throw new IllegalArgumentException(
                    "Authenticated person not found"
            );
        }

        if (meetingId == null) {
            throw new IllegalArgumentException(
                    "Meeting id is required"
            );
        }

        Meeting meeting =
                meetingRepository
                        .findById(meetingId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Meeting not found"
                                )
                        );

        if (meeting.getMeetingType()
                != MeetingType.TECHNICAL_SCREEN) {
            throw new IllegalArgumentException(
                    "This meeting is not a technical screening meeting"
            );
        }

        if (meeting.getStatus() != MeetingStatus.COMPLETED) {
            throw new IllegalArgumentException(
                    "Technical assessment is not completed"
            );
        }

        boolean participant =
                personId.equals(
                        meeting.getParticipantPersonId()
                );

        boolean counsellor =
                personId.equals(
                        meeting.getCounselorPersonId()
                );

        boolean admin =
                currentUserService.hasAdminAccess();

        // Counsellor Team Lead can open the result page, but sees only Team Lead feedback (never Counsellor / Project Coordinator feedback).
        boolean teamLead =
                currentUserService.isCounsellorTeamLead();

        if (!participant && !counsellor && !admin && !teamLead) {
            throw new IllegalArgumentException(
                    "You are not authorized to view this technical assessment"
            );
        }

        return meeting;
    }
}