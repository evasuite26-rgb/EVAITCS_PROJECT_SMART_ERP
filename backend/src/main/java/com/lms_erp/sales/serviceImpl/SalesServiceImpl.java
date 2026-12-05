package com.lms_erp.sales.serviceImpl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.common.storage.FileStorageService;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.person.entity.*;
import com.lms_erp.person.repository.*;
import com.lms_erp.sales.dto.*;
import com.lms_erp.sales.entity.SalesStudentAssignment;
import com.lms_erp.sales.entity.SalesStudentProfile;
import com.lms_erp.sales.enums.*;
import com.lms_erp.sales.repository.SalesInterviewRepository;
import com.lms_erp.sales.repository.SalesStudentAssignmentRepository;
import com.lms_erp.sales.repository.SalesStudentProfileRepository;
import com.lms_erp.sales.service.SalesService;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.dto.EducationRequest;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.lms_erp.sales.entity.SalesInterview;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;

import java.io.InputStream;
import java.time.LocalDate;
import java.time.LocalTime;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional
public class SalesServiceImpl implements SalesService {

    private static final int MAX_STUDENTS_PER_SALES_EMPLOYEE = 3;
    private final FileStorageService fileStorageService;
    private final CurrentUserService currentUserService;
    private final EmployeeRepository employeeRepository;
    private final PersonRepository personRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final StudentBatchRepository studentBatchRepository;
    private final SalesStudentAssignmentRepository assignmentRepository;
    private final SalesStudentProfileRepository salesStudentProfileRepository;
    private final PersonDocumentRepository personDocumentRepository;
    private final PersonContactRepository personContactRepository;
    private final ContactTypeMasterRepository contactTypeMasterRepository;
    private final SalesInterviewRepository salesInterviewRepository;
    private final PersonAddressRepository personAddressRepository;
    private final CountryMasterRepository countryMasterRepository;
    private final AddressTypeMasterRepository addressTypeMasterRepository;
    private final NotificationService notificationService;
    // Added by Shweta - 2026-10-27
    private final BatchRepository batchRepository;
    // Added by Shweta - 2026-10-27
    // Added by Shweta - 2026-10-27
// Team Lead scoped Sales dashboard statistics.

