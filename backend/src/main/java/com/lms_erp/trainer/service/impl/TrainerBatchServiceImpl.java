package com.lms_erp.trainer.service.impl;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonAddress;
import com.lms_erp.person.entity.PersonContact;
import com.lms_erp.person.entity.PersonEducation;
import com.lms_erp.person.repository.PersonAddressRepository;
import com.lms_erp.person.repository.PersonContactRepository;
import com.lms_erp.person.repository.PersonEducationRepository;
import com.lms_erp.person.service.HistoryActorResolver;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.service.StudentStageHistoryService;
import com.lms_erp.trainer.dto.TrainerBatchDetailsResponse;
import com.lms_erp.trainer.dto.TrainerBatchPageResponse;
import com.lms_erp.trainer.dto.TrainerBatchResponse;
import com.lms_erp.trainer.dto.TrainerBatchStudentResponse;
import com.lms_erp.trainer.dto.TrainerBatchSummaryResponse;
import com.lms_erp.trainer.repository.TrainerBatchRepository;
import com.lms_erp.trainer.service.TrainerBatchService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TrainerBatchServiceImpl implements TrainerBatchService {

    private final TrainerBatchRepository repository;

    private final EmployeeRepository employeeRepository;

    private final StudentBatchRepository studentBatchRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final ApplicationStageRepository applicationStageRepository;

    private final BatchRepository batchRepository;

    // Core person repositories
    private final PersonAddressRepository personAddressRepository;
    private final PersonContactRepository personContactRepository;
    private final PersonEducationRepository personEducationRepository;
    private final StudentStageHistoryService studentStageHistoryService;
    private final HistoryActorResolver historyActorResolver;
    // =========================================================
    // TRAINER BATCHES
    // =========================================================

    @Override
    public List<TrainerBatchResponse> getTrainerBatches(Long userId) {

        Employee employee = employeeRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new RuntimeException("Employee not found for userId: " + userId));

        return repository.getTrainerBatches(employee.getPersonId());
    }
    private void setBatchStatus(
            TrainerBatchResponse response,
            LocalDate startDate,
            LocalDate endDate
    ) {

        if (startDate == null || endDate == null) {

            response.setBatchStatus("");

        } else if (UtcDateTime.now().toLocalDate().isBefore(startDate)) {

            response.setBatchStatus("UPCOMING");

        } else if (UtcDateTime.now().toLocalDate().isAfter(endDate)) {

            response.setBatchStatus("COMPLETED");

        } else {

            response.setBatchStatus("ONGOING");
        }
    }

    // =========================================================
    // TRAINER BATCHES WITH STATUS
    // =========================================================

    @Override
    public List<TrainerBatchResponse> getTrainerBatchesByUserId(Long userId) {

        Employee employee = employeeRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new RuntimeException("Employee not found for userId: " + userId));

        List<TrainerBatchResponse> batches =
                repository.getTrainerBatches(employee.getPersonId());

        LocalDate today = UtcDateTime.now().toLocalDate();

        for (TrainerBatchResponse batch : batches) {

            Batch entity = batchRepository.findById(batch.getBatchId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Batch not found: " + batch.getBatchId()
                            )
                    );

            setBatchStatus(
                    batch,
                    entity.getStartDate(),
                    entity.getEndDate()
            );
        }

        return batches;
    }


    // =========================================================
    // MY BATCH DETAILS
    // =========================================================

    @Override
    public List<TrainerBatchDetailsResponse> getMyBatchDetails(Long userId) {

        Employee employee = employeeRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new RuntimeException("Employee not found for userId: " + userId));

        return repository.getAllTrainerBatchDetails(
                employee.getPersonId()
        );
    }


    // =========================================================
    // BATCH SUMMARY
    // =========================================================

    @Override
    public List<TrainerBatchSummaryResponse> getBatchSummary(Long userId) {

        Employee employee = employeeRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new RuntimeException("Employee not found for userId: " + userId));

        return repository.getBatchSummary(
                employee.getPersonId()
        );
    }

// Batch page is read-only.
// Student lifecycle transitions are owned by BatchServiceImpl.

    @Override
    @Transactional(readOnly = true)
    public List<TrainerBatchPageResponse> getTrainerBatchPage(Long userId) {

        Employee employee =
                employeeRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Employee not found for userId: " + userId
                                )
                        );

        List<TrainerBatchPageResponse> batches =
                repository.findTrainerBatchPage(
                        employee.getPersonId()
                );

        // Set display status only. Do not update student stages here.
        for (TrainerBatchPageResponse batch : batches) {

            setBatchPageStatus(
                    batch,
                    batch.getStartDate(),
                    batch.getEndDate()
            );
        }

        return batches;
    }

    @Override
    @Transactional
    public void dropStudent(
            Long studentBatchId,
            String reason
    ) {

        // Validate request before accessing database records.
        if (studentBatchId == null || studentBatchId <= 0) {
            throw new RuntimeException("Invalid student batch ID");
        }

        if (reason == null || reason.isBlank()) {
            throw new RuntimeException("Drop reason is required");
        }

        StudentBatch studentBatch =
                studentBatchRepository.findById(studentBatchId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Student not found in batch"
                                )
                        );

        // =====================================================
        // DROPPED STAGE
        // =====================================================

        ApplicationStageMaster droppedStage =
                applicationStageRepository
                        .findByApplicationStageName("DROPPED")
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "DROPPED stage not found"
                                )
                        );

        // Direct drop updates both application and batch stages.

        StudentApplication application =
                studentBatch.getStudentApplication();

        if (application == null) {
            throw new RuntimeException(
                    "Student application not found"
            );
        }


