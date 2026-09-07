package com.lms_erp.student.service;

import com.lms_erp.lead.entity.LeadStatusMaster;
import com.lms_erp.lead.repository.LeadAssignmentRepository;
import com.lms_erp.lead.repository.LeadRepository;
import com.lms_erp.lead.repository.LeadStatusMasterRepository;
import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonContactDto;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEducationDto;
import com.lms_erp.person.dto.PersonEmergencyContactRequest;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.person.dto.PersonWorkExperienceDto;
import com.lms_erp.person.entity.ContactTypeMaster;
import com.lms_erp.person.entity.GenderMaster;
import com.lms_erp.person.entity.NationalityMaster;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonAddress;
import com.lms_erp.person.entity.PersonContact;
import com.lms_erp.person.entity.PersonDocument;
import com.lms_erp.person.entity.PersonEducation;
import com.lms_erp.person.entity.PersonEmergencyContact;
import com.lms_erp.person.entity.PersonVisa;
import com.lms_erp.person.entity.PersonWorkExperience;
import com.lms_erp.person.repository.ContactTypeMasterRepository;
import com.lms_erp.person.repository.GenderMasterRepository;
import com.lms_erp.person.repository.NationalityMasterRepository;
import com.lms_erp.person.repository.PersonAddressRepository;
import com.lms_erp.person.repository.PersonContactRepository;
import com.lms_erp.person.repository.PersonDocumentRepository;
import com.lms_erp.person.repository.PersonEducationRepository;
import com.lms_erp.person.repository.PersonEmergencyContactRepository;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.person.repository.PersonVisaRepository;
import com.lms_erp.person.repository.PersonWorkExperienceRepository;
import com.lms_erp.student.dto.EducationRequest;
import com.lms_erp.student.dto.ExperienceRequest;
import com.lms_erp.student.dto.StudentApplicationRequest;
import com.lms_erp.student.dto.StudentApplicationResponse;
import com.lms_erp.student.dto.StudentApplicationStageResponse;
import com.lms_erp.student.dto.StudentRegistrationResponse;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.invitation.InvitationTokenService;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.user.entity.Role;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.entity.UserRole;
import com.lms_erp.user.repository.RoleRepository;
import com.lms_erp.user.repository.UserRepository;
import com.lms_erp.user.repository.UserRoleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class StudentApplicationService {

    // =====================================================
    // REPOSITORIES
    // =====================================================

    private final PersonAddressRepository personAddressRepository;
    private final PersonEducationRepository personEducationRepository;
    private final PersonVisaRepository personVisaRepository;
    private final PersonDocumentRepository personDocumentRepository;
    private final PersonWorkExperienceRepository personWorkExperienceRepository;
    private final PersonEmergencyContactRepository personEmergencyContactRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final ApplicationStageRepository applicationStageRepository;
    private final PersonRepository personRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final LeadRepository leadRepository;
    private final InvitationTokenService invitationTokenService;
    private final StudentBatchRepository studentBatchRepository;
    private final PersonContactRepository personContactRepository;
    private final ContactTypeMasterRepository contactTypeMasterRepository;
    private final GenderMasterRepository genderMasterRepository;
    private final NationalityMasterRepository nationalityMasterRepository;
    private final LeadStatusMasterRepository leadStatusMasterRepository;
    private final LeadAssignmentRepository leadAssignmentRepository;

    // =====================================================
    // LEGACY DOCUMENT TYPES
    // =====================================================

    private static final String DOC_RESUME = "Resume";
    private static final String DOC_ID_PROOF = "ID Proof";
    private static final String DOC_TRANSCRIPT = "Transcript";

    // =====================================================
    // PASSWORD
    // =====================================================

    private static final String CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom random = new SecureRandom();

    private String generatePassword() {
        StringBuilder sb = new StringBuilder("EVA");
        for (int i = 0; i < 6; i++) {
            sb.append(CHARACTERS.charAt(random.nextInt(CHARACTERS.length())));
        }
        return sb.toString();
    }

    // =====================================================
    // FIND PERSON BY EMAIL
    // =====================================================

    private Person findPersonByEmail(String email) {
        if (email == null || email.trim().isEmpty()) {
            return null;
        }

        ContactTypeMaster type = contactTypeMasterRepository.findByContactTypeName("PRIMARY_EMAIL")
                .orElseThrow(() -> new RuntimeException("Contact Type Not Found : PRIMARY_EMAIL"));

        return personContactRepository.findByContactValueAndContactType(email.trim(), type)
                .map(PersonContact::getPerson)
                .orElse(null);
    }

    // =====================================================
    // GET PRIMARY EMAIL
    // =====================================================

    private String getPrimaryEmail(Person person) {
        if (person == null) {
            return null;
        }

        ContactTypeMaster type = contactTypeMasterRepository.findByContactTypeName("PRIMARY_EMAIL")
                .orElseThrow(() -> new RuntimeException("Contact Type Not Found : PRIMARY_EMAIL"));

        return personContactRepository.findByPersonAndContactType(person, type)
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    // =====================================================
    // GET PRIMARY PHONE
    // =====================================================

    private String getPrimaryPhone(Person person) {
        if (person == null) {
            return null;
        }

        ContactTypeMaster type = contactTypeMasterRepository.findByContactTypeName("PRIMARY_PHONE")
                .orElseThrow(() -> new RuntimeException("Contact Type Not Found : PRIMARY_PHONE"));

        return personContactRepository.findByPersonAndContactType(person, type)
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    // =====================================================
    // GET ALTERNATE EMAIL
    // =====================================================

    private String getAlternateEmail(Person person) {
        if (person == null) {
            return null;
        }

        ContactTypeMaster type = contactTypeMasterRepository.findByContactTypeName("ALTERNATE_EMAIL")
                .orElseThrow(() -> new RuntimeException("Contact Type Not Found : ALTERNATE_EMAIL"));

        return personContactRepository.findByPersonAndContactType(person, type)
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    // =====================================================
    // GET ALTERNATE PHONE
    // =====================================================

    private String getAlternatePhone(Person person) {
        if (person == null) {
            return null;
        }

        ContactTypeMaster type = contactTypeMasterRepository.findByContactTypeName("ALTERNATE_PHONE")
                .orElseThrow(() -> new RuntimeException("Contact Type Not Found : ALTERNATE_PHONE"));

        return personContactRepository.findByPersonAndContactType(person, type)
                .map(PersonContact::getContactValue)
                .orElse(null);
    }

    // =====================================================
    // SAVE / UPDATE COMMON CONTACTS
    // =====================================================

    private void saveOrUpdateContacts(Person person, StudentApplicationRequest request) {
        /*
         * COMMON REGISTRATION FORM CONTACTS
         */
        if (request.getContacts() != null && !request.getContacts().isEmpty()) {
            saveCommonContacts(person, request.getContacts());
            return;
        }

        /*
         * LEGACY CONTACTS
         */
        updateSingleContact(person, request.getEmail(), "PRIMARY_EMAIL");
        updateSingleContact(person, request.getPhone(), "PRIMARY_PHONE");
        updateSingleContact(person, request.getAlternateEmail(), "ALTERNATE_EMAIL");
        updateSingleContact(person, request.getAlternatePhone(), "ALTERNATE_PHONE");
    }

    // =====================================================
    // SAVE COMMON CONTACTS
    // =====================================================

    private void saveCommonContacts(Person person, List<PersonContactDto> contacts) {
        if (contacts == null) {
            return;
        }

        for (PersonContactDto requestContact : contacts) {
            if (requestContact == null) {
                continue;
            }

            if (requestContact.getContactValue() == null || requestContact.getContactValue().trim().isEmpty()) {
                continue;
            }

            ContactTypeMaster contactType = null;

            /*
             * FIRST TRY CONTACT TYPE ID
             */
            if (requestContact.getContactTypeId() != null) {
                contactType = contactTypeMasterRepository.findById(requestContact.getContactTypeId()).orElse(null);
            }

            /*
             * THEN TRY CONTACT TYPE NAME
             */
            if (contactType == null && requestContact.getContactTypeName() != null && !requestContact.getContactTypeName().isBlank()) {
                contactType = contactTypeMasterRepository.findByContactTypeNameIgnoreCase(requestContact.getContactTypeName()).orElse(null);
            }

            if (contactType == null) {
                log.warn("Contact type not found. Skipping contact: {}", requestContact.getContactValue());
                continue;
            }

            PersonContact contact = personContactRepository.findByPersonAndContactType(person, contactType)
                    .orElse(new PersonContact());

            contact.setPerson(person);
            contact.setContactType(contactType);
            contact.setContactValue(requestContact.getContactValue().trim());

            personContactRepository.save(contact);
        }
    }

    // =====================================================
    // SAVE SINGLE LEGACY CONTACT
    // =====================================================

    private void updateSingleContact(Person person, String value, String contactTypeName) {
        ContactTypeMaster contactType = contactTypeMasterRepository.findByContactTypeName(contactTypeName)
                .orElseThrow(() -> new RuntimeException("Contact Type Not Found : " + contactTypeName));

        if (value == null || value.trim().isEmpty()) {
            personContactRepository.findByPersonAndContactType(person, contactType)
                    .ifPresent(personContactRepository::delete);
            return;
        }

        PersonContact contact = personContactRepository.findByPersonAndContactType(person, contactType)
                .orElse(new PersonContact());

        contact.setPerson(person);
        contact.setContactType(contactType);
        contact.setContactValue(value.trim());

        personContactRepository.save(contact);
    }

    // =====================================================
    // SAVE PERSON BASIC INFORMATION
    // =====================================================

    private void savePersonBasicInformation(Person person, StudentApplicationRequest request) {
        person.setFirstName(request.getFirstName());
        person.setMiddleName(request.getMiddleName());
        person.setLastName(request.getLastName());

        /*
         * GENDER
         */
        if (request.getGenderId() != null) {
            GenderMaster gender = genderMasterRepository.findById(request.getGenderId())
                    .orElseThrow(() -> new RuntimeException("Gender not found: " + request.getGenderId()));
            person.setGender(gender);
        }

        /*
         * BIRTH YEAR
         */
        if (request.getBirthYear() != null) {
            person.setBirthYear(request.getBirthYear());
        }

        /*
         * NATIONALITY
         */
        if (request.getNationalityId() != null) {
            NationalityMaster nationality = nationalityMasterRepository.findById(request.getNationalityId())
                    .orElseThrow(() -> new RuntimeException("Nationality not found: " + request.getNationalityId()));
            person.setNationality(nationality);
        }

        personRepository.save(person);
    }

    // =====================================================
    // SAVE COMMON ADDRESSES
    // =====================================================

    private void saveCommonAddresses(Person person, List<PersonAddressDto> addresses) {
        if (addresses == null || addresses.isEmpty()) {
            return;
        }
        List<PersonAddressDto> validAddresses = new ArrayList<>();
        for (PersonAddressDto address : addresses) {
            if (address == null) {
                continue;
            }
            boolean hasAnyAddressData = hasText(address.getAddressLine1())
                    || hasText(address.getAddressLine2())
                    || hasText(address.getCity())
                    || hasText(address.getState())
                    || hasText(address.getCountry())
                    || hasText(address.getZipCode());
            if (!hasAnyAddressData) {
                continue;
            }
            if (!hasText(address.getCity())
                    || !hasText(address.getState())
                    || !hasText(address.getCountry())
                    || !hasText(address.getZipCode())) {
                log.warn(
                        "Incomplete address skipped for personId={}, city={}, state={}, country={}, zipCode={}",
                        person.getPersonId(),
                        address.getCity(),
                        address.getState(),
                        address.getCountry(),
                        address.getZipCode()
                );
                continue;
            }
            validAddresses.add(address);
        }
        if (validAddresses.isEmpty()) {
            return;
        }
        personAddressRepository.deleteByPersonPersonId(person.getPersonId());
        for (PersonAddressDto addressRequest : validAddresses) {
            PersonAddress address = new PersonAddress();
            address.setPerson(person);
            address.setAddressLine1(addressRequest.getAddressLine1());
            address.setAddressLine2(addressRequest.getAddressLine2());
            address.setCity(addressRequest.getCity());
            address.setState(addressRequest.getState());
            address.setCountry(addressRequest.getCountry());
            address.setZipcode(addressRequest.getZipCode().trim());
            personAddressRepository.save(address);
        }
    }

    private void saveLegacyAddress(Person person, StudentApplicationRequest request) {
        boolean hasAnyAddressData = hasText(request.getAddressLine())
                || hasText(request.getAddressLine2())
                || hasText(request.getCity())
                || hasText(request.getState())
                || hasText(request.getCountry())
                || hasText(request.getZipCode());
        if (!hasAnyAddressData) {
            return;
        }
        if (!hasText(request.getCity())
                || !hasText(request.getState())
                || !hasText(request.getCountry())
                || !hasText(request.getZipCode())) {
            log.warn(
                    "Incomplete legacy address skipped for personId={}, city={}, state={}, country={}, zipCode={}",
                    person.getPersonId(),
                    request.getCity(),
                    request.getState(),
                    request.getCountry(),
                    request.getZipCode()
            );
            return;
        }
        personAddressRepository.deleteByPersonPersonId(person.getPersonId());
        PersonAddress address = new PersonAddress();
        address.setPerson(person);
        address.setAddressLine1(request.getAddressLine());
        address.setAddressLine2(request.getAddressLine2());
        address.setCity(request.getCity().trim());
        address.setState(request.getState().trim());
        address.setCountry(request.getCountry().trim());
        address.setZipcode(request.getZipCode().trim());
        personAddressRepository.save(address);
    }

    // =====================================================
    // SAVE COMMON VISAS
    // =====================================================

    private void saveCommonVisas(Person person, List<PersonVisaDto> visas) {
        if (visas == null) {
            return;
        }

        personVisaRepository.deleteByPersonPersonId(person.getPersonId());

        for (PersonVisaDto visaRequest : visas) {
            if (visaRequest == null) {
                continue;
            }

            if (visaRequest.getVisaType() == null || visaRequest.getVisaType().isBlank()) {
                continue;
            }

            PersonVisa visa = new PersonVisa();
            visa.setPerson(person);
            visa.setVisaType(visaRequest.getVisaType());
            visa.setEadType(visaRequest.getEadType());
            visa.setVisaExpiryDate(visaRequest.getVisaExpiryDate());

            personVisaRepository.save(visa);
        }
    }

    // =====================================================
    // SAVE LEGACY VISA
    // =====================================================

    private void saveLegacyVisa(Person person, StudentApplicationRequest request) {
        personVisaRepository.deleteByPersonPersonId(person.getPersonId());

        if (request.getVisaType() == null || request.getVisaType().isBlank()) {
            return;
        }

        PersonVisa visa = new PersonVisa();
        visa.setPerson(person);
        visa.setVisaType(request.getVisaType());
        visa.setEadType(request.getEadType());

        if (request.getVisaExpiryDate() != null && !request.getVisaExpiryDate().isBlank()) {
            visa.setVisaExpiryDate(parseSafeDate(request.getVisaExpiryDate()));
        }

        personVisaRepository.save(visa);
    }

    // =====================================================
    // SAVE COMMON EDUCATION
    // =====================================================

    private void saveCommonEducations(Person person, List<PersonEducationDto> educations) {
        if (educations == null) {
            return;
        }

        personEducationRepository.deleteByPersonPersonId(person.getPersonId());

        for (PersonEducationDto eduRequest : educations) {
            if (eduRequest == null) {
                continue;
            }

            boolean isEmpty = (eduRequest.getQualification() == null || eduRequest.getQualification().isBlank())
                    && (eduRequest.getInstituteName() == null || eduRequest.getInstituteName().isBlank())
                    && (eduRequest.getFieldOfStudy() == null || eduRequest.getFieldOfStudy().isBlank())
                    && eduRequest.getPassingYear() == null;

            if (isEmpty) {
                continue;
            }

            PersonEducation education = new PersonEducation();
            education.setPerson(person);
            education.setQualification(eduRequest.getQualification());
            education.setInstituteName(eduRequest.getInstituteName());
            education.setFieldOfStudy(eduRequest.getFieldOfStudy());
            education.setPassingYear(eduRequest.getPassingYear());

            personEducationRepository.save(education);
        }
    }

    // =====================================================
    // SAVE COMMON WORK EXPERIENCE
    // =====================================================

    private void saveCommonWorkExperiences(Person person, List<PersonWorkExperienceDto> workExperiences) {
        if (workExperiences == null) {
            return;
        }

        personWorkExperienceRepository.deleteByPersonPersonId(person.getPersonId());

        for (PersonWorkExperienceDto expRequest : workExperiences) {
            if (expRequest == null) {
                continue;
            }

            boolean isEmpty = (expRequest.getCompanyName() == null || expRequest.getCompanyName().isBlank())
                    && (expRequest.getDesignation() == null || expRequest.getDesignation().isBlank())
                    && expRequest.getStartDate() == null
                    && expRequest.getEndDate() == null
                    && (expRequest.getSkillsUsed() == null || expRequest.getSkillsUsed().isBlank())
                    && (expRequest.getJobDescription() == null || expRequest.getJobDescription().isBlank())
                    && !Boolean.TRUE.equals(expRequest.getCurrentlyWorking());

            if (isEmpty) {
                continue;
            }

            PersonWorkExperience experience = new PersonWorkExperience();
            experience.setPerson(person);
            experience.setCompanyName(expRequest.getCompanyName());
            experience.setDesignation(expRequest.getDesignation());
            experience.setStartDate(expRequest.getStartDate());

            boolean currentlyWorking = Boolean.TRUE.equals(expRequest.getCurrentlyWorking());
            experience.setCurrentlyWorking(currentlyWorking);

            if (currentlyWorking) {
                experience.setEndDate(null);
            } else {
                experience.setEndDate(expRequest.getEndDate());
            }

            experience.setSkillsUsed(expRequest.getSkillsUsed());
            experience.setJobDescription(expRequest.getJobDescription());

            personWorkExperienceRepository.save(experience);
        }
    }

    // =====================================================
    // SAVE COMMON DOCUMENT METADATA
    // =====================================================

    private void saveCommonDocumentMetadata(Person person, List<PersonDocumentDto> documents) {
        if (documents == null) {
            return;
        }

        for (PersonDocumentDto documentRequest : documents) {
            if (documentRequest == null) {
                continue;
            }

            if (documentRequest.getDocumentType() == null || documentRequest.getDocumentType().isBlank()) {
                continue;
            }

            PersonDocument document = null;

            /*
             * UPDATE EXISTING DOCUMENT BY ID
             */
            if (documentRequest.getPersonDocumentId() != null) {
                document = personDocumentRepository.findById(documentRequest.getPersonDocumentId())
                        .filter(existing -> existing.getPerson().getPersonId().equals(person.getPersonId()))
                        .orElse(null);
            }

            /*
             * FIND EXISTING DOCUMENT BY TYPE
             */
            if (document == null) {
                List<PersonDocument> existingDocuments = personDocumentRepository.findByPersonPersonId(person.getPersonId());
                for (PersonDocument existing : existingDocuments) {
                    if (documentRequest.getDocumentType().equals(existing.getDocumentType())) {
                        document = existing;
                        break;
                    }
                }
            }

            /*
             * CREATE NEW DOCUMENT
             */
            if (document == null) {
                document = new PersonDocument();
                document.setPerson(person);
            }

            document.setDocumentType(documentRequest.getDocumentType());
            document.setDocumentNumber(documentRequest.getDocumentNumber());

            if (documentRequest.getFileName() != null && !documentRequest.getFileName().isBlank()) {
                document.setFileName(documentRequest.getFileName());
            }

            if (documentRequest.getContentType() != null && !documentRequest.getContentType().isBlank()) {
                document.setContentType(documentRequest.getContentType());
            }

            if (documentRequest.getFileSize() != null) {
                document.setFileSize(documentRequest.getFileSize());
            }

            personDocumentRepository.save(document);
        }
    }

    // =====================================================
    // SAVE EMERGENCY CONTACTS (PERMANENT SERVICE FIX)
    // =====================================================

    private void saveEmergencyContacts(Person person, List<PersonEmergencyContactRequest> emergencyContacts) {
        if (emergencyContacts == null || emergencyContacts.isEmpty()) {
            return;
        }

        List<PersonEmergencyContactRequest> validContacts = new ArrayList<>();

        for (PersonEmergencyContactRequest request : emergencyContacts) {
            if (request == null) {
                continue;
            }

            // DTO ke saare @NotBlank required fields checks
            boolean isValidRecord = hasText(request.getContactName())
                    && hasText(request.getRelationship())
                    && hasText(request.getPhoneNumber())
                    && hasText(request.getAddressLine1())
                    && hasText(request.getCity())
                    && hasText(request.getState())
                    && hasText(request.getCountry())
                    && hasText(request.getZipcode());

            // Partial/Empty records ko drop karke crash hone se bachayein
            if (!isValidRecord) {
                log.warn("Skipping invalid/incomplete emergency contact for personId={}", person.getPersonId());
                continue;
            }

            validContacts.add(request);
        }

        if (validContacts.isEmpty()) {
            return;
        }

        // Existing delete-and-reinsert batch update
        personEmergencyContactRepository.deleteByPersonPersonId(person.getPersonId());

        for (PersonEmergencyContactRequest request : validContacts) {
            PersonEmergencyContact emergencyContact = new PersonEmergencyContact();

            emergencyContact.setPerson(person);
            emergencyContact.setContactName(request.getContactName().trim());
            emergencyContact.setRelationship(request.getRelationship().trim());
            emergencyContact.setPhoneNumber(request.getPhoneNumber().trim());
            emergencyContact.setAddressLine1(request.getAddressLine1().trim());

            emergencyContact.setAddressLine2(
                    hasText(request.getAddressLine2()) ? request.getAddressLine2().trim() : null
            );

            emergencyContact.setCity(request.getCity().trim());
            emergencyContact.setState(request.getState().trim());
            emergencyContact.setCountry(request.getCountry().trim());
            emergencyContact.setZipcode(request.getZipcode().trim());

            personEmergencyContactRepository.save(emergencyContact);
        }
    }

    // =====================================================
    // SAVE SINGLE LEGACY DOCUMENT
    // =====================================================

    private void saveDocument(Person person, String documentType, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return;
        }

        try {
            PersonDocument document = personDocumentRepository.findByPersonPersonId(person.getPersonId())
                    .stream()
                    .filter(existing -> documentType.equals(existing.getDocumentType()))
                    .findFirst()
                    .orElseGet(PersonDocument::new);

            document.setPerson(person);
            document.setDocumentType(documentType);
            document.setFileName(file.getOriginalFilename());
            document.setContentType(file.getContentType());
            document.setFileSize(file.getSize());
            document.setFileData(file.getBytes());

            personDocumentRepository.save(document);

        } catch (IOException e) {
            throw new RuntimeException("Failed to save document: " + documentType, e);
        }
    }

    // =====================================================
    // SAVE LEGACY DOCUMENT FILE
    // =====================================================

    private void saveDocuments(Person person, StudentApplicationRequest request) {
        List<PersonDocumentDto> documents = request.getDocuments();
        List<MultipartFile> documentFiles = request.getDocumentFiles();

        if (documents == null || documents.isEmpty()) {
            return;
        }

        for (int i = 0; i < documents.size(); i++) {
            PersonDocumentDto documentRequest = documents.get(i);

            if (documentRequest == null || !hasText(documentRequest.getDocumentType())) {
                continue;
            }

            PersonDocument document = null;

            if (documentRequest.getPersonDocumentId() != null) {
                document = personDocumentRepository.findById(documentRequest.getPersonDocumentId())
                        .filter(existing -> existing.getPerson().getPersonId().equals(person.getPersonId()))
                        .orElse(null);
            }

            if (document == null) {
                List<PersonDocument> existingDocuments = personDocumentRepository.findByPersonPersonId(person.getPersonId());
                for (PersonDocument existing : existingDocuments) {
                    if (documentRequest.getDocumentType().equals(existing.getDocumentType())) {
                        document = existing;
                        break;
                    }
                }
            }

            if (document == null) {
                document = new PersonDocument();
                document.setPerson(person);
            }

            document.setDocumentType(documentRequest.getDocumentType());
            document.setDocumentNumber(documentRequest.getDocumentNumber());

            MultipartFile file = null;
            if (documentFiles != null && documentFiles.size() > i) {
                file = documentFiles.get(i);
            }

            if (file != null && !file.isEmpty()) {
                try {
                    document.setFileName(file.getOriginalFilename());
                    document.setContentType(file.getContentType());
                    document.setFileSize(file.getSize());
                    document.setFileData(file.getBytes());
                } catch (IOException e) {
                    throw new RuntimeException("Failed to save document: " + documentRequest.getDocumentType(), e);
                }
            } else {
                if (hasText(documentRequest.getFileName())) {
                    document.setFileName(documentRequest.getFileName());
                }
                if (hasText(documentRequest.getContentType())) {
                    document.setContentType(documentRequest.getContentType());
                }
                if (documentRequest.getFileSize() != null) {
                    document.setFileSize(documentRequest.getFileSize());
                }
            }

            personDocumentRepository.save(document);
        }
    }

    // =====================================================
    // SAVE CORE PROFILE TABLES
    // =====================================================

    private void saveCoreProfileTables(Person person, StudentApplicationRequest request) {
        // BASIC PERSON INFORMATION
        savePersonBasicInformation(person, request);

        // CONTACTS
        saveOrUpdateContacts(person, request);

        // ADDRESSES
        if (request.getAddresses() != null && !request.getAddresses().isEmpty()) {
            saveCommonAddresses(person, request.getAddresses());
        } else {
            saveLegacyAddress(person, request);
        }

        // VISAS
        if (request.getVisas() != null && !request.getVisas().isEmpty()) {
            saveCommonVisas(person, request.getVisas());
        } else {
            saveLegacyVisa(person, request);
        }

        // EDUCATION
        if (request.getEducations() != null) {
            saveCommonEducations(person, request.getEducations());
        }

        // WORK EXPERIENCE
        if (request.getWorkExperiences() != null) {
            saveCommonWorkExperiences(person, request.getWorkExperiences());
        }

        // COMMON DOCUMENT METADATA
        if (request.getDocuments() != null) {
            saveDocuments(person, request);
        }

        // LEGACY DOCUMENT FILES
        if (request.getResume() != null && !request.getResume().isEmpty()) {
            saveDocument(person, DOC_RESUME, request.getResume());
        }

        if (request.getTranscript() != null && !request.getTranscript().isEmpty()) {
            saveDocument(person, DOC_TRANSCRIPT, request.getTranscript());
        }

        if (request.getIdProof() != null && !request.getIdProof().isEmpty()) {
            saveDocument(person, DOC_ID_PROOF, request.getIdProof());
        }

        // EMERGENCY CONTACTS
        if (request.getEmergencyContacts() != null) {
            saveEmergencyContacts(person, request.getEmergencyContacts());
        }
    }

    // =====================================================
    // SYNC APPLICATION FIELDS
    // =====================================================

    private void syncApplicationFields(StudentApplicationRequest request, StudentApplication application) {
        if (request.getCurrentStep() != null) {
            application.setCurrentStep(request.getCurrentStep());
        }
    }

    // =====================================================
    // SAVE APPLICATION
    // =====================================================

    @Transactional
    public StudentRegistrationResponse saveApplication(StudentApplicationRequest request) {
        /*
         * EMAIL MAY COME FROM COMMON CONTACT STRUCTURE.
         */
        String email = resolvePrimaryEmail(request);

        Person person = findPersonByEmail(email);

        if (person == null) {
            person = new Person();
            person.setFirstName(request.getFirstName());
            person.setMiddleName(request.getMiddleName());
            person.setLastName(request.getLastName());

            person = personRepository.save(person);

            saveOrUpdateContacts(person, request);
        }

        StudentApplication application = studentApplicationRepository.findById(person.getPersonId())
                .orElse(new StudentApplication());

        application.setPerson(person);

        leadRepository.findById(person.getPersonId())
                .ifPresent(lead -> {
                    leadAssignmentRepository.findByLead_PersonIdAndIsActiveTrue(lead.getPersonId())
                            .ifPresent(assignment -> application.setCounselor(assignment.getEmployee()));

                    lead.setLeadStatus(getLeadStatus("CONVERTED"));
                    leadRepository.save(lead);
                });

        ApplicationStageMaster stage = applicationStageRepository.findByApplicationStageName("REGISTERED")
                .orElseThrow(() -> new RuntimeException("Stage REGISTERED Not Found"));

        application.setApplicationStage(stage);

        syncApplicationFields(request, application);

        studentApplicationRepository.save(application);

        // ================================================
        // PASSWORD GENERATION
        // DO NOT CHANGE
        // ================================================

        String generatedPassword = generatePassword();

        User user = userRepository.findByUsername(email).orElse(null);

        if (user == null) {
            user = new User();
            user.setUsername(email);

            // PASSWORD REMAINS PLAIN TEXT
            user.setPassword(generatedPassword);
            user.setPerson(person);
            user.setIsActive(true);
            user.setIsLocked(false);
            user.setFailedAttempts(0);
            user.setMustChangePassword(true);
            user.setPasswordChangedAt(null);

            user = userRepository.save(user);

            assignRoleToUser(user, "LEAD");

        } else {
            log.debug("User already exists for email {}. Role will not be changed during application save.", email);
        }

        saveCoreProfileTables(person, request);

        return StudentRegistrationResponse.builder()
                .personId(person.getPersonId())
                .username(email)
                .temporaryPassword(generatedPassword)
                .message("Student Registration Completed Successfully")
                .build();
    }

    // =====================================================
    // SAVE STUDENT PROFILE
    // =====================================================

    @Transactional
    public void saveStudentProfile(StudentApplicationRequest request) {
        String email = resolvePrimaryEmail(request);

        Person person = findPersonByEmail(email);

        if (person == null) {
            throw new RuntimeException("Person not found with email: " + email);
        }

        StudentApplication application = studentApplicationRepository.findById(person.getPersonId())
                .orElse(new StudentApplication());

        application.setPerson(person);

        syncApplicationFields(request, application);

        studentApplicationRepository.save(application);

        saveCoreProfileTables(person, request);
    }

    // =====================================================
    // UPDATE APPLICATION
    // =====================================================

    @Transactional
    public void updateApplication(StudentApplicationRequest request) {
        String email = resolvePrimaryEmail(request);

        Person person = findPersonByEmail(email);

        if (person == null) {
            throw new RuntimeException("Person Not Found");
        }

        StudentApplication application = studentApplicationRepository.findById(person.getPersonId())
                .orElseThrow(() -> new RuntimeException("Application Not Found"));

        syncApplicationFields(request, application);

        studentApplicationRepository.save(application);

        saveCoreProfileTables(person, request);
    }

    // =====================================================
    // FINAL SUBMIT
    // =====================================================

    @Transactional
    public void finalSubmit(String email) {
        Person person = findPersonByEmail(email);

        if (person == null) {
            throw new RuntimeException("Person not found");
        }

        StudentApplication application = studentApplicationRepository.findById(person.getPersonId())
                .orElseThrow(() -> new RuntimeException("Application Not Found"));

        ApplicationStageMaster submittedStage = applicationStageRepository.findByApplicationStageName("SUBMITTED")
                .orElseThrow(() -> new RuntimeException("Stage SUBMITTED Not Found"));

        application.setApplicationStage(submittedStage);
        application.setAppliedDate(LocalDate.now());
        application.setRecheckReason(null);

        studentApplicationRepository.save(application);
    }

    // =====================================================
    // GET STUDENT PROFILE
    // =====================================================

    @Transactional(readOnly = true)
    public StudentApplicationResponse getStudentProfile(String email) {
        Person person = findPersonByEmail(email);

        if (person == null) {
            throw new RuntimeException("Person Not Found with email: " + email);
        }

        StudentApplication application = studentApplicationRepository.findById(person.getPersonId()).orElse(null);

        List<PersonAddress> addresses = personAddressRepository.findByPersonPersonId(person.getPersonId());
        PersonAddress address = addresses.isEmpty() ? null : addresses.get(0);

        List<PersonVisa> visas = personVisaRepository.findByPersonPersonId(person.getPersonId());
        PersonVisa visa = visas.isEmpty() ? null : visas.get(0);

        List<PersonEducation> eduEntities = personEducationRepository.findByPersonPersonId(person.getPersonId());
        List<EducationRequest> eduList = new ArrayList<>();

        for (PersonEducation edu : eduEntities) {
            EducationRequest eduDto = new EducationRequest();
            eduDto.setQualification(edu.getQualification());
            eduDto.setInstituteName(edu.getInstituteName());
            eduDto.setFieldOfStudy(edu.getFieldOfStudy());

            if (edu.getPassingYear() != null) {
                eduDto.setPassingYear(String.valueOf(edu.getPassingYear()));
            }

            eduList.add(eduDto);
        }

        List<PersonWorkExperience> expEntities = personWorkExperienceRepository.findByPersonPersonId(person.getPersonId());
        List<ExperienceRequest> expList = new ArrayList<>();

        for (PersonWorkExperience exp : expEntities) {
            ExperienceRequest expDto = new ExperienceRequest();
            expDto.setCompanyName(exp.getCompanyName());
            expDto.setDesignation(exp.getDesignation());
            expDto.setStartDate(exp.getStartDate());
            expDto.setEndDate(exp.getEndDate());
            expDto.setCurrentlyWorking(Boolean.TRUE.equals(exp.getCurrentlyWorking()));

            expList.add(expDto);
        }

        List<PersonDocument> docEntities = personDocumentRepository.findByPersonPersonId(person.getPersonId());

        String resumeUrl = null;
        String transcriptUrl = null;
        String idProofUrl = null;

        for (PersonDocument doc : docEntities) {
            if (doc.getDocumentType() == null) {
                continue;
            }

            String fileUrl = "/api/person-documents/" + doc.getPersonDocumentId() + "/file";

            if (DOC_RESUME.equals(doc.getDocumentType())) {
                resumeUrl = fileUrl;
            } else if (DOC_ID_PROOF.equals(doc.getDocumentType())) {
                idProofUrl = fileUrl;
            } else if (DOC_TRANSCRIPT.equals(doc.getDocumentType())) {
                transcriptUrl = fileUrl;
            }
        }

        return StudentApplicationResponse.builder()
                .personId(person.getPersonId())
                .currentStep(application != null ? application.getCurrentStep() : 0)
                .firstName(person.getFirstName())
                .middleName(person.getMiddleName())
                .lastName(person.getLastName())
                .genderId(person.getGender() != null ? person.getGender().getGenderId() : null)
                .nationalityId(person.getNationality() != null ? person.getNationality().getNationalityId() : null)
                .birthYear(person.getBirthYear() != null ? person.getBirthYear().getValue() : null)
                .email(getPrimaryEmail(person))
                .phone(getPrimaryPhone(person))
                .alternatePhone(getAlternatePhone(person))
                .alternateEmail(getAlternateEmail(person))
                .city(address != null ? address.getCity() : null)
                .state(address != null ? address.getState() : null)
                .country(address != null ? address.getCountry() : null)
                .zipcode(address != null ? address.getZipcode() : null)
                .visaType(visa != null ? visa.getVisaType() : null)
                .eadType(visa != null ? visa.getEadType() : null)
                .visaExpiryDate(visa != null ? visa.getVisaExpiryDate() : null)
                .resume(resumeUrl)
                .transcript(transcriptUrl)
                .idProof(idProofUrl)
                .recheckReason(application != null ? application.getRecheckReason() : null)
                .applicationStage(application != null && application.getApplicationStage() != null
                        ? application.getApplicationStage().getApplicationStageName()
                        : "NOT_STARTED")
                .educations(eduList)
                .experiences(expList)
                .build();
    }

    // =====================================================
    // PARSE SAFE DATE
    // =====================================================

    private LocalDate parseSafeDate(String dateStr) {
        List<DateTimeFormatter> formatters = new ArrayList<>();
        formatters.add(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        formatters.add(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        formatters.add(DateTimeFormatter.ofPattern("MM/dd/yyyy"));
        formatters.add(DateTimeFormatter.ofPattern("yyyy/MM/dd"));

        for (DateTimeFormatter formatter : formatters) {
            try {
                return LocalDate.parse(dateStr.trim(), formatter);
            } catch (DateTimeParseException ignored) {
            }
        }

        throw new RuntimeException("Invalid Date format. Supported formats are yyyy-MM-dd, dd/MM/yyyy, MM/dd/yyyy, yyyy/MM/dd");
    }

    // =====================================================
    // GET APPLICATION STAGE
    // =====================================================

    @Transactional(readOnly = true)
    public StudentApplicationStageResponse getApplicationStage(String email) {
        Person person = findPersonByEmail(email);

        if (person == null) {
            throw new RuntimeException("Person Not Found");
        }

        StudentApplication application = studentApplicationRepository.findById(person.getPersonId())
                .orElseThrow(() -> new RuntimeException("Application Not Found"));

        Long applicationStageId = application.getApplicationStage() != null
                ? application.getApplicationStage().getApplicationStageId()
                : null;

        String stageName = application.getApplicationStage() != null
                ? application.getApplicationStage().getApplicationStageName()
                : "NOT_STARTED";

        String currentStage;

        if ("APPLICATION_STARTED".equals(stageName)
                || "DRAFT".equals(stageName)
                || "SUBMITTED".equals(stageName)) {

            currentStage = stageName;

        } else {

            StudentBatch studentBatch = studentBatchRepository.findTopByStudentApplicationOrderByAssignedDateDesc(application)
                    .orElse(null);

            if (studentBatch == null) {
                currentStage = "WAITING_BATCH";
            } else {
                LocalDate startDate = studentBatch.getBatch().getStartDate();

                currentStage = LocalDate.now().isBefore(startDate)
                        ? "WAITING_BATCH"
                        : "TRAINING";
            }
        }

        return new StudentApplicationStageResponse(
                applicationStageId,
                stageName,
                currentStage,
                application.getRecheckReason()
        );
    }

    // =====================================================
    // UPDATE APPLICATION STAGE
    // =====================================================

    @Transactional
    public void updateApplicationStage(String email, Long applicationStageId) {
        Person person = findPersonByEmail(email);

        if (person == null) {
            throw new RuntimeException("Person Not Found");
        }

        StudentApplication app = studentApplicationRepository.findById(person.getPersonId())
                .orElseThrow(() -> new RuntimeException("Application Not Found"));

        ApplicationStageMaster stage = applicationStageRepository.findById(applicationStageId)
                .orElseThrow(() -> new RuntimeException("Application Stage Not Found"));

        app.setApplicationStage(stage);

        studentApplicationRepository.save(app);
    }

    // =====================================================
    // ASSIGN ROLE
    // =====================================================

    private void assignRoleToUser(User user, String roleName) {
        Role role = roleRepository.findByRoleName(roleName)
                .orElseThrow(() -> new RuntimeException(roleName + " role not found"));

        UserRole userRole = userRoleRepository.findByUser(user)
                .orElseGet(UserRole::new);

        userRole.setUser(user);
        userRole.setRole(role);

        userRoleRepository.save(userRole);
    }

    // =====================================================
    // GET LEAD STATUS
    // =====================================================

    private LeadStatusMaster getLeadStatus(String statusName) {
        return leadStatusMasterRepository.findByStatusName(statusName)
                .orElseThrow(() -> new RuntimeException("Lead Status not found : " + statusName));
    }

    // =====================================================
    // PROMOTE TO STUDENT
    // =====================================================

    @Transactional
    public void promoteToStudent(Long personId) {
        User user = userRepository.findByPersonPersonId(personId)
                .orElseThrow(() -> new RuntimeException("User not found for personId: " + personId));

        Role studentRole = roleRepository.findByRoleName("STUDENT")
                .orElseThrow(() -> new RuntimeException("STUDENT role not found"));

        UserRole userRole = userRoleRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("User role not found for userId: " + user.getUserId()));

        userRole.setRole(studentRole);

        userRoleRepository.save(userRole);

        log.info("User promoted to STUDENT. userId={}, personId={}", user.getUserId(), personId);
    }

    // =====================================================
    // RESOLVE PRIMARY EMAIL
    // =====================================================

    private String resolvePrimaryEmail(StudentApplicationRequest request) {
        /*
         * COMMON CONTACT ARRAY
         */
        if (request.getContacts() != null) {
            for (PersonContactDto contact : request.getContacts()) {
                if (contact == null) {
                    continue;
                }

                if (contact.getContactTypeName() != null
                        && "PRIMARY_EMAIL".equalsIgnoreCase(contact.getContactTypeName())
                        && contact.getContactValue() != null
                        && !contact.getContactValue().isBlank()) {

                    return contact.getContactValue().trim();
                }
            }
        }

        /*
         * LEGACY EMAIL
         */
        return request.getEmail();
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }
}