    @Override
    @Transactional(readOnly = true)
    public SalesDashboardResponse getDashboard() {

        Long teamLeadPersonId =
                currentUserService.getCurrentPersonId();

        // 1. Eligible candidates:
        // Latest course-completed batch handed over to this Team Lead.
        Page<SalesStudentResponse> eligiblePage =
                studentBatchRepository.findSalesEligibleStudents(
                        null,
                        teamLeadPersonId,
                        PageRequest.of(0, 1)
                );

        long eligibleCount = eligiblePage.getTotalElements();

        // 2. Unassigned candidates:
        // Eligible candidates with no Sales assignment history.
        long unassignedCount =
                studentBatchRepository
                        .countUnassignedSalesCandidatesForTeamLead(
                                teamLeadPersonId
                        );

        // 3. Assigned candidates:
        // Only ACTIVE assignments created by this Team Lead.
        long assignedCount =
                assignmentRepository
                        .countActiveAssignmentsForTeamLead(
                                teamLeadPersonId,
                                SalesAssignmentStatus.ACTIVE
                        );

        List<SalesTeamMemberResponse> team = getSalesTeam();

        return new SalesDashboardResponse(
                eligibleCount,
                unassignedCount,
                assignedCount,
                team
        );
    }
    @Override
    @Transactional(readOnly = true)
    public SalesStudentPageResponse getEligibleStudents(String search, int page, int size) {
        // Sales eligible student pagination
        if (page < 0) {
            page = 0;
        }

        if (size < 1 || size > 100) {
            size = 20;
        }

        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();

        Long teamLeadPersonId = currentUserService.getCurrentPersonId();

        Page<SalesStudentResponse> result =
                studentBatchRepository.findFirstTimeAssignableSalesStudents(
                        normalizedSearch,
                        teamLeadPersonId,
                        PageRequest.of(page, size)
                );

        return new SalesStudentPageResponse(
                result.getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<SalesTeamMemberResponse> getSalesTeam() {
        // Sales team capacity calculation
        return employeeRepository.findActiveSalesEmployees()
                .stream()
                .map(employee -> {
                    long assignedCount = assignmentRepository.countBySalesEmployeePersonIdAndAssignmentStatus(
                            employee.getPersonId(),
                            SalesAssignmentStatus.ACTIVE
                    );

                    long remaining = Math.max(MAX_STUDENTS_PER_SALES_EMPLOYEE - assignedCount, 0);

                    String firstName = employee.getPerson().getFirstName();
                    String lastName = employee.getPerson().getLastName();
                    String name = ((firstName == null ? "" : firstName) + " " + (lastName == null ? "" : lastName)).trim();

                    return new SalesTeamMemberResponse(
                            employee.getPersonId(),
                            name,
                            assignedCount,
                            MAX_STUDENTS_PER_SALES_EMPLOYEE,
                            remaining
                    );
                })
                .toList();
    }

    @Override
    public SalesAssignmentResponse assignStudents(SalesAssignmentRequest request) {
        // Transaction-safe Sales student assignment
        if (request == null || request.getStudentPersonIds() == null || request.getStudentPersonIds().isEmpty()) {
            throw HttpException.badRequest("At least one student must be selected.");
        }

        if (request.getSalesEmployeePersonId() == null) {
            throw HttpException.badRequest("Sales employee is required.");
        }

        /*
         * Prevent duplicate student IDs in one assignment request
         */
        List<Long> requestedStudentIds = request.getStudentPersonIds();
        Set<Long> uniqueStudentIds = new HashSet<>(requestedStudentIds);

        if (uniqueStudentIds.size() != requestedStudentIds.size()) {
            throw HttpException.badRequest("Duplicate student selection is not allowed.");
        }

        Long currentPersonId = currentUserService.getCurrentPersonId();

        Employee salesEmployee = employeeRepository.findByPersonIdForUpdate(request.getSalesEmployeePersonId())
                .orElseThrow(() -> HttpException.notFound("Sales employee not found."));

        /* Validate that selected employee belongs to active Sales team */
        boolean salesEmployeeRole = employeeRepository.findActiveSalesEmployees()
                .stream()
                .anyMatch(employee -> employee.getPersonId().equals(salesEmployee.getPersonId()));

        if (!salesEmployeeRole) {
            throw HttpException.badRequest("Selected employee is not an active Sales employee.");
        }

        /*
         * Check Sales employee active assignment capacity
         */
        long currentAssigned = assignmentRepository.countBySalesEmployeePersonIdAndAssignmentStatus(
                salesEmployee.getPersonId(),
                SalesAssignmentStatus.ACTIVE
        );

        int requestedCount = requestedStudentIds.size();

        if (currentAssigned + requestedCount > MAX_STUDENTS_PER_SALES_EMPLOYEE) {
            throw HttpException.conflict(
                    "Sales employee capacity exceeded. Maximum active students are "
                            + MAX_STUDENTS_PER_SALES_EMPLOYEE + "."
            );
        }

        Person assignedBy = personRepository.findById(currentPersonId)
                .orElseThrow(() -> HttpException.notFound("Current user person not found."));

        int assignedCount = 0;

        for (Long studentPersonId : requestedStudentIds) {
            StudentApplication studentApplication = studentApplicationRepository.findByPersonPersonIdForUpdate(studentPersonId)
                    .orElseThrow(() -> HttpException.notFound("Student not found: " + studentPersonId));
            var latestBatch = studentBatchRepository
                    .findTopByStudentApplicationPersonPersonIdOrderByStudentBatchIdDesc(
                            studentPersonId
                    )
                    .orElseThrow(() ->
                            HttpException.badRequest(
                                    "Student does not have a batch."
                            )
                    );
            // Added by Shweta - 2026-11-05
// Both application and batch enrollment must be course completed.

            String batchStage =
                    latestBatch.getApplicationStage() != null
                            ? latestBatch.getApplicationStage().getApplicationStageName()
                            : null;

            String applicationStage =
                    studentApplication.getApplicationStage() != null
                            ? studentApplication.getApplicationStage().getApplicationStageName()
                            : null;

            if (!"COURSE_COMPLETED".equalsIgnoreCase(batchStage)
                    || !"COURSE_COMPLETED".equalsIgnoreCase(applicationStage)) {

                throw HttpException.badRequest(
                        "Student " + studentPersonId
                                + " is not eligible for Sales assignment. "
                                + "Batch stage: " + batchStage
                                + ", Application stage: " + applicationStage
                );
            }
// Prevent assignment before Admin handover
// and prevent cross-Team-Lead candidate assignment.

            if (latestBatch.getDroppedDate() != null
                    || latestBatch.getBatch() == null
                    || !currentPersonId.equals(
                    latestBatch.getBatch().getSalesTeamLeadPersonId()
            )) {

                throw HttpException.badRequest(
                        "Candidate " + studentPersonId +
                                " has not been handed over to your Team Lead account."
                );
            }

            if (studentApplication.getApplicationStage() != null
                    && "DROPPED".equalsIgnoreCase(
                    studentApplication.getApplicationStage()
                            .getApplicationStageName()
            )) {

                throw HttpException.badRequest(
                        "Dropped candidates cannot be assigned to Sales."
                );
            }
            boolean previouslyAssigned =
                    assignmentRepository.existsByStudentPersonId(
                            studentPersonId
                    );

            if (previouslyAssigned) {
                throw HttpException.conflict(
                        "Candidate " + studentPersonId +
                                " has already been assigned to Sales. " +
                                "Use the lifecycle reassignment process instead."
                );
            }


            Person student = studentApplication.getPerson();

            LocalDateTime assignedAt = UtcDateTime.now();

            SalesStudentAssignment assignment =
                    SalesStudentAssignment.builder()
                            .student(student)
                            .salesEmployee(salesEmployee.getPerson())
                            .assignedBy(assignedBy)
                            .assignmentStatus(SalesAssignmentStatus.ACTIVE)
                            .assignedAt(assignedAt)
                            .lifecyclePhase(
                                    SalesAssignmentLifecyclePhase.INITIAL_90
                            )
                            .lifecycleCycleNumber(1)
                            .lifecycleDueAt(assignedAt.plusDays(90))
                            .profileReconfirmationRequired(false)
                            .build();

            assignmentRepository.save(assignment);
            notificationService.notifySalesCandidateAssigned(
                    salesEmployee,
                    studentApplication
            );

            assignedCount++;
        }

        return new SalesAssignmentResponse(
                assignedCount,
                salesEmployee.getPersonId(),
                assignedCount + " student(s) assigned successfully."
        );
    }


    @Override
    @Transactional(readOnly = true)
    public SalesDashboardResponse getEmployeeDashboard() {

        // Added by Shweta - Sales employee dashboard
        Employee currentEmployee = currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        Long employeePersonId = currentEmployee.getPersonId();

        List<SalesStudentAssignment> assignments =
                assignmentRepository
                        .findBySalesEmployeePersonIdAndAssignmentStatusOrderByAssignedAtAsc(
                                employeePersonId,
                                SalesAssignmentStatus.ACTIVE
                        );

        long assignedCount = assignments.size();

        long availableCapacity =
                Math.max(
                        MAX_STUDENTS_PER_SALES_EMPLOYEE - assignedCount,
                        0
                );
// Added by Shweta - 2026-10-26
// Count only interviews belonging to the current assignment cycle.
        List<Long> assignmentIds = assignments.stream()
                .map(SalesStudentAssignment::getSalesStudentAssignmentId)
                .toList();

        Map<Long, SalesInterviewRoundCount> interviewCountsByAssignment =
                new HashMap<>();

        if (!assignmentIds.isEmpty()) {

            List<Object[]> countRows =
                    salesInterviewRepository
                            .findInterviewRoundCountsByAssignmentIds(
                                    assignmentIds,
                                    SalesInterviewStatus.CANCELLED
                            );

            for (Object[] row : countRows) {

                Long assignmentId =
                        ((Number) row[0]).longValue();

                interviewCountsByAssignment.put(
                        assignmentId,
                        new SalesInterviewRoundCount(
                                ((Number) row[1]).longValue(),
                                ((Number) row[2]).longValue(),
                                ((Number) row[3]).longValue(),
                                ((Number) row[4]).longValue(),
                                ((Number) row[5]).longValue(),
                                ((Number) row[6]).longValue()
                        )
                );
            }
        }

        /*
         * Added by Shweta - Sales employee dashboard candidate list
         */
        List<SalesAssignedStudentResponse> students =
                assignments.stream()
                        .map(assignment -> {

                            Person student =
                                    assignment.getStudent();

                            String studentName =
                                    buildStudentName(student);


                            SalesStudentProfile profile =
                                    salesStudentProfileRepository
                                            .findByAssignmentSalesStudentAssignmentId(
                                                    assignment.getSalesStudentAssignmentId()
                                            )
                                            .orElse(null);


                            // Added by Shweta - 2026-10-24
                            boolean profileCreated =
                                    isCurrentAssignmentProfileComplete(
                                            assignment,
                                            profile
                                    );
                            // Added by Shweta - 2026-10-26
                            SalesInterviewRoundCount counts =
                                    interviewCountsByAssignment.getOrDefault(
                                            assignment.getSalesStudentAssignmentId(),
                                            SalesInterviewRoundCount.empty()
                                    );

                            // Added by Shweta - 2026-10-26
// Expose the active assignment ID for current-cycle interview history.

                            SalesAssignedStudentResponse response =
                                    new SalesAssignedStudentResponse(
                                            student.getPersonId(),
                                            studentName,
                                            assignment.getAssignedAt(),
                                            assignment.getAssignmentStatus().name(),
                                            profileCreated,
                                            profileCreated ? profile.getSalesEmail() : null,
                                            profileCreated ? profile.getSalesPhone() : null,
                                            counts.recruiterCallCount(),
                                            counts.assessmentCount(),
                                            counts.technicalCount(),
                                            counts.managerialCount(),
                                            counts.hrCount(),
                                            counts.finalCount()
                                    );

                            response.setSalesStudentAssignmentId(
                                    assignment.getSalesStudentAssignmentId()
                            );

                            return response;
                        })
                        .toList();

        return new SalesDashboardResponse(
                0L,
                0L,
                0L,
                List.of(),
                assignedCount,
                availableCapacity,
                MAX_STUDENTS_PER_SALES_EMPLOYEE,
                students
        );
    }

    @Override
    @Transactional(readOnly = true)
    public SalesStudentProfileResponse getStudentSalesProfile(
            Long studentPersonId
    ) {

        // Added by Shweta - 2026-10-26
        SalesStudentAssignment assignment =
                getCurrentSalesAssignment(studentPersonId);

        Person student = personRepository
                .findById(studentPersonId)
                .orElseThrow(() ->
                        HttpException.notFound(
                                "Student not found."
                        )
                );

        SalesStudentProfile profile =
                salesStudentProfileRepository
                        .findByAssignmentSalesStudentAssignmentId(
                                assignment.getSalesStudentAssignmentId()
                        )
                        .orElse(null);

        return buildSalesStudentProfileResponse(
                student,
                profile
        );
    }

    // Added by Shweta - View Sales student resume
    @Override
    @Transactional(readOnly = true)
    public org.springframework.http.ResponseEntity<byte[]> viewStudentSalesResume(
            Long studentPersonId
    ) {
        Employee currentEmployee = currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        validateAssignedStudent(
                studentPersonId,
                currentEmployee.getPersonId()
        );


        SalesStudentAssignment assignment =
                getCurrentSalesAssignment(studentPersonId);

        SalesStudentProfile profile =
                salesStudentProfileRepository
                        .findByAssignmentSalesStudentAssignmentId(
                                assignment.getSalesStudentAssignmentId()
                        )
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Current assignment Sales profile not found."
                                )
                        );


        PersonDocument resume =
                profile.getSalesResumeDocument();

        if (resume == null
                || resume.getStorageKey() == null
                || resume.getStorageKey().isBlank()) {
            throw HttpException.notFound("Sales resume not found.");
        }

        String contentType = resume.getContentType();

        if (contentType == null || contentType.isBlank()) {
            contentType = "application/octet-stream";
        }

        String fileName = resume.getFileName() == null
                ? "resume"
                : resume.getFileName();

        return org.springframework.http.ResponseEntity.ok()
                .header(
                        org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        org.springframework.http.ContentDisposition
                                .inline()
                                .filename(fileName)
                                .build()
                                .toString()
                )
                .header("X-Content-Type-Options", "nosniff")
                .contentType(
                        org.springframework.http.MediaType.parseMediaType(
                                contentType
                        )
                )
                .body(readS3File(resume.getStorageKey()));
    }

