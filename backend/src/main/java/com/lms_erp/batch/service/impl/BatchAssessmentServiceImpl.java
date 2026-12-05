package com.lms_erp.batch.service.impl;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.student.enums.StudentAssessmentStatus;
import com.lms_erp.batch.dto.AssessmentScheduleRequest;
import com.lms_erp.batch.dto.AssessmentScheduleResponse;
import com.lms_erp.batch.dto.AssessmentStudentResponse;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.service.BatchAssessmentService;
import com.lms_erp.batch.service.BatchCurriculumService;
import com.lms_erp.batch.entity.BatchAssessmentTrigger;
import com.lms_erp.batch.repository.BatchAssessmentTriggerRepository;
import com.lms_erp.person.entity.Person;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.entity.StudentAssessment;
import com.lms_erp.student.repository.StudentAssessmentRepository;
import com.lms_erp.batch.enums.BatchAssessmentTriggerStatus;
import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BatchAssessmentServiceImpl
        implements BatchAssessmentService {

    private final BatchRepository batchRepository;

    private final StudentBatchRepository studentBatchRepository;

    private final BatchCurriculumService batchCurriculumService;

    private final BatchAssessmentTriggerRepository assessmentTriggerRepository;

    private final StudentAssessmentRepository studentAssessmentRepository;


    // =====================================================
    // GET STUDENTS FOR ASSESSMENT
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<AssessmentStudentResponse> getAssessmentStudents(
            Long batchId,
            Integer week
    ) {

        if (batchId == null) {
            throw new IllegalArgumentException(
                    "Batch ID is required"
            );
        }

        if (week == null) {
            throw new IllegalArgumentException(
                    "Assessment week is required"
            );
        }

        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Batch not found: " + batchId
                        )
                );

        if (!batchCurriculumService.isAssessmentAvailable(batchId, week)) {
            throw new IllegalArgumentException(
                    "Assessment is not available yet. Complete all curriculum topics through Week "
                            + week + " first."
            );
        }

        List<StudentAssessment> trainerAssessments =
                studentAssessmentRepository
                        .findByBatchIdAndAssessmentWeekAndEvaluatorType(
                                batchId,
                                week,
                                "CLASS_TRAINER"
                        );

        List<StudentAssessment> externalTrainerAssessments =
                studentAssessmentRepository
                        .findByBatchIdAndAssessmentWeekAndEvaluatorType(
                                batchId,
                                week,
                                "EXTERNAL_TRAINER"
                        );

        java.util.Set<Long> completedTrainerStudentIds =
                trainerAssessments.stream()
                        .filter(assessment ->
                                assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                        )
                        .map(StudentAssessment::getStudentPersonId)
                        .collect(java.util.stream.Collectors.toSet());

        java.util.Set<Long> completedExternalTrainerStudentIds =
                externalTrainerAssessments.stream()
                        .filter(assessment ->
                                assessment.getStatus() == StudentAssessmentStatus.COMPLETED
                        )
                        .map(StudentAssessment::getStudentPersonId)
                        .collect(java.util.stream.Collectors.toSet());

        return studentBatchRepository
                .findByBatch(batch)
                .stream()
                .filter(studentBatch ->
                        studentBatch.getStudentApplication() != null
                )
                .map(studentBatch -> {

                    StudentApplication student =
                            studentBatch.getStudentApplication();

                    AssessmentStudentResponse response =
                            new AssessmentStudentResponse();

                    // =========================================
                    // PERSON ID
                    // =========================================

                    response.setPersonId(
                            student.getPersonId()
                    );

                    // =========================================
                    // STUDENT PERSON DETAILS
                    // =========================================

                    Person person = student.getPerson();

                    if (person != null) {

                        String firstName =
                                person.getFirstName() == null
                                        ? ""
                                        : person.getFirstName();

                        String lastName =
                                person.getLastName() == null
                                        ? ""
                                        : person.getLastName();

                        response.setStudentName(
                                (firstName + " " + lastName).trim()
                        );

                        response.setPhoneNumber(
                                getPhoneNumber(person)
                        );

                        response.setEmail(
                                getEmail(person)
                        );
                    }

                    // =========================================
                    // DEFAULT ASSESSMENT STATUS
                    // =========================================

                    boolean trainerCompleted =
                            completedTrainerStudentIds.contains(
                                    student.getPersonId()
                            );

                    boolean externalTrainerCompleted =
                            completedExternalTrainerStudentIds.contains(
                                    student.getPersonId()
                            );

                    response.setAssessmentStatus(
                            trainerCompleted
                                    ? "COMPLETED"
                                    : "PENDING"
                    );

                    response.setAssessmentCompleted(
                            trainerCompleted
                    );

                    response.setExternalAssessmentCompleted(
                            externalTrainerCompleted
                    );

                    return response;
                })
                .toList();
    }


    // =====================================================
    // SCHEDULE ASSESSMENT
    // =====================================================

    @Override
    @Transactional
    public AssessmentScheduleResponse scheduleAssessment(
            AssessmentScheduleRequest request
    ) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Assessment schedule request cannot be null"
            );
        }

        // =================================================
        // BASIC VALIDATION
        // =================================================

        if (request.getBatchId() == null) {
            throw new IllegalArgumentException(
                    "Batch ID is required"
            );
        }

        if (request.getAssessmentWeek() == null) {
            throw new IllegalArgumentException(
                    "Assessment week is required"
            );
        }

        if (request.getStudentPersonId() == null) {
            throw new IllegalArgumentException(
                    "Student person ID is required"
            );
        }

        if (request.getPreferredDate() == null
                || request.getPreferredDate().isBlank()) {

            throw new IllegalArgumentException(
                    "Preferred assessment date is required"
            );
        }

        if (request.getPreferredTime() == null
                || request.getPreferredTime().isBlank()) {

            throw new IllegalArgumentException(
                    "Preferred assessment time is required"
            );
        }


        // =================================================
        // FIND BATCH
        // =================================================

        Batch batch = batchRepository.findById(
                request.getBatchId()
        ).orElseThrow(() ->
                new RuntimeException(
                        "Batch not found: "
                                + request.getBatchId()
                )
        );

        if (!batchCurriculumService.isAssessmentAvailable(
                request.getBatchId(),
                request.getAssessmentWeek())) {
            throw new IllegalArgumentException(
                    "Assessment is not available yet. Complete all curriculum topics through Week "
                            + request.getAssessmentWeek() + " first."
            );
        }

        if (!assessmentTriggerRepository.existsByBatch_BatchIdAndAssessmentWeek(
                request.getBatchId(), request.getAssessmentWeek())) {

            BatchAssessmentTrigger trigger = new BatchAssessmentTrigger();
            trigger.setBatch(batch);
            trigger.setAssessmentWeek(request.getAssessmentWeek());
            trigger.setTriggerDate(UtcDateTime.now().toLocalDate());
            trigger.setStatus(BatchAssessmentTriggerStatus.PENDING);
            assessmentTriggerRepository.save(trigger);
        }


        // =================================================
        // PARSE DATE
        // =================================================

        LocalDate assessmentDate =
                parseAssessmentDate(
                        request.getPreferredDate()
                );


        // =================================================
        // VALIDATE DATE
        // =================================================

        validateAssessmentDate(
                assessmentDate,
                request.getAssessmentWeek()
        );


        // =================================================
        // VALIDATE STUDENT BELONGS TO BATCH
        // =================================================

        boolean studentExists =
                studentBatchRepository
                        .findByBatch(batch)
                        .stream()
                        .anyMatch(studentBatch ->

                                studentBatch.getStudentApplication() != null
                                        && request
                                        .getStudentPersonId()
                                        .equals(
                                                studentBatch
                                                        .getStudentApplication()
                                                        .getPersonId()
                                        )
                        );

        if (!studentExists) {

            throw new IllegalArgumentException(
                    "Selected student does not belong to this batch"
            );
        }


        // =================================================
        // ASSESSMENT RESPONSE
        // =================================================

        AssessmentScheduleResponse response =
                new AssessmentScheduleResponse();

        response.setBatchId(
                request.getBatchId()
        );

        response.setAssessmentWeek(
                request.getAssessmentWeek()
        );

        response.setStudentPersonId(
                request.getStudentPersonId()
        );

        response.setAssessmentDate(
                request.getPreferredDate()
        );

        response.setAssessmentTime(
                request.getPreferredTime()
        );

        response.setStatus(
                "SCHEDULED"
        );

        return response;
    }


    // =====================================================
    // PARSE ASSESSMENT DATE
    // =====================================================

    private LocalDate parseAssessmentDate(
            String date
    ) {

        try {

            return LocalDate.parse(date);

        } catch (DateTimeParseException e) {

            throw new IllegalArgumentException(
                    "Invalid assessment date. "
                            + "Expected format: yyyy-MM-dd"
            );
        }
    }


    // =====================================================
    // VALIDATE ASSESSMENT DATE
    // =====================================================

    private void validateAssessmentDate(
            LocalDate date,
            Integer assessmentWeek
    ) {

        DayOfWeek day = date.getDayOfWeek();

        // Weeks 11 and 12 are weekend-only assessment windows.
        // Counsellor receives the scheduling request on Wednesday
        // and schedules the External Trainer for Saturday or Sunday.
        if (assessmentWeek != null
                && (assessmentWeek == 11 || assessmentWeek == 12)) {
            if (day != DayOfWeek.SATURDAY
                    && day != DayOfWeek.SUNDAY) {
                throw new IllegalArgumentException(
                        "Week " + assessmentWeek
                                + " assessment can be scheduled only on Saturday or Sunday."
                );
            }
            return;
        }

        // Preserve the existing scheduling rules for Weeks 3, 5, 7 and 9.
        if (day != DayOfWeek.SATURDAY
                && day != DayOfWeek.SUNDAY
                && day != DayOfWeek.MONDAY
                && day != DayOfWeek.TUESDAY) {
            throw new IllegalArgumentException(
                    "Assessment can be scheduled only on "
                            + "Saturday, Sunday, Monday or Tuesday"
            );
        }
    }


    // =====================================================
    // GET PHONE NUMBER
    // =====================================================

    private String getPhoneNumber(
            Person person
    ) {

        if (person == null
                || person.getContacts() == null) {

            return "";
        }

        return person.getContacts()
                .stream()
                .filter(contact ->
                        contact != null
                                && contact.getContactType() != null
                                && "PHONE".equalsIgnoreCase(
                                contact.getContactType()
                                        .getContactTypeName()
                        )
                )
                .map(contact ->
                        contact.getContactValue()
                )
                .filter(value ->
                        value != null
                                && !value.isBlank()
                )
                .findFirst()
                .orElse("");
    }


    // =====================================================
    // GET EMAIL
    // =====================================================

    private String getEmail(
            Person person
    ) {

        if (person == null
                || person.getContacts() == null) {

            return "";
        }

        return person.getContacts()
                .stream()
                .filter(contact ->
                        contact != null
                                && contact.getContactType() != null
                                && "PRIMARY_EMAIL".equalsIgnoreCase(
                                contact.getContactType()
                                        .getContactTypeName()
                        )
                )
                .map(contact ->
                        contact.getContactValue()
                )
                .filter(value ->
                        value != null
                                && !value.isBlank()
                )
                .findFirst()
                .orElse("");
    }
}