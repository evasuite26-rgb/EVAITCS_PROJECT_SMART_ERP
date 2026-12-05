package com.lms_erp.trainer.service.impl;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.person.entity.Person;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.trainer.dto.DayZeroAssessmentRequest;
import com.lms_erp.trainer.dto.DayZeroAssessmentResponse;
import com.lms_erp.trainer.entity.TrainerStudentDayZeroAssessment;
import com.lms_erp.student.entity.ScreeningParameterRating;
import com.lms_erp.student.enums.CommunicationParameter;
import com.lms_erp.student.enums.ScreeningStage;
import com.lms_erp.student.enums.TechnicalRating;
import com.lms_erp.student.repository.ScreeningParameterRatingRepository;
import com.lms_erp.trainer.repository.TrainerStudentDayZeroAssessmentRepository;
import com.lms_erp.trainer.service.TrainerDayZeroService;

import jakarta.transaction.Transactional;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class TrainerDayZeroServiceImpl
        implements TrainerDayZeroService {

    private final TrainerStudentDayZeroAssessmentRepository assessmentRepository;

    private final ScreeningParameterRatingRepository screeningParameterRatingRepository;

    private final StudentBatchRepository studentBatchRepository;

    private final CurrentUserService currentUserService;

    @Override
    @Transactional
    public DayZeroAssessmentResponse saveAssessment(
            DayZeroAssessmentRequest request
    ) {

        Employee currentTrainer =
                getAuthenticatedTrainer();

        Long trainerPersonId =
                currentTrainer.getPersonId();

        StudentBatch studentBatch =
                getStudentBatch(request.studentBatchId());

        validateTrainerAccess(studentBatch, trainerPersonId,
                "You are not authorized to assess this student");

        if (assessmentRepository.existsByStudentBatchStudentBatchId(
                request.studentBatchId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Day Zero assessment has already been submitted for this student"
            );
        }

        TrainerStudentDayZeroAssessment assessment =
                new TrainerStudentDayZeroAssessment();

        assessment.setStudentBatch(studentBatch);
        assessment.setTrainer(currentTrainer);

        assessment.setTrainerFeedback(
                request.trainerFeedback().trim()
        );

        // Day Zero date is based on the student's batch assignment and
        // the batch start date, not on the date the trainer submits the form.
        assessment.setAssessmentDate(
                calculateDayZeroDate(studentBatch)
        );

        TrainerStudentDayZeroAssessment saved =
                assessmentRepository.save(assessment);

        saveParameterRatings(saved, request.ratings(), trainerPersonId);

        return buildResponse(saved);
    }

    @Override
    @Transactional
    public DayZeroAssessmentResponse getAssessment(
            Long studentBatchId
    ) {

        Employee currentTrainer =
                getAuthenticatedTrainer();

        StudentBatch studentBatch =
                getStudentBatch(studentBatchId);

        validateTrainerAccess(
                studentBatch,
                currentTrainer.getPersonId(),
                "You are not authorized to view this assessment"
        );

        return assessmentRepository
                .findByStudentBatchStudentBatchId(studentBatchId)
                .map(this::buildResponse)
                .orElse(null);
    }

    private Employee getAuthenticatedTrainer() {
        Employee currentTrainer =
                currentUserService.getCurrentEmployee();

        if (currentTrainer == null || currentTrainer.getPersonId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Your trainer session could not be verified. Please log in again."
            );
        }

        return currentTrainer;
    }

    private StudentBatch getStudentBatch(Long studentBatchId) {
        return studentBatchRepository
                .findById(studentBatchId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Student batch not found"
                        )
                );
    }

    private void validateTrainerAccess(
            StudentBatch studentBatch,
            Long trainerPersonId,
            String message
    ) {
        if (studentBatch.getBatch() == null ||
                studentBatch.getBatch().getTrainer() == null ||
                studentBatch.getBatch().getTrainer().getPersonId() == null ||
                !studentBatch.getBatch()
                        .getTrainer()
                        .getPersonId()
                        .equals(trainerPersonId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    message
            );
        }
    }

    private LocalDate calculateDayZeroDate(
            StudentBatch studentBatch
    ) {
        if (studentBatch.getBatch() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "The student is not associated with a batch, so the Day Zero date cannot be determined"
            );
        }

        LocalDate batchStartDate =
                studentBatch.getBatch().getStartDate();

        LocalDateTime assignedDateTime =
                studentBatch.getAssignedDate();

        if (batchStartDate == null && assignedDateTime == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "The batch start date and student assignment date are missing, so the Day Zero date cannot be determined"
            );
        }

        if (batchStartDate == null) {
            return assignedDateTime.toLocalDate();
        }

        if (assignedDateTime == null) {
            return batchStartDate;
        }

        LocalDate assignedDate =
                assignedDateTime.toLocalDate();

        return !assignedDate.isAfter(batchStartDate)
                ? batchStartDate
                : assignedDate;
    }

    private void saveParameterRatings(
            TrainerStudentDayZeroAssessment assessment,
            java.util.Map<String, String> ratings,
            Long assessorPersonId
    ) {
        if (ratings == null || ratings.size() != CommunicationParameter.values().length) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide a rating for every Day-Zero assessment parameter"
            );
        }
        for (CommunicationParameter required : CommunicationParameter.values()) {
            if (!ratings.containsKey(required.name())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Missing Day-Zero rating for " + required.name()
                );
            }
        }
        for (java.util.Map.Entry<String, String> entry : ratings.entrySet()) {
            final CommunicationParameter parameter;
            final TechnicalRating rating;
            try {
                parameter = CommunicationParameter.valueOf(entry.getKey().trim().toUpperCase());
                rating = TechnicalRating.valueOf(entry.getValue().trim().toUpperCase());
            } catch (RuntimeException ex) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid Day-Zero parameter or rating: " + entry.getKey()
                );
            }

            ScreeningParameterRating row = new ScreeningParameterRating();
            row.setScreeningSessionId(null);
            row.setDayZeroAssessmentId(assessment.getTrainerDayZeroAssessmentId());
            row.setStage(ScreeningStage.DAY_ZERO);
            row.setParameterCode(parameter);
            row.setAssessorPersonId(assessorPersonId);
            row.setRating(rating);
            screeningParameterRatingRepository.save(row);
        }
    }

    private DayZeroAssessmentResponse buildResponse(
            TrainerStudentDayZeroAssessment assessment
    ) {
        StudentBatch studentBatch =
                assessment.getStudentBatch();

        Person studentPerson =
                studentBatch
                        .getStudentApplication()
                        .getPerson();

        Employee trainer =
                assessment.getTrainer();

        return new DayZeroAssessmentResponse(
                assessment.getTrainerDayZeroAssessmentId(),
                studentBatch.getStudentBatchId(),
                studentPerson.getPersonId(),
                buildPersonName(studentPerson),
                trainer != null
                        ? trainer.getPersonId()
                        : null,
                trainer != null
                        ? buildEmployeeName(trainer)
                        : null,
                loadParameterRatings(assessment.getTrainerDayZeroAssessmentId(),
                        assessment.getTrainer().getPersonId()),
                assessment.getTrainerFeedback(),
                assessment.getAssessmentDate()
        );
    }

    private java.util.Map<String, String> loadParameterRatings(
            Long assessmentId, Long assessorPersonId
    ) {
        java.util.Map<String, String> result = new java.util.LinkedHashMap<>();
        for (ScreeningParameterRating row :
                screeningParameterRatingRepository
                        .findByDayZeroAssessmentIdAndStageAndAssessorPersonId(
                                assessmentId, ScreeningStage.DAY_ZERO, assessorPersonId)) {
            result.put(row.getParameterCode().name(), row.getRating().name());
        }
        return result;
    }

    private String buildPersonName(Person person) {
        if (person == null) {
            return "";
        }

        return (
                safe(person.getFirstName())
                        + " "
                        + safe(person.getMiddleName())
                        + " "
                        + safe(person.getLastName())
        ).trim().replaceAll("\\s+", " ");
    }

    private String buildEmployeeName(Employee employee) {
        if (employee == null ||
                employee.getPerson() == null) {
            return "";
        }

        return buildPersonName(
                employee.getPerson()
        );
    }

    private String safe(String value) {
        return value != null
                ? value
                : "";
    }
}