// Added by Shweta - 2026-11-05
// Prevent dropping students if either lifecycle record is terminal.

        String applicationStageName =
                application.getApplicationStage() != null
                        ? application.getApplicationStage()
                          .getApplicationStageName()
                        : null;

        String batchStageName =
                studentBatch.getApplicationStage() != null
                        ? studentBatch.getApplicationStage()
                          .getApplicationStageName()
                        : null;

        boolean terminalStage =
                "DROPPED".equalsIgnoreCase(applicationStageName)
                        || "COURSE_COMPLETED".equalsIgnoreCase(applicationStageName)
                        || "GRADUATED".equalsIgnoreCase(applicationStageName)
                        || "PLACED".equalsIgnoreCase(applicationStageName)
                        || "DROPPED".equalsIgnoreCase(batchStageName)
                        || "COURSE_COMPLETED".equalsIgnoreCase(batchStageName)
                        || "GRADUATED".equalsIgnoreCase(batchStageName)
                        || "PLACED".equalsIgnoreCase(batchStageName);

        if (terminalStage
                || studentBatch.getCompletedDate() != null
                || studentBatch.getDroppedDate() != null) {

            throw new RuntimeException(
                    "Student cannot be dropped because current stage is terminal. "
                            + "Application: " + applicationStageName
                            + ", Batch: " + batchStageName
            );
        }


        // Capture old stages only after validation.
        ApplicationStageMaster oldBatchStage =
                studentBatch.getApplicationStage();

        ApplicationStageMaster oldApplicationStage =
                application.getApplicationStage();

        Person actor =
                historyActorResolver.requireCurrentPerson();

        // 1. Record batch stage history
        studentStageHistoryService.recordStudentBatchChange(
                studentBatch,
                oldBatchStage,
                droppedStage,
                actor,
                "USER",
                reason
        );

        // 2. Record application stage history
        studentStageHistoryService.recordApplicationChange(
                application,
                oldApplicationStage,
                droppedStage,
                actor,
                "USER",
                reason
        );

        // 3. Update both stages
        studentBatch.setApplicationStage(droppedStage);
        application.setApplicationStage(droppedStage);

        // 4. Update drop details
        studentBatch.setDroppedDate(
                UtcDateTime.now().toLocalDate()
        );

        studentBatch.setDropReason(reason);

        // 5. Save both records
        studentBatchRepository.save(studentBatch);
        studentApplicationRepository.save(application);
    }
    private void setBatchPageStatus(
            TrainerBatchPageResponse response,
            LocalDate startDate,
            LocalDate endDate
    ) {

        if (startDate == null || endDate == null) {

            response.setBatchStatus("");

        } else if (UtcDateTime.now().toLocalDate().isBefore(startDate)) {

            response.setBatchStatus("UPCOMING");

        } else if (UtcDateTime.now().toLocalDate().isAfter(endDate)) {

            response.setBatchStatus("COMPLETED");

        } else {

            response.setBatchStatus("ONGOING");
        }
    }


    // =========================================================
    // CONTACT HELPER
    // =========================================================

    private String getContactValue(
            List<PersonContact> contacts,
            String contactType
    ) {

        if (contacts == null || contacts.isEmpty()) {
            return "";
        }

        return contacts.stream()

                .filter(contact ->
                        contact.getContactType() != null
                                && contactType.equalsIgnoreCase(
                                contact.getContactType()
                                        .getContactTypeName()
                        )
                )

                .map(PersonContact::getContactValue)

                .filter(value ->
                        value != null && !value.isBlank()
                )

                .findFirst()

                .orElse("");
    }

    @Override
    @Transactional(readOnly = true)
    public List<TrainerBatchStudentResponse> getBatchStudents(
            Long batchId,
            String type
    ) {

        List<StudentBatch> studentBatches =
                studentBatchRepository.findByBatchBatchId(batchId);

        return studentBatches.stream()


// Filter using both enrollment stage and overall application stage.

                .filter(sb -> {

                    ApplicationStageMaster batchStage =
                            sb.getApplicationStage();

                    StudentApplication application =
                            sb.getStudentApplication();

                    ApplicationStageMaster applicationStage =
                            application != null
                                    ? application.getApplicationStage()
                                    : null;

                    if (batchStage == null || applicationStage == null) {
                        return false;
                    }

                    String batchStageName =
                            batchStage.getApplicationStageName();

                    String applicationStageName =
                            applicationStage.getApplicationStageName();

                    if (type == null || "ALL".equalsIgnoreCase(type)) {
                        return true;
                    }

                    // Active enrollment includes ENROLLED and IN_CLASS.
                    if ("ENROLLED".equalsIgnoreCase(type)
                            || "IN_CLASS".equalsIgnoreCase(type)) {

                        boolean batchActive =
                                "ENROLLED".equalsIgnoreCase(batchStageName)
                                        || "IN_CLASS".equalsIgnoreCase(batchStageName);

                        boolean applicationActive =
                                "ENROLLED".equalsIgnoreCase(applicationStageName)
                                        || "IN_CLASS".equalsIgnoreCase(applicationStageName);

                        return batchActive
                                && applicationActive
                                && sb.getDroppedDate() == null
                                && sb.getCompletedDate() == null;
                    }

                    // Course completed candidates.
                    if ("GRADUATED".equalsIgnoreCase(type)
                            || "COURSE_COMPLETED".equalsIgnoreCase(type)) {

                        return "GRADUATED".equalsIgnoreCase(batchStageName)
                                && "GRADUATED".equalsIgnoreCase(applicationStageName);
                    }

                    // Placed candidates are sourced from Sales offer confirmation.
                    if ("PLACED".equalsIgnoreCase(type)) {

                        return "PLACED".equalsIgnoreCase(batchStageName)
                                && "PLACED".equalsIgnoreCase(applicationStageName);
                    }

                    if ("DROPPED".equalsIgnoreCase(type)) {

                        return "DROPPED".equalsIgnoreCase(batchStageName)
                                || "DROPPED".equalsIgnoreCase(applicationStageName)
                                || sb.getDroppedDate() != null;
                    }

                    return false;
                })
                // =====================================================
                // MAP STUDENTS
                // =====================================================
                .map(sb -> {

                    StudentApplication application =
                            sb.getStudentApplication();

                    Person person =
                            application != null
                                    ? application.getPerson()
                                    : null;

                    // =================================================
                    // PERSON
                    // =================================================

                    Long personId = null;

                    String firstName = "";
                    String lastName = "";

                    if (person != null) {

                        personId = person.getPersonId();

                        firstName =
                                person.getFirstName() != null
                                        ? person.getFirstName()
                                        : "";

                        lastName =
                                person.getLastName() != null
                                        ? person.getLastName()
                                        : "";
                    }

                    // =================================================
                    // ADDRESS
                    // =================================================

                    String city = "";
                    String state = "";

                    if (person != null) {

                        List<PersonAddress> addresses =
                                personAddressRepository
                                        .findByPersonPersonId(
                                                person.getPersonId()
                                        );

                        if (!addresses.isEmpty()) {

                            PersonAddress address =
                                    addresses.get(0);

                            city =
                                    address.getCity() != null
                                            ? address.getCity()
                                            : "";

                            state =
                                    address.getState() != null
                                            ? address.getState()
                                            : "";
                        }
                    }

                    // =================================================
                    // EDUCATION
                    // =================================================

                    String education = "";

                    if (person != null) {

                        List<PersonEducation> educations =
                                personEducationRepository
                                        .findByPersonPersonId(
                                                person.getPersonId()
                                        );

                        if (!educations.isEmpty()) {

                            PersonEducation latestEducation =
                                    educations.get(
                                            educations.size() - 1
                                    );

                            education =
                                    latestEducation.getQualification() != null
                                            ? latestEducation.getQualification()
                                            : "";
                        }
                    }

                    // =================================================
                    // CONTACT
                    // =================================================

                    String phone = "";
                    String email = "";

                    if (person != null) {

                        List<PersonContact> contacts =
                                personContactRepository
                                        .findByPersonPersonId(
                                                person.getPersonId()
                                        );

                        email =
                                getContactValue(
                                        contacts,
                                        "PRIMARY_EMAIL"
                                );

                        phone =
                                getContactValue(
                                        contacts,
                                        "PRIMARY_PHONE"
                                );
                    }

                    // =================================================
                    // PROGRAM
                    // =================================================

                    String programName = "";

                    if (sb.getBatch() != null &&
                            sb.getBatch().getProgram() != null) {

                        programName =
                                sb.getBatch()
                                        .getProgram()
                                        .getProgramName();
                    }

                    // =================================================
                    // BATCH APPLICATION STAGE
                    // IMPORTANT
                    // =================================================

                    String applicationStage = "";

                    if (sb.getApplicationStage() != null) {

                        applicationStage =
                                sb.getApplicationStage()
                                        .getApplicationStageName();
                    }

                    // =================================================
                    // RESPONSE
                    // =================================================

                    return TrainerBatchStudentResponse.builder()

                            .studentBatchId(
                                    sb.getStudentBatchId()
                            )

                            .studentPersonId(
                                    personId
                            )

                            .studentName(
                                    (firstName + " " + lastName).trim()
                            )

                            .phone(phone)

                            .email(email)

                            .city(city)

                            .state(state)

                            .highestEducation(education)

                            .programName(programName)

                            .applicationStage(
                                    applicationStage
                            )

                            .completedDate(
                                    sb.getCompletedDate()
                            )

                            .droppedDate(
                                    sb.getDroppedDate()
                            )

                            .dropReason(
                                    sb.getDropReason()
                            )

                            .build();
                })

                .toList();
    }
}