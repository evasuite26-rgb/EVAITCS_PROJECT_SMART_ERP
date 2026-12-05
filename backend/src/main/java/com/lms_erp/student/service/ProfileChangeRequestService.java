package com.lms_erp.student.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.person.dto.PersonEmergencyContactRequest;
import com.lms_erp.person.entity.*;
import com.lms_erp.person.repository.*;
import com.lms_erp.student.dto.EducationRequest;
import com.lms_erp.student.dto.ExperienceRequest;
import com.lms_erp.student.dto.ProfileChangeRequestDto;
import com.lms_erp.student.dto.ProfileChangeReviewDto;
import com.lms_erp.student.entity.ProfileChangeRequest;
import com.lms_erp.student.repository.ProfileChangeRequestRepository;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.lms_erp.common.storage.FileStorageService;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Iterator;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProfileChangeRequestService {

    private final ProfileChangeRequestRepository repository;
    private final ObjectMapper objectMapper;
    private final PersonRepository personRepository;
    private final PersonEducationRepository educationRepository;
    private final PersonWorkExperienceRepository experienceRepository;
    private final UserRepository userRepository;
    private final PersonVisaRepository visaRepository;
    private final ContactTypeMasterRepository contactTypeMasterRepository;
    private final PersonContactRepository personContactRepository;
    private final PersonDocumentRepository documentRepository;
    private final PersonAddressRepository personAddressRepository;
    private final CountryMasterRepository countryMasterRepository;
    // Added by Shweta - 2026-11-04
    private final FileStorageService fileStorageService;
    private final PersonEmergencyContactRepository
            personEmergencyContactRepository;
    public record PendingDocumentResponse(
            Resource resource,
            String fileName,
            String contentType,
            Long fileSize
    ) {}

    @Transactional
    public void createRequest(
            Person person,
            String requestType,
            String operationType,
            Long targetId,
            Object newData
    ) {
        if (person == null || person.getPersonId() == null) {
            throw new IllegalArgumentException("Person is required");
        }

        if (requestType == null || requestType.isBlank()) {
            throw new IllegalArgumentException("Request type is required");
        }

        if (operationType == null || operationType.isBlank()) {
            throw new IllegalArgumentException("Operation type is required");
        }

        if (newData == null) {
            throw new IllegalArgumentException("New data is required");
        }

        String type = requestType.trim().toUpperCase();
        String operation = operationType.trim().toUpperCase();

        validateTargetId(type, operation, targetId);

        // Added by Shweta - 2026-10-29
        validateTargetOwnership(
                person.getPersonId(),
                type,
                operation,
                targetId
        );

        try {
            JsonNode source = objectMapper.valueToTree(newData);
            JsonNode normalized = normalizePayload(type, operation, source);
            String serializedData = objectMapper.writeValueAsString(normalized);

            ProfileChangeRequest request = ProfileChangeRequest.builder()
                    .candidatePersonId(person.getPersonId())
                    .requestType(type)
                    .operationType(operation)
                    .targetId(targetId)
                    .newData(serializedData)
                    .status("PENDING")
                    .build();

            repository.save(request);

        } catch (Exception e) {
            log.error(
                    "Unable to create profile change request. personId={}",
                    person.getPersonId(),
                    e
            );

            throw new RuntimeException(
                    "Unable to create profile change request",
                    e
            );
        }
    }

    @Transactional(readOnly = true)
    public List<ProfileChangeRequestDto> getCandidateRequests(
            Long candidatePersonId
    ) {
        List<ProfileChangeRequest> requests =
                repository.findByCandidatePersonIdAndStatus(
                        candidatePersonId,
                        "PENDING"
                );

        return requests.stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProfileChangeRequestDto> getPendingRequests() {
        return repository.findByStatus("PENDING")
                .stream()
                .map(request -> {
                    Person person = personRepository
                            .findById(request.getCandidatePersonId())
                            .orElse(null);

                    return ProfileChangeRequestDto.builder()
                            .requestId(request.getRequestId())
                            .personId(request.getCandidatePersonId())
                            .firstName(person != null ? person.getFirstName() : null)
                            .middleName(person != null ? person.getMiddleName() : null)
                            .lastName(person != null ? person.getLastName() : null)
                            .requestType(request.getRequestType())
                            .operationType(request.getOperationType())
                            .targetId(request.getTargetId())
                            .newData(request.getNewData())
                            .status(request.getStatus())
                            .rejectionReason(request.getRejectionReason())
                            .build();
                })
                .toList();
    }
    // Added by Shweta - 2026-11-04
    @Transactional(readOnly = true)
    public PendingDocumentResponse getPendingRequestDocument(
            Long requestId
    ) {
        ProfileChangeRequest request = repository.findById(requestId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Profile change request not found"
                        )
                );

        if (!"PENDING".equalsIgnoreCase(request.getStatus())) {
            throw new RuntimeException("Document is no longer pending");
        }

        if (!"DOCUMENT".equalsIgnoreCase(request.getRequestType())) {
            throw new RuntimeException(
                    "This request is not a document request"
            );
        }

        try {
            JsonNode data = objectMapper.readTree(request.getNewData());

            String storageKey = getTextValue(data, "storageKey");

            if (storageKey == null || storageKey.isBlank()) {
                throw new RuntimeException(
                        "Pending document storage key not found"
                );
            }

            String fileName = getTextValue(data, "fileName");
            String contentType = getTextValue(data, "contentType");

            Long fileSize = data.hasNonNull("fileSize")
                    ? data.get("fileSize").asLong()
                    : null;

            if (fileName == null) {
                fileName = "document";
            }

            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return new PendingDocumentResponse(
                    new InputStreamResource(
                            fileStorageService.download(storageKey)
                    ),
                    fileName,
                    contentType,
                    fileSize
            );

        } catch (RuntimeException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new RuntimeException(
                    "Unable to read pending document",
                    ex
            );
        }
    }
    @Transactional
    public ProfileChangeRequest reviewRequest(
            Long requestId,
            ProfileChangeReviewDto dto
    ) {
        Long reviewerPersonId = getAuthenticatedPersonId();

        ProfileChangeRequest request = repository.findByIdForUpdate(requestId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Profile change request not found"
                        )
                );

        if (!"PENDING".equalsIgnoreCase(request.getStatus())) {
            throw new RuntimeException("Request has already been reviewed");
        }

        if (dto == null ||
                dto.getAction() == null ||
                dto.getAction().isBlank()) {
            throw new RuntimeException("Review action is required");
        }

        String action = dto.getAction().trim().toUpperCase();

        if ("APPROVE".equals(action)) {
            applyProfileChange(request);
            request.setStatus("APPROVED");
            request.setRejectionReason(null);

        } else if ("REJECT".equals(action)) {

            if (dto.getRejectionReason() == null ||
                    dto.getRejectionReason().isBlank()) {
                throw new RuntimeException("Rejection reason is required");
            }

            request.setStatus("REJECTED");
            request.setRejectionReason(dto.getRejectionReason().trim());

// Added by Shweta - 2026-11-04
            if ("DOCUMENT".equalsIgnoreCase(request.getRequestType())) {
                try {
                    JsonNode data = objectMapper.readTree(request.getNewData());
                    String storageKey = getTextValue(data, "storageKey");

                    if (storageKey != null && !storageKey.isBlank()) {
                        fileStorageService.delete(storageKey);
                    }
                } catch (Exception cleanupException) {
                    log.error(
                            "Rejected profile document cleanup failed. requestId={}",
                            requestId,
                            cleanupException
                    );
                }
            }

        } else {
            throw new RuntimeException(
                    "Invalid review action: " + action
            );
        }

        request.setReviewedByPersonId(reviewerPersonId);
        request.setReviewedAt(UtcDateTime.now());

        return repository.save(request);
    }

    private void applyProfileChange(ProfileChangeRequest request) {
        String requestType = request.getRequestType()
                .trim()
                .toUpperCase();

        String operationType = request.getOperationType()
                .trim()
                .toUpperCase();

        switch (requestType) {
            case "PERSONAL" ->
                    applyPersonalChange(request, operationType);

            case "ADDRESS" ->
                    applyAddressChange(request, operationType);

            case "EDUCATION" ->
                    applyEducationChange(request, operationType);

            case "EXPERIENCE", "WORK_EXPERIENCE" ->
                    applyExperienceChange(request, operationType);

            case "VISA" ->
                    applyVisaChange(request, operationType);

            case "DOCUMENT" ->
                    applyDocumentChange(request, operationType);

            case "EMERGENCY_CONTACT" ->
                    applyEmergencyContactChange(
                            request,
                            operationType
                    );

            default ->
                    throw new RuntimeException(
                            "Unsupported profile request type: " +
                                    requestType
                    );
        }
    }

    private void applyPersonalChange(
            ProfileChangeRequest request,
            String operationType
    ) {
        if (!"UPDATE".equals(operationType)) {
            throw new RuntimeException(
                    "Unsupported personal operation: " +
                            operationType
            );
        }

        Person person = personRepository
                .findById(request.getCandidatePersonId())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Person not found: " +
                                        request.getCandidatePersonId()
                        )
                );

        try {
            JsonNode data = objectMapper.readTree(request.getNewData());

            validateAllowedFields(data, Set.of("firstName", "middleName", "lastName", "alternateEmail", "alternatePhone"));

            if (data.has("firstName")) {
                JsonNode value = data.get("firstName");

                if (value.isNull() ||
                        value.asText().trim().isBlank()) {
                    throw new RuntimeException(
                            "First name cannot be blank"
                    );
                }

                person.setFirstName(value.asText().trim());
            }

            if (data.has("middleName")) {
                JsonNode value = data.get("middleName");

                person.setMiddleName(
                        value.isNull()
                                ? null
                                : value.asText().trim().isBlank()
                                  ? null
                                  : value.asText().trim()
                );
            }

            if (data.has("lastName")) {
                JsonNode value = data.get("lastName");

                person.setLastName(
                        value.isNull()
                                ? null
                                : value.asText().trim().isBlank()
                                  ? null
                                  : value.asText().trim()
                );
            }

            personRepository.save(person);

            if (data.has("alternateEmail")) {
                JsonNode value = data.get("alternateEmail");

                String alternateEmail = null;

                if (value != null &&
                        !value.isNull() &&
                        !value.asText().trim().isBlank()) {
                    alternateEmail = value.asText().trim();
                }

                saveOrUpdateContact(
                        person,
                        "ALTERNATE_EMAIL",
                        alternateEmail
                );
            }

            if (data.has("alternatePhone")) {
                JsonNode value = data.get("alternatePhone");

                String alternatePhone = null;

                if (value != null &&
                        !value.isNull() &&
                        !value.asText().trim().isBlank()) {
                    alternatePhone = value.asText().trim();
                }

                saveOrUpdateContact(
                        person,
                        "ALTERNATE_PHONE",
                        alternatePhone
                );
            }

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException(
                    "Unable to apply personal profile change",
                    e
            );
        }
    }

    private void saveOrUpdateContact(
            Person person,
            String contactTypeName,
            String contactValue
    ) {
        ContactTypeMaster contactType =
                contactTypeMasterRepository
                        .findByContactTypeName(contactTypeName)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        contactTypeName +
                                                " not found in contact type master"
                                )
                        );

        PersonContact contact =
                personContactRepository
                        .findByPersonAndContactType(
                                person,
                                contactType
                        )
                        .orElse(null);

        if (contactValue == null ||
                contactValue.isBlank()) {

            if (contact != null) {
                personContactRepository.delete(contact);
            }

            return;
        }

        if (contact != null) {
            contact.setContactValue(contactValue.trim());
            personContactRepository.save(contact);
            return;
        }

        PersonContact newContact = new PersonContact();
        newContact.setPerson(person);
        newContact.setContactType(contactType);
        newContact.setContactValue(contactValue.trim());

        personContactRepository.save(newContact);
    }

    private void applyEducationChange(
            ProfileChangeRequest request,
            String operationType
    ) {
        Long personId = request.getCandidatePersonId();

        Person person = personRepository
                .findById(personId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Person not found: " + personId
                        )
                );

        try {
            if ("ADD".equals(operationType)) {

                EducationRequest dto =
                        objectMapper.readValue(
                                request.getNewData(),
                                EducationRequest.class
                        );

                if (dto.getQualification() == null ||
                        dto.getQualification().isBlank()) {
                    throw new RuntimeException(
                            "Qualification is required"
                    );
                }

                Integer passingYear = null;

                if (dto.getPassingYear() != null &&
                        !dto.getPassingYear().isBlank()) {
                    try {
                        passingYear =
                                Integer.valueOf(dto.getPassingYear());
                    } catch (NumberFormatException e) {
                        throw new RuntimeException(
                                "Invalid passing year: " +
                                        dto.getPassingYear()
                        );
                    }
                }

                PersonEducation education =
                        PersonEducation.builder()
                                .person(person)
                                .qualification(dto.getQualification())
                                .instituteName(dto.getInstituteName())
                                .fieldOfStudy(dto.getFieldOfStudy())
                                .passingYear(passingYear)
                                .build();

                educationRepository.save(education);
                return;
            }

            if ("UPDATE".equals(operationType)) {

                if (request.getTargetId() == null) {
                    throw new RuntimeException(
                            "targetId is required for education update"
                    );
                }

                PersonEducation education =
                        educationRepository
                                .findById(request.getTargetId())
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Education record not found"
                                        )
                                );

                checkOwner(
                        education.getPerson(),
                        personId
                );

                EducationRequest dto =
                        objectMapper.readValue(
                                request.getNewData(),
                                EducationRequest.class
                        );

                education.setQualification(dto.getQualification());
                education.setInstituteName(dto.getInstituteName());
                education.setFieldOfStudy(dto.getFieldOfStudy());

                Integer passingYear = null;

                if (dto.getPassingYear() != null &&
                        !dto.getPassingYear().isBlank()) {
                    passingYear =
                            Integer.valueOf(dto.getPassingYear());
                }

                education.setPassingYear(passingYear);

                educationRepository.save(education);
                return;
            }

            if ("DELETE".equals(operationType)) {

                if (request.getTargetId() == null) {
                    throw new RuntimeException(
                            "targetId is required for education delete"
                    );
                }

                PersonEducation education =
                        educationRepository
                                .findById(request.getTargetId())
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Education record not found"
                                        )
                                );

                checkOwner(
                        education.getPerson(),
                        personId
                );

                educationRepository.delete(education);
                return;
            }

            throw new RuntimeException(
                    "Unsupported education operation: " +
                            operationType
            );

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException(
                    "Unable to apply education profile change",
                    e
            );
        }
    }

    private void applyExperienceChange(
            ProfileChangeRequest request,
            String operationType
    ) {
        Long personId = request.getCandidatePersonId();

        Person person = personRepository
                .findById(personId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Person not found: " + personId
                        )
                );

        try {
            if ("ADD".equals(operationType)) {

                ExperienceRequest dto =
                        objectMapper.readValue(
                                request.getNewData(),
                                ExperienceRequest.class
                        );

                PersonWorkExperience experience =
                        PersonWorkExperience.builder()
                                .person(person)
                                .companyName(dto.getCompanyName())
                                .designation(dto.getDesignation())
                                .startDate(dto.getStartDate())
                                .endDate(dto.getEndDate())
                                .currentlyWorking(dto.getEndDate() == null)
                                .build();

                experienceRepository.save(experience);
                return;
            }

            if ("UPDATE".equals(operationType)) {

                if (request.getTargetId() == null) {
                    throw new RuntimeException(
                            "targetId is required for experience update"
                    );
                }

                PersonWorkExperience experience =
                        experienceRepository
                                .findById(request.getTargetId())
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Experience record not found"
                                        )
                                );

                checkOwner(
                        experience.getPerson(),
                        personId
                );

                ExperienceRequest dto =
                        objectMapper.readValue(
                                request.getNewData(),
                                ExperienceRequest.class
                        );

                experience.setCompanyName(dto.getCompanyName());
                experience.setDesignation(dto.getDesignation());
                experience.setStartDate(dto.getStartDate());
                experience.setEndDate(dto.getEndDate());
                experience.setCurrentlyWorking(dto.getEndDate() == null);

                experienceRepository.save(experience);
                return;
            }

            if ("DELETE".equals(operationType)) {

                if (request.getTargetId() == null) {
                    throw new RuntimeException(
                            "targetId is required for experience delete"
                    );
                }

                PersonWorkExperience experience =
                        experienceRepository
                                .findById(request.getTargetId())
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Experience record not found"
                                        )
                                );

                checkOwner(
                        experience.getPerson(),
                        personId
                );

                experienceRepository.delete(experience);
                return;
            }

            throw new RuntimeException(
                    "Unsupported experience operation: " +
                            operationType
            );

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException(
                    "Unable to apply experience profile change",
                    e
            );
        }
    }

    private void applyVisaChange(
            ProfileChangeRequest request,
            String operationType
    ) {
        Long personId = request.getCandidatePersonId();

        if (request.getTargetId() == null) {
            throw new RuntimeException(
                    "targetId is required for visa " +
                            operationType
            );
        }

        PersonVisa visa =
                visaRepository
                        .findById(request.getTargetId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Visa record not found: " +
                                                request.getTargetId()
                                )
                        );

        checkOwner(
                visa.getPerson(),
                personId
        );

        if ("DELETE".equals(operationType)) {
            visaRepository.delete(visa);
            return;
        }

        if (!"UPDATE".equals(operationType)) {
            throw new RuntimeException(
                    "Unsupported visa operation: " +
                            operationType
            );
        }

        try {
            JsonNode data =
                    objectMapper.readTree(
                            request.getNewData()
                    );

            validateAllowedFields(data, Set.of("visaType", "eadType", "otherEadType", "visaExpiryDate"));

            if (data.has("visaType")) {
                JsonNode value = data.get("visaType");

                visa.setVisaType(
                        value.isNull()
                                ? null
                                : value.asText().trim()
                );
            }

            if (data.has("eadType")) {
                JsonNode value = data.get("eadType");

                visa.setEadType(
                        value.isNull()
                                ? null
                                : value.asText().trim()
                );
            }

            if (data.has("otherEadType")) {
                JsonNode value = data.get("otherEadType");

                visa.setOtherEadType(
                        value.isNull()
                                ? null
                                : value.asText().trim()
                );
            }

            if (data.has("visaExpiryDate")) {
                JsonNode value =
                        data.get("visaExpiryDate");

                if (value.isNull() ||
                        value.asText().trim().isBlank()) {
                    visa.setVisaExpiryDate(null);
                } else {
                    visa.setVisaExpiryDate(
                            LocalDate.parse(
                                    value.asText().trim()
                            )
                    );
                }
            }

            visaRepository.save(visa);

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException(
                    "Unable to apply visa profile change",
                    e
            );
        }
    }

    // Added by Shweta - 2026-11-04
    private void applyDocumentChange(
            ProfileChangeRequest request,
            String operationType
    ) {
        Long personId = request.getCandidatePersonId();

        Person person = personRepository.findById(personId)
                .orElseThrow(() ->
                        new RuntimeException("Person not found: " + personId)
                );

        try {
            JsonNode data = objectMapper.readTree(request.getNewData());

            if (!"DELETE".equals(operationType)) {
                validateAllowedFields(
                        data,
                        Set.of(
                                "documentType",
                                "fileName",
                                "contentType",
                                "fileSize",
                                "storageKey"
                        )
                );
            }

            if ("ADD".equals(operationType)) {

                String documentType = getTextValue(data, "documentType");
                String storageKey = getTextValue(data, "storageKey");

                if (documentType == null || documentType.isBlank()) {
                    throw new RuntimeException("Document type is required");
                }

                if (storageKey == null || storageKey.isBlank()) {
                    throw new RuntimeException("Document storage key is required");
                }

                if (!fileStorageService.exists(storageKey)) {
                    throw new RuntimeException(
                            "Uploaded document is not available in storage"
                    );
                }

                PersonDocument document = PersonDocument.builder()
                        .person(person)
                        .documentType(documentType)
                        .fileName(getTextValue(data, "fileName"))
                        .contentType(getTextValue(data, "contentType"))
                        .fileSize(
                                data.hasNonNull("fileSize")
                                        ? data.get("fileSize").asLong()
                                        : null
                        )
                        .storageKey(storageKey)
                        .build();

                documentRepository.save(document);
                return;
            }

            if ("UPDATE".equals(operationType)) {

                if (request.getTargetId() == null) {
                    throw new RuntimeException(
                            "targetId is required for document update"
                    );
                }

                PersonDocument document = documentRepository
                        .findById(request.getTargetId())
                        .orElseThrow(() ->
                                new RuntimeException("Document record not found")
                        );

                checkOwner(document.getPerson(), personId);

                String oldStorageKey = document.getStorageKey();
                String newStorageKey = getTextValue(data, "storageKey");

                if (newStorageKey != null && !newStorageKey.isBlank()) {

                    if (!fileStorageService.exists(newStorageKey)) {
                        throw new RuntimeException(
                                "Uploaded replacement document is not available"
                        );
                    }

                    document.setStorageKey(newStorageKey);
                }

                if (data.has("documentType")) {
                    String documentType = getTextValue(data, "documentType");

                    if (documentType == null || documentType.isBlank()) {
                        throw new RuntimeException(
                                "Document type cannot be blank"
                        );
                    }

                    document.setDocumentType(documentType);
                }

                if (data.has("fileName")) {
                    document.setFileName(
                            getNullableTextValue(data, "fileName")
                    );
                }

                if (data.has("contentType")) {
                    document.setContentType(
                            getNullableTextValue(data, "contentType")
                    );
                }

                if (data.hasNonNull("fileSize")) {
                    document.setFileSize(data.get("fileSize").asLong());
                }

                documentRepository.save(document);

                // Delete the previous object only after DB points to the new key.
                if (newStorageKey != null
                        && !newStorageKey.isBlank()
                        && oldStorageKey != null
                        && !oldStorageKey.isBlank()
                        && !oldStorageKey.equals(newStorageKey)) {
                    try {
                        fileStorageService.delete(oldStorageKey);
                    } catch (RuntimeException cleanupException) {
                        log.error(
                                "Old profile document cleanup failed. key={}",
                                oldStorageKey,
                                cleanupException
                        );
                    }
                }

                return;
            }

            if ("DELETE".equals(operationType)) {

                if (request.getTargetId() == null) {
                    throw new RuntimeException(
                            "targetId is required for document delete"
                    );
                }

                PersonDocument document = documentRepository
                        .findById(request.getTargetId())
                        .orElseThrow(() ->
                                new RuntimeException("Document record not found")
                        );

                checkOwner(document.getPerson(), personId);

                String storageKey = document.getStorageKey();

                documentRepository.delete(document);

                if (storageKey != null && !storageKey.isBlank()) {
                    try {
                        fileStorageService.delete(storageKey);
                    } catch (RuntimeException cleanupException) {
                        log.error(
                                "Deleted profile document has an S3 cleanup failure. key={}",
                                storageKey,
                                cleanupException
                        );
                    }
                }

                return;
            }

            throw new RuntimeException(
                    "Unsupported document operation: " + operationType
            );

        } catch (RuntimeException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new RuntimeException(
                    "Unable to apply document profile change",
                    ex
            );
        }
    }
    private String getTextValue(
            JsonNode data,
            String field
    ) {
        if (!data.has(field) ||
                data.get(field).isNull()) {
            return null;
        }

        String value = data.get(field).asText();

        if (value == null) {
            return null;
        }

        value = value.trim();

        return value.isBlank() ? null : value;
    }

    private String getNullableTextValue(
            JsonNode data,
            String field
    ) {
        return getTextValue(data, field);
    }

    private byte[] decodeFileData(JsonNode data) {
        String base64File =
                getTextValue(data, "fileData");

        if (base64File == null) {
            return null;
        }

        try {
            return Base64.getDecoder().decode(base64File);
        } catch (IllegalArgumentException e) {
            throw new RuntimeException(
                    "Invalid Base64 document data",
                    e
            );
        }
    }

    private void applyAddressChange(
            ProfileChangeRequest request,
            String operationType
    ) {
        if (!"UPDATE".equals(operationType)) {
            throw new RuntimeException(
                    "Unsupported address operation: " +
                            operationType
            );
        }

        Long personId =
                request.getCandidatePersonId();

        try {
            JsonNode data =
                    objectMapper.readTree(
                            request.getNewData()
                    );

            // Added by Shweta - 2026-10-29
            if (request.getTargetId() == null) {
                throw new IllegalArgumentException(
                        "Address ID is required"
                );
            }

            PersonAddress address =
                    personAddressRepository
                            .findById(request.getTargetId())
                            .orElseThrow(() ->
                                    new IllegalArgumentException(
                                            "Address record not found"
                                    ));

            checkOwner(
                    address.getPerson(),
                    request.getCandidatePersonId()
            );

            validateAllowedFields(data, Set.of("addressLine", "city", "state", "country", "zipcode", "addressId"));

            if (data.has("addressLine")) {
                JsonNode value =
                        data.get("addressLine");

                address.setAddressLine1(
                        value.isNull()
                                ? null
                                : value.asText().trim()
                );
            }

            if (data.has("city")) {
                JsonNode value = data.get("city");

                address.setCity(
                        value.isNull()
                                ? null
                                : value.asText().trim()
                );
            }

            if (data.has("state")) {
                JsonNode value = data.get("state");

                address.setState(
                        value.isNull()
                                ? null
                                : value.asText().trim()
                );
            }

            if (data.has("country")) {
                JsonNode value = data.get("country");

                String countryName = value.isNull() ? null : value.asText().trim();
                if (countryName == null || countryName.isBlank()) {
                    throw new IllegalArgumentException("Address country is required.");
                }
                address.setCountryMaster(countryMasterRepository.findByCountryNameIgnoreCase(countryName)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Country not found in country_master: " + countryName)));
            }

            if (data.has("zipcode")) {
                JsonNode value = data.get("zipcode");

                address.setZipcode(
                        value.isNull()
                                ? null
                                : value.asText().trim()
                );
            }

            personAddressRepository.save(address);

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException(
                    "Unable to apply address profile change",
                    e
            );
        }
    }

    private void checkOwner(
            Person person,
            Long personId
    ) {
        if (person == null ||
                person.getPersonId() == null ||
                !person.getPersonId().equals(personId)) {

            throw new RuntimeException(
                    "Requested record does not belong to person: " +
                            personId
            );
        }
    }

    private Long getAuthenticatedPersonId() {
        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated()) {
            throw new RuntimeException(
                    "Authenticated user not found"
            );
        }

        String username = authentication.getName();

        User user =
                userRepository
                        .findByUsername(username)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Authenticated user not found: " +
                                                username
                                )
                        );

        if (user.getPerson() == null) {
            throw new RuntimeException(
                    "Authenticated user is not linked to a person"
            );
        }

        return user.getPerson().getPersonId();
    }

    public boolean isOwner(Long candidatePersonId) {
        if (candidatePersonId == null) {
            return false;
        }

        try {
            return candidatePersonId.equals(
                    getAuthenticatedPersonId()
            );
        } catch (RuntimeException e) {
            return false;
        }
    }


    // Added by Shweta - 2026-10-29
    private void validateTargetId(
            String requestType,
            String operationType,
            Long targetId
    ) {
        boolean supportedType = switch (requestType) {
            case "PERSONAL",
                 "ADDRESS",
                 "EDUCATION",
                 "EXPERIENCE",
                 "WORK_EXPERIENCE",
                 "VISA",
                 "DOCUMENT",
                 "EMERGENCY_CONTACT" -> true;
            default -> false;
        };

        if (!supportedType) {
            throw new IllegalArgumentException(
                    "Unsupported request type: " + requestType
            );
        }

        boolean supportedOperation = switch (operationType) {
            case "ADD", "UPDATE", "DELETE" -> true;
            default -> false;
        };

        if (!supportedOperation) {
            throw new IllegalArgumentException(
                    "Unsupported operation: " + operationType
            );
        }

        // Added by Shweta - 2026-10-29
        if ("PERSONAL".equals(requestType)) {

            if (!"UPDATE".equals(operationType)
                    || targetId != null) {
                throw new IllegalArgumentException(
                        "PERSONAL requires UPDATE without targetId"
                );
            }

            return;
        }

        if ("ADDRESS".equals(requestType)) {

            if (!"UPDATE".equals(operationType)) {
                throw new IllegalArgumentException(
                        "ADDRESS supports UPDATE only"
                );
            }

            if (targetId == null) {
                throw new IllegalArgumentException(
                        "Address ID is required"
                );
            }

            return;
        }

        if ("EMERGENCY_CONTACT".equals(requestType)
                && !"UPDATE".equals(operationType)) {
            throw new IllegalArgumentException("Emergency contact supports UPDATE only");
        }
        if ("VISA".equals(requestType) && "ADD".equals(operationType)) {
            throw new IllegalArgumentException("VISA ADD is not supported");
        }

        if ("ADD".equals(operationType)) {
            if (targetId != null) {
                throw new IllegalArgumentException(
                        "targetId must be null for ADD"
                );
            }
        } else if (targetId == null) {
            throw new IllegalArgumentException(
                    "targetId is required for "
                            + requestType + " " + operationType
            );
        }
    }

    public ProfileChangeRequestDto toDto(
            ProfileChangeRequest request
    ) {
        Person person =
                personRepository
                        .findById(
                                request.getCandidatePersonId()
                        )
                        .orElse(null);

        return ProfileChangeRequestDto.builder()
                .requestId(request.getRequestId())
                .personId(request.getCandidatePersonId())
                .firstName(
                        person != null
                                ? person.getFirstName()
                                : null
                )
                .middleName(
                        person != null
                                ? person.getMiddleName()
                                : null
                )
                .lastName(
                        person != null
                                ? person.getLastName()
                                : null
                )
                .requestType(request.getRequestType())
                .operationType(request.getOperationType())
                .targetId(request.getTargetId())
                .newData(request.getNewData())
                .status(request.getStatus())
                .rejectionReason(request.getRejectionReason())
                .build();
    }

    private void applyEmergencyContactChange(
            ProfileChangeRequest request,
            String operationType
    ) {

        if (!"UPDATE".equals(operationType)) {
            throw new RuntimeException(
                    "Unsupported emergency contact operation: "
                            + operationType
            );
        }

        if (request.getTargetId() == null) {
            throw new RuntimeException(
                    "Emergency contact ID is required"
            );
        }

        PersonEmergencyContact contact =
                personEmergencyContactRepository
                        .findById(request.getTargetId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Emergency contact not found: "
                                                + request.getTargetId()
                                )
                        );

        if (!request.getCandidatePersonId()
                .equals(contact.getPerson().getPersonId())) {

            throw new RuntimeException(
                    "You are not authorized to update this emergency contact"
            );
        }

        try {

            PersonEmergencyContactRequest dto =
                    objectMapper.readValue(
                            request.getNewData(),
                            PersonEmergencyContactRequest.class
                    );

            contact.setContactName(
                    dto.getContactName().trim()
            );

            contact.setRelationship(
                    dto.getRelationship().trim()
            );

            contact.setPhoneNumber(
                    dto.getPhoneNumber().trim()
            );

            contact.setAddressLine1(
                    dto.getAddressLine1().trim()
            );

            contact.setAddressLine2(
                    dto.getAddressLine2() == null
                            ? null
                            : dto.getAddressLine2().trim()
            );

            contact.setCity(
                    dto.getCity().trim()
            );

            contact.setState(
                    dto.getState().trim()
            );

            contact.setCountry(
                    dto.getCountry().trim()
            );

            contact.setZipcode(
                    dto.getZipcode().trim()
            );

            personEmergencyContactRepository.save(
                    contact
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Unable to update emergency contact",
                    e
            );
        }
    }


    // Added by Shweta - 2026-10-29
    private void validateTargetOwnership(
            Long personId,
            String requestType,
            String operationType,
            Long targetId
    ) {
        if (targetId == null) {
            return;
        }

        if (!"UPDATE".equals(operationType)
                && !"DELETE".equals(operationType)) {
            throw new IllegalArgumentException(
                    "targetId is only allowed for UPDATE or DELETE"
            );
        }



        switch (requestType) {

            // Added by Shweta - 2026-10-29
            case "ADDRESS" -> {
                PersonAddress address = personAddressRepository.findById(targetId)
                        .orElseThrow(() -> new IllegalArgumentException("Address record not found"));
                checkOwner(address.getPerson(), personId);
            }

            case "EDUCATION" -> {
                PersonEducation education =
                        educationRepository.findById(targetId)
                                .orElseThrow(() ->
                                        new IllegalArgumentException(
                                                "Education record not found"
                                        ));

                checkOwner(education.getPerson(), personId);
            }

            case "EXPERIENCE", "WORK_EXPERIENCE" -> {
                PersonWorkExperience experience =
                        experienceRepository.findById(targetId)
                                .orElseThrow(() ->
                                        new IllegalArgumentException(
                                                "Experience record not found"
                                        ));

                checkOwner(experience.getPerson(), personId);
            }

            case "VISA" -> {
                PersonVisa visa =
                        visaRepository.findById(targetId)
                                .orElseThrow(() ->
                                        new IllegalArgumentException(
                                                "Visa record not found"
                                        ));

                checkOwner(visa.getPerson(), personId);
            }

            case "DOCUMENT" -> {
                PersonDocument document =
                        documentRepository.findById(targetId)
                                .orElseThrow(() ->
                                        new IllegalArgumentException(
                                                "Document record not found"
                                        ));

                checkOwner(document.getPerson(), personId);
            }

            case "EMERGENCY_CONTACT" -> {
                PersonEmergencyContact contact =
                        personEmergencyContactRepository
                                .findById(targetId)
                                .orElseThrow(() ->
                                        new IllegalArgumentException(
                                                "Emergency contact not found"
                                        ));

                checkOwner(contact.getPerson(), personId);
            }

            default -> throw new IllegalArgumentException(
                    "Unsupported target type: " + requestType
            );
        }
    }

    // Added by Shweta - 2026-10-29
    // StudentProfileResponse contains unrelated sections; save only the requested section.
    private JsonNode normalizePayload(String type, String operation, JsonNode source) {
        if (source == null || !source.isObject()) {
            throw new IllegalArgumentException("Profile change payload must be an object");
        }
        if ("DELETE".equals(operation)) {
            return objectMapper.createObjectNode();
        }
        Set<String> fields = switch (type) {
            case "PERSONAL" -> Set.of("firstName", "middleName", "lastName", "alternateEmail", "alternatePhone");
            case "ADDRESS" -> Set.of("addressLine", "city", "state", "country", "zipcode", "addressId");
            case "VISA" -> Set.of("visaType", "eadType", "otherEadType", "visaExpiryDate");
            case "DOCUMENT" -> Set.of(
                    "documentType",
                    "fileName",
                    "contentType",
                    "fileSize",
                    "storageKey"
            );
            case "EDUCATION" -> Set.of("qualification", "instituteName", "fieldOfStudy", "passingYear");
            case "EXPERIENCE", "WORK_EXPERIENCE" -> Set.of("companyName", "designation", "startDate", "endDate");
            case "EMERGENCY_CONTACT" -> Set.of("contactName", "relationship", "phoneNumber", "addressLine1", "addressLine2", "city", "state", "country", "zipcode");
            default -> throw new IllegalArgumentException("Unsupported request type: " + type);
        };
        // Only StudentProfileResponse is a multi-section response DTO. Other DTOs must be strict.
        boolean multiSection = source.has("personId") || source.has("applicationStageId")
                || source.has("educations") || source.has("emergencyContacts");
        if (!multiSection) validateAllowedFields(source, fields);
        com.fasterxml.jackson.databind.node.ObjectNode filtered = objectMapper.createObjectNode();
        for (String field : fields) {
            if (source.hasNonNull(field)) filtered.set(field, source.get(field));
        }
        if (filtered.isEmpty()) {
            throw new IllegalArgumentException("No supported fields provided for " + type);
        }
        return filtered;
    }

    // Added by Shweta - 2026-10-29
    private void validateAllowedFields(
            JsonNode data,
            Set<String> allowedFields
    ) {
        if (data == null || !data.isObject()) {
            throw new IllegalArgumentException(
                    "Request data must be a JSON object"
            );
        }

        if (data.isEmpty()) {
            throw new IllegalArgumentException(
                    "Request data cannot be empty"
            );
        }

        Iterator<String> fields = data.fieldNames();

        while (fields.hasNext()) {
            String field = fields.next();

            if (!allowedFields.contains(field)) {
                throw new IllegalArgumentException(
                        "Unsupported profile field: " + field
                );
            }
        }
    }

}