    @Override
    @Transactional
    public SalesStudentProfileResponse createStudentSalesProfile(
            Long studentPersonId,
            SalesStudentProfileRequest request,
            MultipartFile resume
    ) {

        // Added by Shweta - 2026-10-26
        SalesStudentAssignment assignment =
                getCurrentSalesAssignment(studentPersonId);

        if (request == null) {
            throw HttpException.badRequest(
                    "Sales student profile data is required."
            );
        }

        Long assignmentId =
                assignment.getSalesStudentAssignmentId();

        if (salesStudentProfileRepository
                .existsByAssignmentSalesStudentAssignmentId(
                        assignmentId
                )) {

            throw HttpException.conflict(
                    "Sales profile already exists for this assignment."
            );
        }

        // Fresh resume is mandatory for every assignment.
        validateResume(resume);

        Person student = personRepository
                .findById(studentPersonId)
                .orElseThrow(() ->
                        HttpException.notFound(
                                "Student not found."
                        )
                );

        PersonDocument resumeDocument =
                createSalesResumeDocument(
                        student,
                        resume
                );

        saveOrUpdateCurrentAddress(
                student,
                request.getCurrentAddress()
        );

        SalesStudentProfile profile =
                SalesStudentProfile.builder()
                        .student(student)
                        .assignment(assignment)
                        .salesEmail(
                                request.getSalesEmail() == null
                                        ? null
                                        : request.getSalesEmail().trim()
                        )
                        .salesPhone(
                                request.getSalesPhone() == null
                                        ? null
                                        : request.getSalesPhone().trim()
                        )
                        .salesLinkedinUrl(
                                normalizeLinkedIn(
                                        request.getSalesLinkedinUrl()
                                )
                        )
                        .salesResumeDocument(resumeDocument)
                        .build();

        SalesStudentProfile savedProfile =
                salesStudentProfileRepository.save(profile);

        // Fresh profile successfully completed.
        assignment.setProfileReconfirmationRequired(false);
        assignmentRepository.save(assignment);

        notificationService.resolveSalesProfileNotifications(
                studentPersonId
        );

        return buildSalesStudentProfileResponse(
                student,
                savedProfile
        );
    }


    @Override
    public SalesStudentProfileResponse updateStudentSalesProfile(
            Long studentPersonId,
            SalesStudentProfileRequest request,
            MultipartFile resume
    ) {
        Employee currentEmployee = currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized("Authenticated Sales employee not found.");
        }

        validateAssignedStudent(studentPersonId, currentEmployee.getPersonId());

        if (request == null) {
            throw HttpException.badRequest("Sales student profile data is required.");
        }


// Added by Shweta - 2026-10-26
        SalesStudentAssignment activeAssignment =
                getCurrentSalesAssignment(studentPersonId);

