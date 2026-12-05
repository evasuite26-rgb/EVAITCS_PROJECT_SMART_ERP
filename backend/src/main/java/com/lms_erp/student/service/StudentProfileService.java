package com.lms_erp.student.service;

import com.lms_erp.common.storage.FileStorageService;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEmergencyContactRequest;
import com.lms_erp.person.dto.PersonEmergencyContactResponse;
import com.lms_erp.person.entity.*;
import com.lms_erp.person.repository.*;
import com.lms_erp.student.dto.EducationRequest;
import com.lms_erp.student.dto.ExperienceRequest;
import com.lms_erp.student.dto.StudentProfileResponse;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.repository.StudentApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class StudentProfileService {

    private final StudentApplicationRepository studentApplicationRepository;
    private final ProfileChangeRequestService profileChangeRequestService;
    private final PersonAddressRepository personAddressRepository;
    private final PersonDocumentRepository personDocumentRepository;
    private final PersonEducationRepository personEducationRepository;
    private final PersonWorkExperienceRepository personWorkExperienceRepository;
    private final PersonVisaRepository personVisaRepository;
    private final PersonEmergencyContactRepository personEmergencyContactRepository;
    private final ContactTypeMasterRepository contactTypeMasterRepository;
    private final PersonContactRepository personContactRepository;
    private final FileStorageService fileStorageService;
    private Person getPersonByPrimaryEmail(String email) {
        ContactTypeMaster emailType = contactTypeMasterRepository
                .findByContactTypeName("PRIMARY_EMAIL")
                .orElseThrow(() -> new RuntimeException("PRIMARY_EMAIL not found"));

        return personContactRepository
                .findByContactValueAndContactType(email.trim(), emailType)
                .orElseThrow(() -> new RuntimeException("Person not found"))
                .getPerson();
    }

    private StudentApplication getCurrentApplication(String email) {
        Person person = getPersonByPrimaryEmail(email);

        return studentApplicationRepository
                .findByPerson(person)
                .orElseThrow(() -> new RuntimeException("Student Application not found"));
    }

    @Transactional(readOnly = true)
    public StudentProfileResponse getProfile(String email) {
        Person person = getPersonByPrimaryEmail(email);

        StudentApplication app = studentApplicationRepository
                .findByPerson(person)
                .orElseThrow(() -> new RuntimeException("Student Application not found"));

        StudentProfileResponse response = new StudentProfileResponse();

        response.setPersonId(person.getPersonId());

        response.setFirstName(person.getFirstName());
        response.setMiddleName(person.getMiddleName());
        response.setLastName(person.getLastName());

        if (person.getGender() != null) {
            response.setGenderId(person.getGender().getGenderId());
            response.setGender(person.getGender().getGenderName());
        }

        if (person.getNationality() != null) {
            response.setNationalityId(person.getNationality().getNationalityId());
            response.setNationality(person.getNationality().getNationalityName());
        }

        if (person.getBirthYear() != null) {
            response.setBirthYear(person.getBirthYear().getValue());
        }

        response.setEmail(getEmail(person));
        response.setAlternateEmail(getAlternateEmail(person));
        response.setPhone(getPhone(person));
        response.setAlternatePhone(getAlternatePhone(person));

        if (app.getApplicationStage() != null) {
            response.setApplicationStageId(
                    app.getApplicationStage().getApplicationStageId()
            );
            response.setApplicationStage(
                    app.getApplicationStage().getApplicationStageName()
            );
        }

        response.setRecheckReason(app.getRecheckReason());

        List<PersonAddress> addresses =
                personAddressRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        if (!addresses.isEmpty()) {
            PersonAddress address = addresses.get(0);
            // Added by Shweta - 2026-10-29
            response.setAddressId(address.getAddressId());

            response.setAddressLine(address.getAddressLine1());
            response.setCity(address.getCity());
            response.setState(address.getState());
            response.setCountry(address.getCountry());
            response.setZipcode(address.getZipcode());
        }

        List<PersonVisa> visas =
                personVisaRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        if (!visas.isEmpty()) {
            PersonVisa visa = visas.get(0);

            response.setVisaType(visa.getVisaType());
            response.setEadType(visa.getEadType());
            response.setOtherEadType(visa.getOtherEadType());
            response.setVisaExpiryDate(visa.getVisaExpiryDate());
        }

        List<EducationRequest> educations = new ArrayList<>();

        List<PersonEducation> educationEntities =
                personEducationRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        for (PersonEducation edu : educationEntities) {
            EducationRequest dto = new EducationRequest();

            dto.setQualification(edu.getQualification());
            dto.setInstituteName(edu.getInstituteName());
            dto.setFieldOfStudy(edu.getFieldOfStudy());

            if (edu.getPassingYear() != null) {
                dto.setPassingYear(
                        String.valueOf(edu.getPassingYear())
                );
            }

            educations.add(dto);
        }

        response.setEducations(educations);

        List<ExperienceRequest> experiences = new ArrayList<>();

        List<PersonWorkExperience> experienceEntities =
                personWorkExperienceRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        for (PersonWorkExperience exp : experienceEntities) {
            ExperienceRequest dto = new ExperienceRequest();

            dto.setCompanyName(exp.getCompanyName());
            dto.setDesignation(exp.getDesignation());
            dto.setStartDate(exp.getStartDate());
            dto.setEndDate(exp.getEndDate());
            dto.setCurrentlyWorking(
                    Boolean.TRUE.equals(
                            exp.getCurrentlyWorking()
                    )
            );

            experiences.add(dto);
        }
        response.setExperiences(experiences);


// =====================================================
// EMERGENCY CONTACTS
// =====================================================

        List<PersonEmergencyContact> emergencyContactEntities =
                personEmergencyContactRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        List<PersonEmergencyContactResponse> emergencyContactList =
                new ArrayList<>();

        for (PersonEmergencyContact contact : emergencyContactEntities) {

            if (contact == null) {
                continue;
            }

            PersonEmergencyContactResponse dto =
                    new PersonEmergencyContactResponse();

            dto.setEmergencyContactId(
                    contact.getEmergencyContactId()
            );

            dto.setPersonId(
                    person.getPersonId()
            );

            dto.setContactName(
                    contact.getContactName()
            );

            dto.setRelationship(
                    contact.getRelationship()
            );

            dto.setPhoneNumber(
                    contact.getPhoneNumber()
            );

            dto.setAddressLine1(
                    contact.getAddressLine1()
            );

            dto.setAddressLine2(
                    contact.getAddressLine2()
            );

            dto.setCity(
                    contact.getCity()
            );

            dto.setState(
                    contact.getState()
            );

            dto.setCountry(
                    contact.getCountry()
            );

            dto.setZipcode(
                    contact.getZipcode()
            );

            dto.setCreatedAt(
                    contact.getCreatedAt()
            );

            dto.setUpdatedAt(
                    contact.getUpdatedAt()
            );

            emergencyContactList.add(dto);
        }

        response.setEmergencyContacts(emergencyContactList);


        List<PersonDocumentDto> documentList = new ArrayList<>();

        List<PersonDocument> documents =
                personDocumentRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        for (PersonDocument doc : documents) {
            if (doc == null) {
                continue;
            }

            PersonDocumentDto dto = new PersonDocumentDto();

            dto.setPersonDocumentId(
                    doc.getPersonDocumentId()
            );

            dto.setDocumentType(
                    doc.getDocumentType()
            );

            dto.setFileName(
                    doc.getFileName()
            );

            dto.setContentType(
                    doc.getContentType()
            );

            dto.setFileUrl(
                    "/api/person-documents/"
                            + doc.getPersonDocumentId()
                            + "/file"
            );

            documentList.add(dto);
        }

        response.setDocuments(documentList);

        return response;
    }

    @Transactional
    public void addEducation(
            String email,
            EducationRequest request
    ) {
        StudentApplication app =
                getCurrentApplication(email);

        profileChangeRequestService.createRequest(
                app.getPerson(),
                "EDUCATION",
                "ADD",
                null,
                request
        );
    }

    @Transactional
    public void addExperience(
            String email,
            ExperienceRequest request
    ) {
        StudentApplication app =
                getCurrentApplication(email);

        profileChangeRequestService.createRequest(
                app.getPerson(),
                "EXPERIENCE",
                "ADD",
                null,
                request
        );
    }

    @Transactional
    public void updateEmergencyContact(
            String email,
            Long emergencyContactId,
            PersonEmergencyContactRequest request
    ) {

        StudentApplication app =
                getCurrentApplication(email);

        if (emergencyContactId == null) {
            throw new IllegalArgumentException(
                    "Emergency contact ID is required"
            );
        }

        if (request == null) {
            throw new IllegalArgumentException(
                    "Emergency contact data is required"
            );
        }

        PersonEmergencyContact contact =
                personEmergencyContactRepository
                        .findByEmergencyContactIdAndPersonPersonId(
                                emergencyContactId,
                                app.getPerson().getPersonId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Emergency contact not found"
                                )
                        );

        profileChangeRequestService.createRequest(
                app.getPerson(),
                "EMERGENCY_CONTACT",
                "UPDATE",
                contact.getEmergencyContactId(),
                request
        );
    }

    @Transactional
    public void updatePersonal(
            String email,
            StudentProfileResponse request
    ) {
        StudentApplication app =
                getCurrentApplication(email);

        profileChangeRequestService.createRequest(
                app.getPerson(),
                "PERSONAL",
                "UPDATE",
                null,
                request
        );
    }

    @Transactional
    public void updateAddress(
            String email,
            StudentProfileResponse request
    ) {
        StudentApplication app =
                getCurrentApplication(email);

        profileChangeRequestService.createRequest(
                app.getPerson(),
                "ADDRESS",
                "UPDATE",
                request.getAddressId(),
                request
        );
    }

    @Transactional
    public void updateVisa(
            String email,
            StudentProfileResponse request
    ) {
        StudentApplication app =
                getCurrentApplication(email);

        List<PersonVisa> visas =
                personVisaRepository.findByPersonPersonId(
                        app.getPerson().getPersonId()
                );

        if (visas.isEmpty()) {
            throw new RuntimeException("Visa record not found");
        }

        profileChangeRequestService.createRequest(
                app.getPerson(),
                "VISA",
                "UPDATE",
                visas.get(0).getPersonVisaId(),
                request
        );
    }
    @Transactional
    public void uploadDocument(
            String email,
            String documentType,
            MultipartFile file
    ) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Document file is required");
        }

        StudentApplication app =
                getCurrentApplication(email);

        if (documentType == null ||
                documentType.trim().isEmpty()) {
            throw new RuntimeException("Document Type is required");
        }

        String type = documentType.trim();

        List<PersonDocument> documents =
                personDocumentRepository.findByPersonPersonId(
                        app.getPerson().getPersonId()
                );

        PersonDocument existingDocument =
                documents.stream()
                        .filter(doc ->
                                type.equalsIgnoreCase(
                                        doc.getDocumentType()
                                )
                        )
                        .findFirst()
                        .orElse(null);

        // Added by Shweta - 2026-11-04
        String folder = "profile-change-documents/"
                + app.getPerson().getPersonId();

        String storageKey = fileStorageService.upload(
                file,
                folder
        );

        try {
            Map<String, Object> newData = new LinkedHashMap<>();

            newData.put("documentType", type);
            newData.put("fileName", file.getOriginalFilename());
            newData.put("contentType", file.getContentType());
            newData.put("fileSize", file.getSize());
            newData.put("storageKey", storageKey);

            String operationType = existingDocument != null
                    ? "UPDATE"
                    : "ADD";

            Long targetId = existingDocument != null
                    ? existingDocument.getPersonDocumentId()
                    : null;

            profileChangeRequestService.createRequest(
                    app.getPerson(),
                    "DOCUMENT",
                    operationType,
                    targetId,
                    newData
            );

        } catch (RuntimeException ex) {
            try {
                fileStorageService.delete(storageKey);
            } catch (RuntimeException cleanupException) {
                ex.addSuppressed(cleanupException);
            }
            throw ex;
        }
    }
    private String getEmail(Person person) {
        return contactTypeMasterRepository
                .findByContactTypeName("PRIMARY_EMAIL")
                .flatMap(type ->
                        personContactRepository
                                .findByPersonAndContactType(
                                        person,
                                        type
                                )
                )
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    private String getPhone(Person person) {
        return contactTypeMasterRepository
                .findByContactTypeName("PRIMARY_PHONE")
                .flatMap(type ->
                        personContactRepository
                                .findByPersonAndContactType(
                                        person,
                                        type
                                )
                )
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    private String getAlternateEmail(Person person) {
        return contactTypeMasterRepository
                .findByContactTypeName("ALTERNATE_EMAIL")
                .flatMap(type ->
                        personContactRepository
                                .findByPersonAndContactType(
                                        person,
                                        type
                                )
                )
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    private String getAlternatePhone(Person person) {
        return contactTypeMasterRepository
                .findByContactTypeName("ALTERNATE_PHONE")
                .flatMap(type ->
                        personContactRepository
                                .findByPersonAndContactType(
                                        person,
                                        type
                                )
                )
                .map(PersonContact::getContactValue)
                .orElse(null);
    }
}