        SalesStudentProfile profile =
                salesStudentProfileRepository
                        .findByAssignmentSalesStudentAssignmentId(
                                activeAssignment.getSalesStudentAssignmentId()
                        )
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Current assignment Sales profile not found."
                                )
                        );


        profile.setSalesEmail(request.getSalesEmail() == null ? null : request.getSalesEmail().trim());
        profile.setSalesPhone(request.getSalesPhone() == null ? null : request.getSalesPhone().trim());
        profile.setSalesLinkedinUrl(normalizeLinkedIn(request.getSalesLinkedinUrl()));
        saveOrUpdateCurrentAddress(
                profile.getStudent(),
                request.getCurrentAddress()
        );
        // Added by Shweta - 2026-11-04
        if (resume != null && !resume.isEmpty()) {

            validateResume(resume);

            PersonDocument oldResume = profile.getSalesResumeDocument();

            PersonDocument newResume =
                    createSalesResumeDocument(
                            profile.getStudent(),
                            resume
                    );

            profile.setSalesResumeDocument(newResume);

            if (oldResume != null) {
                personDocumentRepository.delete(oldResume);
            }
        }

        SalesStudentProfile savedProfile = salesStudentProfileRepository.save(profile);

        if (Boolean.TRUE.equals(
                activeAssignment.getProfileReconfirmationRequired()
        )) {
            activeAssignment.setProfileReconfirmationRequired(false);
            assignmentRepository.save(activeAssignment);
        }


        return buildSalesStudentProfileResponse(profile.getStudent(), savedProfile);
    }

    private void validateAssignedStudent(Long studentPersonId, Long salesEmployeePersonId) {
        assignmentRepository.findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
                studentPersonId,
                salesEmployeePersonId,
                SalesAssignmentStatus.ACTIVE
        ).orElseThrow(() -> HttpException.forbidden("This student is not assigned to you."));
    }
    // Added by Shweta - 2026-11-04
    private PersonDocument createSalesResumeDocument(
            Person student,
            MultipartFile resume
    ) {
        String storageKey = fileStorageService.upload(
                resume,
                "sales-resumes/" + student.getPersonId()
        );

        try {
            PersonDocument document = PersonDocument.builder()
                    .person(student)
                    .documentType("SALES_RESUME")
                    .fileName(resume.getOriginalFilename())
                    .storageKey(storageKey)
                    .contentType(resume.getContentType())
                    .fileSize(resume.getSize())
                    .build();

            return personDocumentRepository.save(document);

        } catch (RuntimeException ex) {
            try {
                fileStorageService.delete(storageKey);
            } catch (RuntimeException cleanupException) {
                ex.addSuppressed(cleanupException);
            }
            throw ex;
        }
    }

    private void validateResume(MultipartFile resume) {
        if (resume == null || resume.isEmpty()) {
            throw HttpException.badRequest("Sales resume is required.");
        }

        if (resume.getSize() > 5 * 1024 * 1024) {
            throw HttpException.badRequest("Resume size cannot exceed 5 MB.");
        }

        String contentType = resume.getContentType();

        boolean supportedType = "application/pdf".equalsIgnoreCase(contentType)
                || "application/msword".equalsIgnoreCase(contentType)
                || "application/vnd.openxmlformats-officedocument.wordprocessingml.document".equalsIgnoreCase(contentType);

        if (!supportedType) {
            throw HttpException.badRequest("Resume must be a PDF, DOC, or DOCX file.");
        }
    }

    private String normalizeLinkedIn(String linkedinUrl) {
        if (linkedinUrl == null || linkedinUrl.isBlank()) {
            return null;
        }

        String value = linkedinUrl.trim();

        if (!value.startsWith("https://www.linkedin.com/") && !value.startsWith("https://linkedin.com/")) {
            throw HttpException.badRequest("Please enter a valid LinkedIn URL.");
        }

        return value;
    }

    private SalesStudentProfileResponse buildSalesStudentProfileResponse(
            Person student,
            SalesStudentProfile profile
    ) {
        String studentName = buildStudentName(student);
        String primaryEmail =
                getPrimaryEmail(student);

// Added by Shweta - 02 Oct 2026
        String primaryPhone =
                getPrimaryPhone(student);

        /*
         * Sales profile exposes only city/state, not full personal address.
         */
        PersonAddress currentAddress = student.getAddresses()
                .stream()
                .filter(address -> address.getAddressType() != null
                        && "CURRENT".equalsIgnoreCase(address.getAddressType().getAddressTypeName()))
                .findFirst()
                .orElseGet(() -> student.getAddresses().stream().findFirst().orElse(null));

        String location = buildLocation(currentAddress);
        PersonAddressDto currentAddressDto =
                mapCurrentAddressToDto(
                        currentAddress
                );

        List<EducationRequest> education = student.getEducations()
                .stream()
                .map(item -> {
                    EducationRequest response = new EducationRequest();
                    response.setQualification(item.getQualification());
                    response.setInstituteName(item.getInstituteName());
                    response.setFieldOfStudy(item.getFieldOfStudy());
                    response.setPassingYear(item.getPassingYear() == null ? null : String.valueOf(item.getPassingYear()));
                    return response;
                })
                .toList();
        // Added by Shweta - 03 Oct 2026
        List<PersonVisaDto> visas = student.getVisas()
                .stream()
                .map(item -> {
                    PersonVisaDto response = new PersonVisaDto();

                    response.setPersonVisaId(
                            item.getPersonVisaId()
                    );

                    response.setVisaType(
                            item.getVisaType()
                    );

                    response.setEadType(
                            item.getEadType()
                    );

                    response.setOtherEadType(
                            item.getOtherEadType()
                    );

                    response.setVisaExpiryDate(
                            item.getVisaExpiryDate()
                    );

                    return response;
                })
                .toList();

        Long profileId = profile == null ? null : profile.getSalesStudentProfileId();
        String salesEmail = profile == null ? null : profile.getSalesEmail();
        String salesPhone = profile == null ? null : profile.getSalesPhone();
        String linkedin = profile == null ? null : profile.getSalesLinkedinUrl();

        Long resumeId = (profile == null || profile.getSalesResumeDocument() == null)
                ? null
                : profile.getSalesResumeDocument().getPersonDocumentId();

        String resumeFileName = (profile == null || profile.getSalesResumeDocument() == null)
                ? null
                : profile.getSalesResumeDocument().getFileName();
        // Added by Shweta - Sales ID proof
        PersonDocument idProofDocument = personDocumentRepository
                .findByPersonPersonId(student.getPersonId())
                .stream()
                .filter(document ->
                        "ID_PROOF".equalsIgnoreCase(
                                document.getDocumentType()
                        )
                )
                .findFirst()
                .orElse(null);

        Long idProofId = idProofDocument == null
                ? null
                : idProofDocument.getPersonDocumentId();

        String idProofFileName = idProofDocument == null
                ? null
                : idProofDocument.getFileName();

        return new SalesStudentProfileResponse(
                profileId,
                student.getPersonId(),
                studentName,
                location,
                primaryEmail,
                primaryPhone,
                education,
                currentAddressDto,
                visas,
                salesEmail,
                salesPhone,
                linkedin,
                resumeId,
                resumeFileName,
                idProofId,
                idProofFileName
        );
    }

    private String buildStudentName(Person student) {
        return ((student.getFirstName() == null ? "" : student.getFirstName())
                + " "
                + (student.getMiddleName() == null ? "" : student.getMiddleName())
                + " "
                + (student.getLastName() == null ? "" : student.getLastName())
        ).trim().replaceAll("\\s+", " ");
    }

    private String buildLocation(PersonAddress address) {

        if (address == null) {
            return null;
        }

        List<String> parts = new ArrayList<>();

        if (address.getCity() != null &&
                !address.getCity().isBlank()) {

            parts.add(address.getCity());
        }

        if (address.getState() != null &&
                !address.getState().isBlank()) {

            parts.add(address.getState());
        }

        return String.join(", ", parts);
    }

    // Added by Shweta - Sales current address
    private PersonAddressDto mapCurrentAddressToDto(
            PersonAddress address
    ) {

        if (address == null) {
            return null;
        }

        PersonAddressDto dto =
                new PersonAddressDto();

        dto.setAddressId(
                address.getAddressId()
        );

        dto.setAddressLine1(
                address.getAddressLine1()
        );

        dto.setAddressLine2(
                address.getAddressLine2()
        );

        dto.setCity(
                address.getCity()
        );

        dto.setState(
                address.getState()
        );

        dto.setCountry(
                address.getCountry()
        );

        dto.setZipCode(
                address.getZipcode()
        );

        if (address.getAddressType() != null) {

            dto.setAddressTypeId(
                    address.getAddressType()
                            .getAddressTypeId()
            );

            dto.setAddressTypeName(
                    address.getAddressType()
                            .getAddressTypeName()
            );
        }

        return dto;
    }
    // Added by Shweta - 02 Oct 2026
    private String getPrimaryEmail(Person person) {

        if (person == null) {
            return null;
        }

        ContactTypeMaster type =
                contactTypeMasterRepository
                        .findByContactTypeName(
                                "PRIMARY_EMAIL"
                        )
                        .orElse(null);

        if (type == null) {
            return null;
        }

        return personContactRepository
                .findByPersonAndContactType(
                        person,
                        type
                )
                .map(PersonContact::getContactValue)
                .orElse(null);
    }


    // Added by Shweta - 02 Oct 2026
    private String getPrimaryPhone(Person person) {

        if (person == null) {
            return null;
        }

        ContactTypeMaster type =
                contactTypeMasterRepository
                        .findByContactTypeName(
                                "PRIMARY_PHONE"
                        )
                        .orElse(null);

        if (type == null) {
            return null;
        }

        return personContactRepository
                .findByPersonAndContactType(
                        person,
                        type
                )
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    // interview scheduler code
    @Override
    @Transactional(
            isolation = org.springframework.transaction.annotation.Isolation.SERIALIZABLE
    )
    public SalesInterviewResponse scheduleInterview(
            SalesInterviewRequest request
    ) {

        Employee currentEmployee =
                currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        Long salesPersonId = currentEmployee.getPersonId();

        SalesStudentAssignment currentAssignment =
                assignmentRepository
                        .findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
                                request.studentPersonId(),
                                salesPersonId,
                                SalesAssignmentStatus.ACTIVE
                        )
                        .orElseThrow(() ->
                                HttpException.forbidden(
                                        "This candidate is not actively assigned to you."
                                )
                        );

        boolean currentProfileExists =
                salesStudentProfileRepository
                        .existsByAssignmentSalesStudentAssignmentId(
                                currentAssignment.getSalesStudentAssignmentId()
                        );

        if (!currentProfileExists
                || Boolean.TRUE.equals(
                currentAssignment.getProfileReconfirmationRequired()
        )) {

            throw HttpException.badRequest(
                    "Please create the fresh Sales profile before scheduling an interview."
            );
        }


// Keep your existing code from here onwards.
        Person student = personRepository.findById(
                request.studentPersonId()
        ).orElseThrow(() ->
                HttpException.notFound(
                        "Student not found."
                )
        );


        String companyName =
                request.clientCompanyName().trim();

        if (companyName.isBlank()) {
            throw HttpException.badRequest(
                    "Client company name is required."
            );
        }

        LocalDateTime scheduledStart =
                request.scheduledStart();

        if (scheduledStart.isBefore(UtcDateTime.now())) {
            throw HttpException.badRequest(
                    "Interview must be scheduled for a future time."
            );
        }

        final int INTERVIEW_DURATION_MINUTES = 60;
        final int ROOM_BUFFER_MINUTES = 15;

        LocalDateTime scheduledEnd =
                scheduledStart.plusMinutes(
                        INTERVIEW_DURATION_MINUTES
                );

        LocalDateTime roomReservedFrom =
                scheduledStart.minusMinutes(
                        ROOM_BUFFER_MINUTES
                );

        List<SalesInterviewStatus> activeStatuses =
                List.of(
                        SalesInterviewStatus.SCHEDULED,
                        SalesInterviewStatus.COMPLETED,
                        SalesInterviewStatus.NO_SHOW
                );

        boolean roomConflict =
                salesInterviewRepository.existsRoomConflict(
                        roomReservedFrom,
                        scheduledEnd,
                        activeStatuses
                );

        if (roomConflict) {
            throw HttpException.conflict(
                    "The interview room is not available for the selected time. " +
                            "Please select another available slot."
            );
        }

        SalesInterview interview =
                SalesInterview.builder()
                        .student(student)
                        .salesPerson(currentEmployee.getPerson())
                        .assignment(currentAssignment)
                        .clientCompanyName(companyName)
                        .roundType(request.roundType())
                        .interviewMode(request.interviewMode())
                        .scheduledStart(scheduledStart)
                        .scheduledEnd(scheduledEnd)
                        .status(
                                SalesInterviewStatus.SCHEDULED
                        )
                        .result("PENDING")
                        .build();

        SalesInterview saved =
                salesInterviewRepository.save(interview);

        return buildSalesInterviewResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public SalesInterviewAvailabilityResponse getInterviewAvailability(
            LocalDate date
    ) {

        if (date == null) {
            throw HttpException.badRequest(
                    "Date is required."
            );
        }

        LocalDateTime dayStart =
                date.atStartOfDay();

        LocalDateTime dayEnd =
                date.plusDays(1).atStartOfDay();

        List<SalesInterview> interviews =
                salesInterviewRepository.findInterviewsForDay(
                        dayStart,
                        dayEnd
                );

        List<SalesInterviewResponse> responses =
                interviews.stream()
                        .map(this::buildSalesInterviewResponse)
                        .toList();

        List<String> availableSlots =
                calculateAvailableSlots(
                        date,
                        interviews
                );

        return new SalesInterviewAvailabilityResponse(
                date,
                responses,
                availableSlots
        );
    }

    private List<String> calculateAvailableSlots(
            LocalDate date,
            List<SalesInterview> interviews
    ) {

        final int INTERVIEW_DURATION_MINUTES = 60;
        final int ROOM_BUFFER_MINUTES = 15;

        LocalTime openingTime =
                LocalTime.of(9, 0);

        LocalTime closingTime =
                LocalTime.of(18, 0);

        List<String> slots = new ArrayList<>();

        LocalTime current =
                openingTime;

        while (!current.plusMinutes(
                INTERVIEW_DURATION_MINUTES
        ).isAfter(closingTime)) {

            LocalDateTime start =
                    LocalDateTime.of(
                            date,
                            current
                    );

            LocalDateTime end =
                    start.plusMinutes(
                            INTERVIEW_DURATION_MINUTES
                    );

            LocalDateTime reservedFrom =
                    start.minusMinutes(
                            ROOM_BUFFER_MINUTES
                    );

            boolean conflict =
                    interviews.stream()
                            .filter(interview ->
                                    interview.getStatus()
                                            == SalesInterviewStatus.SCHEDULED
                            )
                            .anyMatch(interview ->
                                    interview.getScheduledStart()
                                            .isBefore(end)
                                            &&
                                            interview.getScheduledEnd()
                                                    .isAfter(reservedFrom)
                            );

            if (!conflict) {
                slots.add(
                        current.toString()
                );
            }

            current =
                    current.plusMinutes(15);
        }

        return slots;
    }

    @Override
    @Transactional(readOnly = true)
    public List<SalesInterviewResponse> getStudentInterviewHistory(
            Long studentPersonId
    ) {

        Employee currentEmployee =
                currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        validateAssignedStudent(
                studentPersonId,
                currentEmployee.getPersonId()
        );

        return salesInterviewRepository
                .findStudentInterviewHistory(studentPersonId)
                .stream()
                .map(this::buildSalesInterviewResponse)
                .toList();
    }
    // Added by Shweta - 03 Oct 2026
    @Override
    public SalesInterviewResponse completeInterview(
            Long interviewId,
            SalesInterviewResult result
    ) {

        Employee currentEmployee =
                currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        SalesInterview interview =
                salesInterviewRepository.findById(interviewId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Interview not found."
                                )
                        );

        if (!interview.getSalesPerson()
                .getPersonId()
                .equals(currentEmployee.getPersonId())) {

            throw HttpException.forbidden(
                    "You are not allowed to update this interview."
            );
        }

        if (interview.getStatus()
                != SalesInterviewStatus.SCHEDULED) {

            throw HttpException.badRequest(
                    "Only scheduled interviews can be completed."
            );
        }

        if (result == null) {
            throw HttpException.badRequest(
                    "Interview result is required."
            );
        }

        interview.setStatus(
                SalesInterviewStatus.COMPLETED
        );

        interview.setResult(result.name());

        SalesInterview saved =
                salesInterviewRepository.save(interview);
        notificationService.resolveSalesInterviewNotification(interviewId);
        return buildSalesInterviewResponse(saved);
    }
    // Added by Shweta - 03 Oct 2026
    @Override
    public void cancelInterview(Long interviewId) {

        Employee currentEmployee =
                currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        SalesInterview interview =
                salesInterviewRepository.findById(interviewId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Interview not found."
                                )
                        );

        if (!interview.getSalesPerson()
                .getPersonId()
                .equals(currentEmployee.getPersonId())) {

            throw HttpException.forbidden(
                    "You are not allowed to cancel this interview."
            );
        }

        if (interview.getStatus()
                != SalesInterviewStatus.SCHEDULED) {

            throw HttpException.badRequest(
                    "Only scheduled interviews can be cancelled."
            );
        }
        notificationService.resolveSalesInterviewNotification(interviewId);
        interview.setStatus(
                SalesInterviewStatus.CANCELLED
        );

        interview.setResult("PENDING");

        salesInterviewRepository.save(interview);
    }
    // Added by Shweta - 03 Oct 2026
    private SalesInterviewResponse buildSalesInterviewResponse(
            SalesInterview interview
    ) {

        Person student =
                interview.getStudent();

        Person salesPerson =
                interview.getSalesPerson();

        String studentName =
                (
                        student.getFirstName()
                                + " "
                                + (
                                student.getLastName() == null
                                        ? ""
                                        : student.getLastName()
                        )
                ).trim();

        String salesPersonName =
                (
                        salesPerson.getFirstName()
                                + " "
                                + (
                                salesPerson.getLastName() == null
                                        ? ""
                                        : salesPerson.getLastName()
                        )
                ).trim();

        LocalDateTime roomReservedFrom =
                interview.getScheduledStart() != null
                        ? interview.getScheduledStart().minusMinutes(15)
                        : null;

        return new SalesInterviewResponse(
                interview.getInterviewId(),
                student.getPersonId(),
                studentName,
                salesPerson.getPersonId(),
                salesPersonName,
                interview.getClientCompanyName(),
                interview.getRoundType(),
                interview.getInterviewMode(),
                interview.getScheduledStart(),
                interview.getScheduledEnd(),
                roomReservedFrom,
                interview.getStatus(),
                interview.getResult()
        );
    }
    // Added by Shweta - Sales current address
    private void saveOrUpdateCurrentAddress(
            Person student,
            PersonAddressDto dto
    ) {

        if (student == null) {
            throw HttpException.badRequest(
                    "Student information is required."
            );
        }

        if (dto == null) {
            throw HttpException.badRequest(
                    "Current address is required."
            );
        }

        if (dto.getCity() == null || dto.getCity().isBlank()) {
            throw HttpException.badRequest(
                    "Current address city is required."
            );
        }

        if (dto.getState() == null || dto.getState().isBlank()) {
            throw HttpException.badRequest(
                    "Current address state is required."
            );
        }

        if (dto.getCountry() == null || dto.getCountry().isBlank()) {
            throw HttpException.badRequest(
                    "Current address country is required."
            );
        }

        if (dto.getZipCode() == null || dto.getZipCode().isBlank()) {
            throw HttpException.badRequest(
                    "Current address zip code is required."
            );
        }

        AddressTypeMaster currentAddressType =
                addressTypeMasterRepository
                        .findByAddressTypeNameIgnoreCase("CURRENT")
                        .orElseThrow(() ->
                                HttpException.badRequest(
                                        "CURRENT address type is not configured."
                                )
                        );

        PersonAddress currentAddress =
                student.getAddresses()
                        .stream()
                        .filter(address ->
                                address.getAddressType() != null
                                        && address.getAddressType()
                                        .getAddressTypeName()
                                        .equalsIgnoreCase("CURRENT")
                        )
                        .findFirst()
                        .orElse(null);

        if (currentAddress == null) {

            currentAddress = new PersonAddress();

            currentAddress.setPerson(student);

            currentAddress.setAddressType(
                    currentAddressType
            );
        }

        currentAddress.setAddressLine1(
                normalizeAddressValue(
                        dto.getAddressLine1()
                )
        );

        currentAddress.setAddressLine2(
                normalizeAddressValue(
                        dto.getAddressLine2()
                )
        );

        currentAddress.setCity(
                dto.getCity().trim()
        );

        currentAddress.setState(
                dto.getState().trim()
        );

        currentAddress.setCountryMaster(resolveAddressCountry(dto.getCountry()));

        currentAddress.setZipcode(
                dto.getZipCode().trim()
        );

        PersonAddress savedAddress =
                personAddressRepository.save(
                        currentAddress
                );

        if (currentAddress.getAddressId() == null) {
            student.getAddresses().add(savedAddress);
        }
    }
    // Added by Shweta - Sales current address
    private String normalizeAddressValue(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    // Added by Shweta - Sales ID proof upload
    @Override
    public SalesStudentProfileResponse uploadStudentIdProof(
            Long studentPersonId,
            MultipartFile file
    ) {

        Employee currentEmployee =
                currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        validateAssignedStudent(
                studentPersonId,
                currentEmployee.getPersonId()
        );

        if (file == null || file.isEmpty()) {
            throw HttpException.badRequest(
                    "ID proof file is required."
            );
        }

        Person student =
                personRepository.findById(studentPersonId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Student not found."
                                )
                        );

        boolean existingIdProof =
                personDocumentRepository
                        .findByPersonPersonId(studentPersonId)
                        .stream()
                        .anyMatch(document ->
                                "ID_PROOF".equalsIgnoreCase(
                                        document.getDocumentType()
                                )
                        );

        if (existingIdProof) {
            throw HttpException.conflict(
                    "ID proof already exists for this student."
            );
        }

        // Added by Shweta - 2026-11-04
        String storageKey = fileStorageService.upload(
                file,
                "sales-id-proofs/" + student.getPersonId()
        );

        try {
            PersonDocument document = PersonDocument.builder()
                    .person(student)
                    .documentType("ID_PROOF")
                    .fileName(file.getOriginalFilename())
                    .storageKey(storageKey)
                    .contentType(file.getContentType())
                    .fileSize(file.getSize())
                    .build();

            personDocumentRepository.save(document);

        } catch (RuntimeException ex) {
            try {
                fileStorageService.delete(storageKey);
            } catch (RuntimeException cleanupException) {
                ex.addSuppressed(cleanupException);
            }
            throw ex;
        }


// Added by Shweta - 2026-10-26
        SalesStudentAssignment activeAssignment =
                getCurrentSalesAssignment(studentPersonId);

        SalesStudentProfile profile =
                salesStudentProfileRepository
                        .findByAssignmentSalesStudentAssignmentId(
                                activeAssignment.getSalesStudentAssignmentId()
                        )
                        .orElse(null);


        return buildSalesStudentProfileResponse(
                student,
                profile
        );
    }
    // Added by Shweta - Sales contact-only update
    @Override
    @Transactional
    public SalesStudentProfileResponse updateStudentSalesContact(
            Long studentPersonId,
            SalesStudentContactRequest request
    ) {
        Employee currentEmployee = currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        validateAssignedStudent(
                studentPersonId,
                currentEmployee.getPersonId()
        );


// Added by Shweta - 2026-10-26
        SalesStudentAssignment activeAssignment =
                getCurrentSalesAssignment(studentPersonId);

        SalesStudentProfile profile =
                salesStudentProfileRepository
                        .findByAssignmentSalesStudentAssignmentId(
                                activeAssignment.getSalesStudentAssignmentId()
                        )
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Current assignment Sales profile not found."
                                )
                        );


        profile.setSalesEmail(request.getSalesEmail().trim());
        profile.setSalesPhone(request.getSalesPhone().trim());

        SalesStudentProfile savedProfile =
                salesStudentProfileRepository.save(profile);

        return buildSalesStudentProfileResponse(
                profile.getStudent(),
                savedProfile
        );
    }

    // Added by Shweta - View Sales student ID proof
    @Override
    @Transactional(readOnly = true)
    public org.springframework.http.ResponseEntity<byte[]> viewStudentSalesIdProof(
            Long studentPersonId
    ) {
        Employee currentEmployee = currentUserService.getCurrentEmployee();

        if (currentEmployee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        validateAssignedStudent(
                studentPersonId,
                currentEmployee.getPersonId()
        );

        PersonDocument idProof = personDocumentRepository
                .findByPersonPersonId(studentPersonId)
                .stream()
                .filter(document ->
                        "ID_PROOF".equalsIgnoreCase(
                                document.getDocumentType()
                        )
                )
                .findFirst()
                .orElseThrow(() ->
                        HttpException.notFound("Student ID proof not found.")
                );

        if (idProof.getStorageKey() == null
                || idProof.getStorageKey().isBlank()) {
            throw HttpException.notFound(
                    "Student ID proof file is not available."
            );
        }

        String contentType = idProof.getContentType();

        if (contentType == null || contentType.isBlank()) {
            contentType = "application/octet-stream";
        }

        String fileName = idProof.getFileName() == null
                ? "id-proof"
                : idProof.getFileName();

        return org.springframework.http.ResponseEntity.ok()
                .header(
                        org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        org.springframework.http.ContentDisposition
                                .inline()
                                .filename(fileName)
                                .build()
                                .toString()
                )
                .header("X-Content-Type-Options", "nosniff")
                .contentType(
                        org.springframework.http.MediaType.parseMediaType(
                                contentType
                        )
                )
                .body(readS3File(idProof.getStorageKey()));
    }


    // Added by Shweta - Team Lead assigned candidate monitoring
    @Override
    @Transactional(readOnly = true)
    public List<SalesAssignedStudentResponse> getTeamLeadAssignedCandidates() {
        return buildAssignedCandidateResponses(
                assignmentRepository.findByAssignmentStatusOrderByAssignedAtAsc(
                        SalesAssignmentStatus.ACTIVE
                )
        );
    }

    // Added by Shweta - Admin candidates filtered by selected Sales employee
    @Override
    @Transactional(readOnly = true)
    public List<SalesAssignedStudentResponse> getAdminAssignedCandidates(
            Long salesPersonId
    ) {
        if (salesPersonId == null
                || employeeRepository.findActiveSalesEmployees()
                .stream()
                .noneMatch(employee ->
                        salesPersonId.equals(employee.getPersonId()))) {
            throw HttpException.notFound("Active Sales employee not found.");
        }

        return buildAssignedCandidateResponses(
                assignmentRepository
                        .findBySalesEmployeePersonIdAndAssignmentStatusOrderByAssignedAtAsc(
                                salesPersonId,
                                SalesAssignmentStatus.ACTIVE
                        )
        );
    }

    // Added by Shweta - Admin read-only Sales interview history
    @Override
    @Transactional(readOnly = true)
    public List<SalesInterviewResponse> getAdminStudentInterviewHistory(
            Long salesPersonId,
            Long studentPersonId
    ) {
        if (salesPersonId == null || studentPersonId == null) {
            throw HttpException.badRequest(
                    "Sales employee and candidate are required."
            );
        }

        assignmentRepository
                .findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
                        studentPersonId,
                        salesPersonId,
                        SalesAssignmentStatus.ACTIVE
                )
                .orElseThrow(() -> HttpException.notFound(
                        "Candidate is not actively assigned to the selected Sales employee."
                ));

        return salesInterviewRepository
                .findStudentInterviewHistory(studentPersonId)
                .stream()
                .map(this::buildSalesInterviewResponse)
                .toList();
    }

    // Added by Shweta - Reusable candidate history response mapping
    private List<SalesAssignedStudentResponse> buildAssignedCandidateResponses(
            List<SalesStudentAssignment> assignments
    ) {
        if (assignments.isEmpty()) {
            return List.of();
        }

        List<Long> studentPersonIds = assignments.stream()
                .map(assignment -> assignment.getStudent().getPersonId())
                .distinct()
                .toList();
// Added by Shweta - 2026-10-26
// Team Lead monitoring must use assignment-cycle interviews.

        List<Long> assignmentIds = assignments.stream()
                .map(SalesStudentAssignment::getSalesStudentAssignmentId)
                .distinct()
                .toList();

        LocalDateTime now = UtcDateTime.now();

        List<SalesInterview> interviews =
                salesInterviewRepository
                        .findInterviewsByAssignmentIds(
                                assignmentIds,
                                SalesInterviewStatus.CANCELLED
                        );

        Map<Long, List<SalesInterview>> interviewsByAssignment =
                interviews.stream()
                        .collect(
                                java.util.stream.Collectors.groupingBy(
                                        interview ->
                                                interview.getAssignment()
                                                        .getSalesStudentAssignmentId(),
                                        LinkedHashMap::new,
                                        java.util.stream.Collectors.toList()
                                )
                        );
        return assignments.stream()
                .map(assignment -> {

                    Person student = assignment.getStudent();
                    Long studentPersonId = student.getPersonId();
                    Person salesEmployee = assignment.getSalesEmployee();

                    List<SalesInterview> studentInterviews =
                            interviewsByAssignment.getOrDefault(
                                    assignment.getSalesStudentAssignmentId(),
                                    List.of()
                            );

// Added by Shweta - 2026-10-26
                    boolean profileCreated =
                            salesStudentProfileRepository
                                    .existsByAssignmentSalesStudentAssignmentId(
                                            assignment.getSalesStudentAssignmentId()
                                    )
                                    && !Boolean.TRUE.equals(
                                    assignment.getProfileReconfirmationRequired()
                            );


                    long recruiterCallCount = countByRound(
                            studentInterviews,
                            SalesInterviewRoundType.RECRUITER_CALL
                    );

                    long assessmentCount = countByRound(
                            studentInterviews,
                            SalesInterviewRoundType.ASSESSMENT
                    );

                    long technicalCount = countByRound(
                            studentInterviews,
                            SalesInterviewRoundType.TECHNICAL
                    );

                    long managerialCount = countByRound(
                            studentInterviews,
                            SalesInterviewRoundType.MANAGERIAL
                    );

                    long hrCount = countByRound(
                            studentInterviews,
                            SalesInterviewRoundType.HR
                    );

                    long finalCount = countByRound(
                            studentInterviews,
                            SalesInterviewRoundType.FINAL
                    );

                    long completedInterviews = studentInterviews.stream()
                            .filter(interview ->
                                    interview.getStatus()
                                            == SalesInterviewStatus.COMPLETED)
                            .count();

                    long upcomingInterviews = studentInterviews.stream()
                            .filter(interview ->
                                    interview.getStatus()
                                            == SalesInterviewStatus.SCHEDULED)
                            .filter(interview ->
                                    interview.getScheduledStart() != null
                                            && !interview.getScheduledStart()
                                            .isBefore(now))
                            .count();

                    long feedbackPending = studentInterviews.stream()
                            .filter(interview ->
                                    interview.getStatus()
                                            == SalesInterviewStatus.COMPLETED)
                            .filter(interview ->
                                    "PENDING".equalsIgnoreCase(
                                            interview.getResult()
                                    ))
                            .count();

                    List<SalesInterviewResponse> interviewResponses =
                            studentInterviews.stream()
                                    .map(interview ->
                                            new SalesInterviewResponse(
                                                    interview.getInterviewId(),
                                                    studentPersonId,
                                                    buildStudentName(student),
                                                    interview.getSalesPerson() == null
                                                            ? null
                                                            : interview.getSalesPerson()
                                                              .getPersonId(),
                                                    interview.getSalesPerson() == null
                                                            ? null
                                                            : buildStudentName(
                                                            interview.getSalesPerson()
                                                    ),
                                                    interview.getClientCompanyName(),
                                                    interview.getRoundType(),
                                                    interview.getInterviewMode(),
                                                    interview.getScheduledStart(),
                                                    interview.getScheduledEnd(),
                                                    null,
                                                    interview.getStatus(),
                                                    interview.getResult()
                                            )
                                    )
                                    .toList();

                    // Added by Shweta - 2026-10-26
                    SalesAssignedStudentResponse response =
                            new SalesAssignedStudentResponse(
                                    studentPersonId,
                                    buildStudentName(student),
                                    assignment.getAssignedAt(),
                                    assignment.getAssignmentStatus().name(),
                                    profileCreated,
                                    salesEmployee.getPersonId(),
                                    buildStudentName(salesEmployee),
                                    recruiterCallCount,
                                    assessmentCount,
                                    technicalCount,
                                    managerialCount,
                                    hrCount,
                                    finalCount,
                                    studentInterviews.size(),
                                    completedInterviews,
                                    upcomingInterviews,
                                    feedbackPending,
                                    interviewResponses
                            );

                    response.setSalesStudentAssignmentId(
                            assignment.getSalesStudentAssignmentId()
                    );

                    return response;
                })
                .toList();
    }

    // Added by Shweta - Team Lead interview round counts
    private long countByRound(
            List<SalesInterview> interviews,
            SalesInterviewRoundType roundType
    ) {
        return interviews.stream()
                .filter(interview -> interview.getRoundType() == roundType)
                .count();
    }

    // Added by Shweta - 2026-10-24
// A previous-cycle profile must not count as completed
// when the current Sales assignment requires a fresh profile.
    private boolean isCurrentAssignmentProfileComplete(
            SalesStudentAssignment assignment,
            SalesStudentProfile profile
    ) {
        if (assignment == null || profile == null) {
            return false;
        }

        return !Boolean.TRUE.equals(
                assignment.getProfileReconfirmationRequired()
        );
    }

    // Added by Shweta - 2026-10-26
// Returns the active assignment owned by the logged-in Sales employee.
    private SalesStudentAssignment getCurrentSalesAssignment(
            Long studentPersonId
    ) {
        Employee employee =
                currentUserService.getCurrentEmployee();

        if (employee == null) {
            throw HttpException.unauthorized(
                    "Authenticated Sales employee not found."
            );
        }

        return assignmentRepository
                .findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
                        studentPersonId,
                        employee.getPersonId(),
                        SalesAssignmentStatus.ACTIVE
                )
                .orElseThrow(() ->
                        HttpException.forbidden(
                                "Candidate is not actively assigned to you."
                        )
                );


    }

    @Override
    @Transactional(readOnly = true)
    public List<SalesAssignedStudentResponse> getAdminInactiveCandidates(
            Long salesPersonId
    ) {
        if (salesPersonId == null) {
            throw HttpException.badRequest(
                    "Sales employee is required."
            );
        }

        boolean validEmployee =
                employeeRepository.findActiveSalesEmployees()
                        .stream()
                        .anyMatch(employee ->
                                salesPersonId.equals(employee.getPersonId())
                        );

        if (!validEmployee) {
            throw HttpException.notFound(
                    "Active Sales employee not found."
            );
        }

        List<SalesStudentAssignment> endedAssignments =
                assignmentRepository
                        .findBySalesEmployeePersonIdAndAssignmentStatusOrderByAssignedAtDesc(
                                salesPersonId,
                                SalesAssignmentStatus.ENDED
                        );

        return buildAssignedCandidateResponses(endedAssignments);
    }
    // Added by Shweta - 2026-10-26
    @Override
    @Transactional(readOnly = true)
    public List<SalesInterviewResponse> getAdminAssignmentInterviewHistory(
            Long salesPersonId,
            Long assignmentId
    ) {
        if (salesPersonId == null || assignmentId == null) {
            throw HttpException.badRequest(
                    "Sales employee and assignment are required."
            );
        }

        assignmentRepository
                .findBySalesStudentAssignmentIdAndSalesEmployeePersonId(
                        assignmentId,
                        salesPersonId
                )
                .orElseThrow(() ->
                        HttpException.notFound(
                                "Assignment not found for selected Sales employee."
                        )
                );

        return salesInterviewRepository
                .findInterviewHistoryByAssignmentId(assignmentId)
                .stream()
                .map(this::buildSalesInterviewResponse)
                .toList();
    }
    // Added by Shweta - 2026-10-27
    private Map<String, Object> toBatchHandoverResponse(Batch batch) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("batchId", batch.getBatchId());
        response.put("batchCode", batch.getBatchCode());
        response.put("batchName", batch.getBatchName());
        response.put("endDate", batch.getEndDate());

        response.put(
                "eligibleStudentCount",
                studentBatchRepository.countEligibleSalesHandoverStudents(
                        batch.getBatchId()
                )
        );

        response.put(
                "teamLeadPersonId",
                batch.getSalesTeamLeadPersonId()
        );

        response.put(
                "assignedAt",
                batch.getSalesHandoverAt()
        );

        String teamLeadName = null;

        if (batch.getSalesTeamLeadPersonId() != null) {

            teamLeadName = employeeRepository
                    .findActiveTeamLeads()
                    .stream()
                    .filter(employee ->
                            batch.getSalesTeamLeadPersonId()
                                    .equals(employee.getPersonId())
                    )
                    .map(employee -> {
                        var person = employee.getPerson();

                        return (
                                (person.getFirstName() == null
                                        ? ""
                                        : person.getFirstName())
                                        + " "
                                        + (person.getLastName() == null
                                        ? ""
                                        : person.getLastName())
                        ).trim();
                    })
                    .findFirst()
                    .orElse(null);
        }

        response.put("teamLeadName", teamLeadName);

        return response;
    }


    // Added by Shweta - 2026-10-27
    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPendingBatchHandovers() {

        return batchRepository
                .findPendingSalesHandoverBatches(
                        UtcDateTime.now().toLocalDate()
                )
                .stream()
                .filter(batch ->
                        studentBatchRepository
                                .countEligibleSalesHandoverStudents(
                                        batch.getBatchId()
                                ) > 0
                )
                .map(this::toBatchHandoverResponse)
                .toList();
    }


    // Added by Shweta - 2026-10-27
    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAssignedBatchHandovers() {

        return batchRepository
                .findAssignedSalesHandoverBatches()
                .stream()
                .map(this::toBatchHandoverResponse)
                .toList();
    }


    // Added by Shweta - 2026-10-27
    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getBatchHandoverTeamLeads() {

        return employeeRepository
                .findActiveTeamLeads()
                .stream()
                .map(employee -> {

                    Map<String, Object> response =
                            new LinkedHashMap<>();

                    var person = employee.getPerson();

                    String fullName = (
                            (person.getFirstName() == null
                                    ? ""
                                    : person.getFirstName())
                                    + " "
                                    + (person.getLastName() == null
                                    ? ""
                                    : person.getLastName())
                    ).trim();

                    response.put("personId", employee.getPersonId());
                    response.put("fullName", fullName);

                    return response;
                })
                .toList();
    }


    // Added by Shweta - 2026-10-27
    @Override
    @Transactional
    public void assignBatchToTeamLead(
            Long batchId,
            Long teamLeadPersonId
    ) {

        if (batchId == null || teamLeadPersonId == null) {
            throw HttpException.badRequest(
                    "Batch and Team Lead are required."
            );
        }

        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() ->
                        HttpException.notFound("Batch not found.")
                );

        if (batch.getSalesTeamLeadPersonId() != null) {
            throw HttpException.conflict(
                    "This batch has already been assigned to a Team Lead."
            );
        }

        if (batch.getEndDate() == null
                || !batch.getEndDate().isBefore(UtcDateTime.now().toLocalDate())) {

            throw HttpException.badRequest(
                    "Only completed batches can be assigned."
            );
        }

        boolean validTeamLead = employeeRepository
                .findActiveTeamLeads()
                .stream()
                .anyMatch(employee ->
                        teamLeadPersonId.equals(employee.getPersonId())
                );

        if (!validTeamLead) {
            throw HttpException.badRequest(
                    "Selected employee is not an active Team Lead."
            );
        }

        long eligibleCount =
                studentBatchRepository.countEligibleSalesHandoverStudents(
                        batchId
                );

        if (eligibleCount == 0) {
            throw HttpException.badRequest(
                    "No eligible course-completed candidates found."
            );
        }

        batch.setSalesTeamLeadPersonId(teamLeadPersonId);
        batch.setSalesHandoverAt(UtcDateTime.now());

        batchRepository.save(batch);
        notificationService.resolveBatchSalesHandoverNotifications(batchId);
    }
    private CountryMaster resolveAddressCountry(String countryName) {
        if (countryName == null || countryName.isBlank()) {
            throw new IllegalArgumentException("Address country is required.");
        }
        return countryMasterRepository.findByCountryNameIgnoreCase(countryName.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Country not found in country_master: " + countryName));
    }
    // Added by Shweta - 2026-11-04
    private byte[] readS3File(String storageKey) {

        if (storageKey == null || storageKey.isBlank()) {
            throw HttpException.notFound("File not found.");
        }

        try (InputStream inputStream =
                     fileStorageService.download(storageKey)) {

            return inputStream.readAllBytes();

        } catch (java.io.IOException ex) {
            throw new RuntimeException(
                    "Unable to read file from S3 storage.",
                    ex
            );
        }
    }
}