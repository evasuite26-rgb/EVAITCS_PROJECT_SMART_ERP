package com.lms_erp.student.service;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.common.storage.FileStorageService;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.lead.entity.LeadStatusMaster;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.repository.LeadAssignmentRepository;
import com.lms_erp.lead.repository.LeadRepository;
import com.lms_erp.lead.repository.LeadStatusMasterRepository;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.lead.service.EmployeeCredentialCryptoService;
import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonContactDto;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEducationDto;
import com.lms_erp.person.dto.PersonEmergencyContactRequest;
import com.lms_erp.person.dto.PersonEmergencyContactResponse;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.person.dto.PersonWorkExperienceDto;
import com.lms_erp.person.entity.AddressTypeMaster;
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
import com.lms_erp.person.repository.AddressTypeMasterRepository;
import com.lms_erp.person.repository.ContactTypeMasterRepository;
import com.lms_erp.person.repository.CountryMasterRepository;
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
import com.lms_erp.person.service.HistoryActorResolver;
import com.lms_erp.student.dto.EducationRequest;
import com.lms_erp.student.dto.ExperienceRequest;
import com.lms_erp.student.dto.StudentApplicationRequest;
import com.lms_erp.student.dto.StudentApplicationResponse;
import com.lms_erp.student.dto.StudentApplicationStageResponse;
import com.lms_erp.student.dto.StudentRegistrationResponse;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.CandidatePrivacyConsent;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.CandidatePrivacyConsentRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.user.entity.Role;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.entity.UserRole;
import com.lms_erp.user.repository.RoleRepository;
import com.lms_erp.user.repository.UserRepository;
import com.lms_erp.user.repository.UserRoleRepository;
import lombok.RequiredArgsConstructor;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.dto.BatchResponse;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import com.lms_erp.student.dto.CandidatePrivacyConsentRequest;
import com.lms_erp.student.dto.PolicyAcceptanceRequest;
import com.lms_erp.student.dto.PolicyVersionResponse;
import com.lms_erp.student.entity.PolicyVersion;
import com.lms_erp.student.repository.PolicyVersionRepository;
import com.lms_erp.student.entity.CandidatePolicyReview;
import com.lms_erp.student.repository.CandidatePolicyReviewRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.EnumMap;


import java.io.IOException;
import java.io.InputStream;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class StudentApplicationService {

    private final PersonAddressRepository personAddressRepository;
    private final AddressTypeMasterRepository addressTypeMasterRepository;
    private final PersonEducationRepository personEducationRepository;
    private final PersonVisaRepository personVisaRepository;
    private final PersonDocumentRepository personDocumentRepository;
    private final PersonWorkExperienceRepository personWorkExperienceRepository;
    private final PersonEmergencyContactRepository personEmergencyContactRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final ApplicationStageRepository applicationStageRepository;
    private final PersonRepository personRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmployeeCredentialCryptoService credentialCryptoService;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final LeadRepository leadRepository;
    private final StudentBatchRepository studentBatchRepository;
    private final PersonContactRepository personContactRepository;
    private final ContactTypeMasterRepository contactTypeMasterRepository;
    private final GenderMasterRepository genderMasterRepository;
    private final NationalityMasterRepository nationalityMasterRepository;
    private final CountryMasterRepository countryMasterRepository;
    private final LeadStatusMasterRepository leadStatusMasterRepository;
    private final LeadAssignmentRepository leadAssignmentRepository;
    private final EmployeeRepository employeeRepository;
    private final NotificationService notificationService;
    private final HistoryActorResolver historyActorResolver;
    private final FileStorageService fileStorageService;
    private final StudentStageHistoryService studentStageHistoryService;
    private final BatchRepository batchRepository;
    private final CandidatePrivacyConsentRepository candidatePrivacyConsentRepository;
    private static final String CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom random = new SecureRandom();
    private final PolicyVersionRepository policyVersionRepository;
    private final CandidatePolicyReviewRepository candidatePolicyReviewRepository;

    private String generatePassword() {
        return com.lms_erp.common.util.PasswordGenerator.generateInvitationPassword();
    }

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

    private void saveOrUpdateContacts(Person person, StudentApplicationRequest request) {

        if (request.getContacts() != null && !request.getContacts().isEmpty()) {
            saveCommonContacts(person, request.getContacts());
            return;
        }

        updateSingleContact(person, request.getEmail(), "PRIMARY_EMAIL");
        updateSingleContact(person, request.getPhone(), "PRIMARY_PHONE");
        updateSingleContact(person, request.getAlternateEmail(), "ALTERNATE_EMAIL");
        updateSingleContact(person, request.getAlternatePhone(), "ALTERNATE_PHONE");
    }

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

            if (requestContact.getContactTypeId() != null) {
                contactType = contactTypeMasterRepository.findById(requestContact.getContactTypeId()).orElse(null);
            }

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

    private void savePersonBasicInformation(Person person, StudentApplicationRequest request) {
        person.setFirstName(request.getFirstName());
        person.setMiddleName(request.getMiddleName());
        person.setLastName(request.getLastName());

        if (request.getGenderId() != null) {
            GenderMaster gender = genderMasterRepository.findById(request.getGenderId())
                    .orElseThrow(() -> new RuntimeException("Gender not found: " + request.getGenderId()));
            person.setGender(gender);
        }

        if (request.getBirthYear() != null) {
            person.setBirthYear(request.getBirthYear());
        }

        if (request.getNationalityId() != null) {
            NationalityMaster nationality = nationalityMasterRepository.findById(request.getNationalityId())
                    .orElseThrow(() -> new RuntimeException("Nationality not found: " + request.getNationalityId()));
            person.setNationality(nationality);
        }

        personRepository.save(person);
    }

    private void saveCommonAddresses(Person person, List<PersonAddressDto> addresses) {
        if (person == null || addresses == null) {
            return;
        }

        List<PersonAddress> existingAddresses =
                personAddressRepository.findByPersonPersonId(person.getPersonId());

        for (PersonAddressDto addressRequest : addresses) {
            if (addressRequest == null) {
                continue;
            }

            boolean hasAnyAddressData =
                    hasText(addressRequest.getAddressLine1())
                            || hasText(addressRequest.getAddressLine2())
                            || hasText(addressRequest.getCity())
                            || hasText(addressRequest.getState())
                            || hasText(addressRequest.getCountry())
                            || hasText(addressRequest.getZipCode());

            if (!hasAnyAddressData) {
                continue;
            }

            boolean hasRequiredAddressFields =
                    hasText(addressRequest.getCity())
                            && hasText(addressRequest.getState())
                            && hasText(addressRequest.getCountry())
                            && hasText(addressRequest.getZipCode());

            if (!hasRequiredAddressFields) {
                log.debug(
                        "Skipping incomplete address draft for personId={}, addressType={}",
                        person.getPersonId(),
                        addressRequest.getAddressTypeName()
                );
                continue;
            }

            AddressTypeMaster addressType = resolveAddressType(addressRequest);

            PersonAddress address = findExistingAddress(
                    person,
                    addressRequest,
                    addressType,
                    existingAddresses
            );

            if (address == null && addressType != null) {
                address = existingAddresses.stream()
                        .filter(existing ->
                                existing.getAddressType() == null
                                        && existing.getPerson() != null
                                        && person.getPersonId().equals(
                                        existing.getPerson().getPersonId()
                                )
                        )
                        .findFirst()
                        .orElse(null);

                if (address != null) {
                    address.setAddressType(addressType);
                }
            }

            if (address == null) {
                address = new PersonAddress();
                address.setPerson(person);
                existingAddresses.add(address);
            }

            if (addressType != null) {
                address.setAddressType(addressType);
            }

            address.setAddressLine1(
                    normalize(addressRequest.getAddressLine1())
            );

            address.setAddressLine2(
                    normalize(addressRequest.getAddressLine2())
            );

            address.setCity(
                    normalize(addressRequest.getCity())
            );

            address.setState(
                    normalize(addressRequest.getState())
            );

            address.setCountryMaster(resolveAddressCountry(normalize(addressRequest.getCountry())));

            address.setZipcode(
                    normalize(addressRequest.getZipCode())
            );

            PersonAddress savedAddress =
                    personAddressRepository.save(address);

            if (address.getAddressId() == null
                    && savedAddress.getAddressId() != null) {
                address.setAddressId(savedAddress.getAddressId());
            }
        }
    }

    private PersonAddress findExistingAddress(
            Person person,
            PersonAddressDto request,
            AddressTypeMaster addressType,
            List<PersonAddress> existingAddresses) {

        if (request.getAddressId() != null) {
            PersonAddress byId = existingAddresses.stream()
                    .filter(address ->
                            address.getAddressId() != null
                                    && address.getAddressId().equals(request.getAddressId()))
                    .findFirst()
                    .orElse(null);

            if (byId != null
                    && byId.getPerson() != null
                    && person.getPersonId().equals(byId.getPerson().getPersonId())) {
                return byId;
            }
        }

        if (addressType != null) {
            return existingAddresses.stream()
                    .filter(address ->
                            address.getAddressType() != null
                                    && addressType.getAddressTypeId() != null
                                    && addressType.getAddressTypeId().equals(
                                    address.getAddressType().getAddressTypeId()))
                    .findFirst()
                    .orElse(null);
        }

        if (hasText(request.getAddressTypeName())) {
            return existingAddresses.stream()
                    .filter(address ->
                            address.getAddressType() != null
                                    && hasText(address.getAddressType().getAddressTypeName())
                                    && address.getAddressType().getAddressTypeName()
                                    .equalsIgnoreCase(request.getAddressTypeName().trim()))
                    .findFirst()
                    .orElse(null);
        }

        return null;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();

        return trimmed.isEmpty() ? null : trimmed;
    }

    private AddressTypeMaster resolveAddressType(PersonAddressDto addressRequest) {
        if (addressRequest.getAddressTypeId() != null) {
            return addressTypeMasterRepository.findById(addressRequest.getAddressTypeId()).orElse(null);
        }

        if (hasText(addressRequest.getAddressTypeName())) {
            return addressTypeMasterRepository
                    .findByAddressTypeNameIgnoreCase(addressRequest.getAddressTypeName().trim())
                    .orElse(null);
        }

        return null;
    }

    private void saveLegacyAddress(Person person, StudentApplicationRequest request) {
        boolean hasAnyAddressData =
                hasText(request.getAddressLine())
                        || hasText(request.getAddressLine2())
                        || hasText(request.getCity())
                        || hasText(request.getState())
                        || hasText(request.getCountry())
                        || hasText(request.getZipCode());

        if (!hasAnyAddressData) {
            return;
        }

        PersonAddress address = personAddressRepository
                .findByPersonPersonId(person.getPersonId())
                .stream()
                .findFirst()
                .orElseGet(PersonAddress::new);

        address.setPerson(person);
        address.setAddressLine1(normalize(request.getAddressLine()));
        address.setAddressLine2(normalize(request.getAddressLine2()));
        address.setCity(normalize(request.getCity()));
        address.setState(normalize(request.getState()));
        address.setCountryMaster(resolveAddressCountry(normalize(request.getCountry())));
        address.setZipcode(normalize(request.getZipCode()));

        personAddressRepository.save(address);
    }

    private void validateFinalAddress(Person person) {
        List<PersonAddress> addresses =
                personAddressRepository.findByPersonPersonId(person.getPersonId());

        if (addresses == null || addresses.isEmpty()) {
            throw new RuntimeException("Address is required");
        }

        PersonAddress address = addresses.stream()
                .filter(item ->
                        item.getAddressType() != null
                                && hasText(item.getAddressType().getAddressTypeName())
                                && "CURRENT".equalsIgnoreCase(
                                item.getAddressType().getAddressTypeName()))
                .findFirst()
                .orElse(null);

        if (address == null) {
            address = addresses.get(0);
        }

        if (!hasText(address.getAddressLine1())) {
            throw new RuntimeException("Address Line 1 is required");
        }

        if (!hasText(address.getCity())) {
            throw new RuntimeException("City is required");
        }

        if (!hasText(address.getState())) {
            throw new RuntimeException("State is required");
        }

        if (!hasText(address.getCountry())) {
            throw new RuntimeException("Country is required");
        }

        if (!hasText(address.getZipcode())) {
            throw new RuntimeException("Zip Code is required");
        }
    }

    private boolean isUnitedStatesNationality(NationalityMaster nationality) {
        if (nationality == null || !hasText(nationality.getNationalityName())) {
            return false;
        }

        String nationalityName = nationality.getNationalityName().trim().toLowerCase();

        return nationalityName.equals("united states")
                || nationalityName.equals("united states of america")
                || nationalityName.equals("usa")
                || nationalityName.equals("u.s.a.")
                || nationalityName.equals("american");
    }


    // Added by Shweta - 2026-09-29
    private void validateVisaRules(
            Person person,
            PersonVisaDto visaRequest) {

        if (person == null) {
            throw new RuntimeException("Person is required");
        }

        if (visaRequest == null) {
            return;
        }

        String visaType =
                normalize(visaRequest.getVisaType());

        String eadType =
                normalize(visaRequest.getEadType());

        if (!hasText(visaType)) {
            throw new RuntimeException(
                    "Visa Type is required"
            );
        }

        NationalityMaster nationality =
                person.getNationality();

        if (nationality == null) {
            throw new RuntimeException(
                    "Nationality is required before Visa Type"
            );
        }

        boolean isAmerican =
                isUnitedStatesNationality(nationality);

        /*
         * =========================================================
         * U.S. NATIONALITY
         * =========================================================
         */
        if (isAmerican) {

            if (!"US Citizen".equalsIgnoreCase(visaType)) {

                throw new RuntimeException(
                        "U.S. nationality requires Visa Type: US Citizen"
                );
            }

            return;
        }

        /*
         * =========================================================
         * NON-U.S. NATIONALITY
         * =========================================================
         *
         * Non-U.S. nationals may have acquired U.S. citizenship.
         * Therefore all three visa types are allowed:
         *
         * US Citizen
         * Green Card
         * EAD
         */
        if ("US Citizen".equalsIgnoreCase(visaType)) {
            return;
        }

        if ("Green Card".equalsIgnoreCase(visaType)) {
            return;
        }

        /*
         * =========================================================
         * EAD
         * =========================================================
         */
        if ("EAD".equalsIgnoreCase(visaType)) {

            if (!hasText(eadType)) {

                throw new RuntimeException(
                        "Type of EAD is required for EAD"
                );
            }

            if ("Other".equalsIgnoreCase(eadType)
                    && !hasText(visaRequest.getOtherEadType())) {

                throw new RuntimeException(
                        "Please specify EAD Type"
                );
            }

            if (visaRequest.getVisaExpiryDate() == null) {

                throw new RuntimeException(
                        "Visa Expiry is required for EAD"
                );
            }

            return;
        }

        throw new RuntimeException(
                "Invalid Visa Type"
        );
    }

    private void saveCommonVisas(
            Person person,
            List<PersonVisaDto> visas) {

        if (person == null || visas == null) {
            return;
        }

        /*
         * =========================================================
         * VALIDATE FIRST
         * =========================================================
         *
         * Existing visa records are deleted only after
         * all incoming records pass validation.
         */
        for (PersonVisaDto visaRequest : visas) {

            if (visaRequest == null) {
                continue;
            }

            /*
             * Completely empty row is ignored during draft save.
             */
            if (!hasText(visaRequest.getVisaType())
                    && !hasText(visaRequest.getEadType())
                    && !hasText(visaRequest.getOtherEadType())
                    && visaRequest.getVisaExpiryDate() == null) {
                continue;
            }

            validateVisaRules(person, visaRequest);
        }

        /*
         * =========================================================
         * DELETE OLD VISA RECORDS
         * =========================================================
         */
        personVisaRepository.deleteByPersonPersonId(
                person.getPersonId()
        );

        /*
         * =========================================================
         * SAVE NEW VISA RECORDS
         * =========================================================
         */
        for (PersonVisaDto visaRequest : visas) {

            if (visaRequest == null) {
                continue;
            }

            /*
             * Skip completely empty row.
             */
            if (!hasText(visaRequest.getVisaType())
                    && !hasText(visaRequest.getEadType())
                    && !hasText(visaRequest.getOtherEadType())
                    && visaRequest.getVisaExpiryDate() == null) {
                continue;
            }

            PersonVisa visa = new PersonVisa();

            visa.setPerson(person);

            visa.setVisaType(
                    normalize(visaRequest.getVisaType())
            );

            /*
             * =====================================================
             * EAD
             * =====================================================
             */
            if ("EAD".equalsIgnoreCase(
                    visaRequest.getVisaType())) {

                visa.setEadType(
                        normalize(visaRequest.getEadType())
                );

                if ("Other".equalsIgnoreCase(
                        visaRequest.getEadType())) {

                    visa.setOtherEadType(
                            normalize(visaRequest.getOtherEadType())
                    );

                } else {

                    visa.setOtherEadType(null);
                }

                visa.setVisaExpiryDate(
                        visaRequest.getVisaExpiryDate()
                );

            }

            /*
             * =====================================================
             * US CITIZEN / GREEN CARD
             * =====================================================
             */
            else {

                visa.setEadType(null);
                visa.setOtherEadType(null);
                visa.setVisaExpiryDate(null);
            }

            personVisaRepository.save(visa);
        }
    }

    private void saveLegacyVisa(Person person, StudentApplicationRequest request) {
        personVisaRepository.deleteByPersonPersonId(person.getPersonId());

        if (request.getVisaType() == null || request.getVisaType().isBlank()) {
            return;
        }

        PersonVisa visa = new PersonVisa();
        visa.setPerson(person);
        visa.setVisaType(request.getVisaType());
        visa.setEadType(request.getEadType());
        visa.setOtherEadType(request.getOtherEadType());

        if (request.getVisaExpiryDate() != null && !request.getVisaExpiryDate().isBlank()) {
            visa.setVisaExpiryDate(parseSafeDate(request.getVisaExpiryDate()));
        }

        personVisaRepository.save(visa);
    }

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

    private void saveEmergencyContacts(
            Person person,
            List<PersonEmergencyContactRequest> emergencyContacts,
            Integer currentStep) {

        if (person == null || emergencyContacts == null || emergencyContacts.isEmpty()) {
            return;
        }

        List<PersonEmergencyContactRequest> validContacts = new ArrayList<>();

        for (PersonEmergencyContactRequest request : emergencyContacts) {

            if (request == null) {
                continue;
            }

            boolean hasAnyData =
                    hasText(request.getContactName())
                            || hasText(request.getRelationship())
                            || hasText(request.getPhoneNumber())
                            || hasText(request.getAddressLine1())
                            || hasText(request.getAddressLine2())
                            || hasText(request.getCity())
                            || hasText(request.getState())
                            || hasText(request.getCountry())
                            || hasText(request.getZipcode());

            if (!hasAnyData) {
                continue;
            }

            boolean isValidRecord =
                    hasText(request.getContactName())
                            && hasText(request.getRelationship())
                            && hasText(request.getPhoneNumber())
                            && hasText(request.getCountry());

            if (!isValidRecord) {
                log.debug(
                        "Skipping incomplete emergency contact draft for personId={}",
                        person.getPersonId()
                );
                continue;
            }

            String currentAddressCountry =
                    getCurrentAddressCountry(person);

            String emergencyContactCountry =
                    request.getCountry();

            if (hasText(currentAddressCountry)
                    && hasText(emergencyContactCountry)
                    && !normalize(currentAddressCountry)
                    .equalsIgnoreCase(
                            normalize(emergencyContactCountry)
                    )) {

                log.debug(
                        "Skipping emergency contact because country does not match current address country. personId={}",
                        person.getPersonId()
                );
                continue;
            }

            validContacts.add(request);
        }

        if (validContacts.isEmpty()) {
            return;
        }

        personEmergencyContactRepository.deleteByPersonPersonId(
                person.getPersonId()
        );

        for (PersonEmergencyContactRequest request : validContacts) {

            PersonEmergencyContact emergencyContact =
                    new PersonEmergencyContact();

            emergencyContact.setPerson(person);

            emergencyContact.setContactName(
                    request.getContactName().trim()
            );

            emergencyContact.setRelationship(
                    request.getRelationship().trim()
            );

            emergencyContact.setPhoneNumber(
                    request.getPhoneNumber().trim()
            );

            emergencyContact.setAddressLine1(
                    hasText(request.getAddressLine1())
                            ? request.getAddressLine1().trim()
                            : null
            );

            emergencyContact.setAddressLine2(
                    hasText(request.getAddressLine2())
                            ? request.getAddressLine2().trim()
                            : null
            );

            emergencyContact.setCity(
                    hasText(request.getCity())
                            ? request.getCity().trim()
                            : null
            );

            emergencyContact.setState(
                    hasText(request.getState())
                            ? request.getState().trim()
                            : null
            );

            emergencyContact.setCountry(
                    request.getCountry().trim()
            );

            emergencyContact.setZipcode(
                    hasText(request.getZipcode())
                            ? request.getZipcode().trim()
                            : null
            );

            personEmergencyContactRepository.save(emergencyContact);
        }
    }

    private String getCurrentAddressCountry(Person person) {

        if (person == null) {
            return null;
        }

        List<PersonAddress> addresses =
                personAddressRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        if (addresses == null || addresses.isEmpty()) {
            return null;
        }

        return addresses.stream()
                .filter(address ->
                        address != null
                                && address.getAddressType() != null
                                && hasText(
                                address.getAddressType()
                                        .getAddressTypeName()
                        )
                                && "CURRENT".equalsIgnoreCase(
                                address.getAddressType()
                                        .getAddressTypeName()
                        )
                )
                .map(PersonAddress::getCountry)
                .filter(this::hasText)
                .findFirst()
                .orElse(null);
    }

    private void validateResumePdf(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please upload a valid Resume PDF file."
            );
        }

        // Maximum 5 MB
        long maxSize = 5L * 1024 * 1024;

        if (file.getSize() > maxSize) {
            throw new IllegalArgumentException(
                    "Resume PDF must not exceed 5 MB."
            );
        }

        // Validate filename extension
        String fileName = file.getOriginalFilename();

        if (fileName == null ||
                !fileName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {

            throw new IllegalArgumentException(
                    "Resume must be in PDF format only."
            );
        }

        // Validate MIME type
        if (!"application/pdf".equalsIgnoreCase(
                file.getContentType())) {

            throw new IllegalArgumentException(
                    "Only PDF files are allowed for Resume."
            );
        }

        // Validate actual PDF file signature
        try (java.io.InputStream inputStream = file.getInputStream()) {

            byte[] header = inputStream.readNBytes(5);

            byte[] pdfSignature = {
                    0x25, 0x50, 0x44, 0x46, 0x2D
            };

            if (!java.util.Arrays.equals(header, pdfSignature)) {
                throw new IllegalArgumentException(
                        "Invalid Resume file. Please upload a genuine PDF."
                );
            }

        } catch (IOException e) {
            throw new IllegalArgumentException(
                    "Unable to validate Resume PDF file.",
                    e
            );
        }
    }


    private void saveDocuments(
            Person person,
            StudentApplicationRequest request
    ) {
        List<PersonDocumentDto> documents = request.getDocuments();
        List<MultipartFile> documentFiles = request.getDocumentFiles();
        List<Integer> documentFileIndexes = request.getDocumentFileIndexes();

        if (documents == null || documents.isEmpty()) {
            return;
        }

        Map<Integer, MultipartFile> filesByDocumentIndex = new HashMap<>();

        if (documentFiles != null && documentFileIndexes != null) {
            int size = Math.min(
                    documentFiles.size(),
                    documentFileIndexes.size()
            );

            for (int i = 0; i < size; i++) {
                MultipartFile file = documentFiles.get(i);
                Integer documentIndex = documentFileIndexes.get(i);

                if (documentIndex != null
                        && documentIndex >= 0
                        && documentIndex < documents.size()
                        && file != null
                        && !file.isEmpty()) {

                    filesByDocumentIndex.put(documentIndex, file);
                }
            }
        }

        // Backward-compatible mapping when file indexes are not provided.
        if ((documentFileIndexes == null || documentFileIndexes.isEmpty())
                && documentFiles != null
                && documentFiles.size() == documents.size()) {

            for (int i = 0; i < documentFiles.size(); i++) {
                MultipartFile file = documentFiles.get(i);

                if (file != null && !file.isEmpty()) {
                    filesByDocumentIndex.put(i, file);
                }
            }
        }

        List<PersonDocument> existingDocuments =
                personDocumentRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        Set<Long> processedDocumentIds = new HashSet<>();

        for (int i = 0; i < documents.size(); i++) {
            PersonDocumentDto documentRequest = documents.get(i);

            if (documentRequest == null
                    || !hasText(documentRequest.getDocumentType())) {
                continue;
            }

            String documentType =
                    documentRequest.getDocumentType().trim();

            MultipartFile file = filesByDocumentIndex.get(i);


// Resume must be a PDF file only
            if ("RESUME".equalsIgnoreCase(documentType)
                    && file != null
                    && !file.isEmpty()) {

                validateResumePdf(file);
            }


            PersonDocument document = findExistingDocument(
                    person,
                    documentRequest,
                    documentType,
                    existingDocuments,
                    processedDocumentIds
            );

            /*
- A new empty upload slot is not an uploaded document.

- Do not insert a blank row merely because the user

- selected an ID type or opened an upload field.

             */
            if (document == null && (file == null || file.isEmpty())) {
                log.debug(
                        "Skipping empty document slot. personId={}, type={}, index={}",
                        person.getPersonId(),
                        documentType,
                        i
                );
                continue;
            }

            /*
- Create a database row only when an actual file exists.

             */
            if (document == null) {
                document = new PersonDocument();
                document.setPerson(person);
                document.setDocumentType(documentType);
            }

            document.setDocumentType(documentType);
// Added by Shweta - 2026-11-04
            if (file != null && !file.isEmpty()) {

                String oldStorageKey = document.getStorageKey();

                String newStorageKey = fileStorageService.upload(
                        file,
                        "student-documents/" + person.getPersonId()
                );

                // Added by Shweta - 2026-11-04
                // If the DB transaction rolls back, clean up this newly uploaded S3 object.
                deleteS3ObjectAfterRollback(newStorageKey);

                try {
                    document.setStorageKey(newStorageKey);
                    document.setFileName(
                            normalize(file.getOriginalFilename())
                    );
                    document.setContentType(
                            normalize(file.getContentType())
                    );
                    document.setFileSize(file.getSize());

                    PersonDocument savedDocument =
                            personDocumentRepository.save(document);

// Delete the old S3 object only after the database transaction commits.
                    if (oldStorageKey != null
                            && !oldStorageKey.isBlank()
                            && !oldStorageKey.equals(newStorageKey)) {

                        deleteS3ObjectAfterCommit(oldStorageKey);
                    }

                    if (savedDocument.getPersonDocumentId() != null) {
                        processedDocumentIds.add(
                                savedDocument.getPersonDocumentId()
                        );
                    }

                    if (document.getPersonDocumentId() == null) {
                        existingDocuments.add(savedDocument);
                    }

                    continue;

                } catch (RuntimeException ex) {
                    throw ex;
                }
            }

            PersonDocument savedDocument =
                    personDocumentRepository.save(document);

            if (savedDocument.getPersonDocumentId() != null) {
                processedDocumentIds.add(
                        savedDocument.getPersonDocumentId()
                );
            }

            /*
- Keep the in-memory list updated so later items in this

- same request cannot accidentally create a duplicate.

             */
            if (document.getPersonDocumentId() == null) {
                existingDocuments.add(savedDocument);
            }
        }
    }

    private PersonDocument findExistingDocument(
            Person person,
            PersonDocumentDto request,
            String documentType,
            List<PersonDocument> existingDocuments,
            Set<Long> processedDocumentIds
    ) {
        if (person == null || existingDocuments == null) {
            return null;
        }

        Long personId = person.getPersonId();
        Long requestedDocumentId = request.getPersonDocumentId();

        /*
         * 1. Preferred matching: exact document ID.
         * Never update a document belonging to another person.
         */
        if (requestedDocumentId != null) {
            return existingDocuments.stream()
                    .filter(document ->
                            document.getPersonDocumentId() != null
                                    && document.getPersonDocumentId()
                                    .equals(requestedDocumentId)
                                    && document.getPerson() != null
                                    && document.getPerson().getPersonId() != null
                                    && document.getPerson().getPersonId()
                                    .equals(personId))
                    .findFirst()
                    .orElse(null);
        }

        /*
         * 2. Fallback for older frontend payloads that do not yet
         * contain personDocumentId.
         *
         * Match an existing row of the same type only once per request.
         * This prevents repeated autosaves from creating new rows.
         */
        return existingDocuments.stream()
                .filter(document ->
                        document.getPersonDocumentId() != null
                                && document.getPerson() != null
                                && document.getPerson().getPersonId() != null
                                && document.getPerson().getPersonId()
                                .equals(personId)
                                && hasText(document.getDocumentType())
                                && documentType.equalsIgnoreCase(
                                document.getDocumentType().trim()
                        )
                                && !processedDocumentIds.contains(
                                document.getPersonDocumentId()
                        ))
                .findFirst()
                .orElse(null);
    }

    private void saveCoreProfileTables(Person person, StudentApplicationRequest request) {

        savePersonBasicInformation(person, request);

        saveOrUpdateContacts(person, request);

        if (request.getAddresses() != null) {
            saveCommonAddresses(person, request.getAddresses());
        } else {
            saveLegacyAddress(person, request);
        }
        if (request.getEmergencyContacts() != null) {
            saveEmergencyContacts(person, request.getEmergencyContacts(), request.getCurrentStep());
        }

        // Added by Shweta
        Integer currentStep = request.getCurrentStep();

        boolean isVisaStepCompleted =
                currentStep != null && currentStep >= 7;

        if (isVisaStepCompleted
                && request.getVisas() != null
                && !request.getVisas().isEmpty()) {

            saveCommonVisas(person, request.getVisas());
        }



        if (request.getEducations() != null) {
            saveCommonEducations(person, request.getEducations());
        }

        if (request.getWorkExperiences() != null) {
            saveCommonWorkExperiences(person, request.getWorkExperiences());
        }

        if (request.getDocuments() != null
                && !request.getDocuments().isEmpty()) {

            saveDocuments(
                    person,
                    request
            );
        }

    }

    private void syncApplicationFields(StudentApplicationRequest request, StudentApplication application) {
        if (request.getCurrentStep() != null) {
            application.setCurrentStep(request.getCurrentStep());
        }
    }

    @Transactional
    public StudentRegistrationResponse saveApplication(StudentApplicationRequest request) {

        String email = resolvePrimaryEmail(request);

        Person person;

        if (request.getCandidateId() != null) {

            person = personRepository.findById(request.getCandidateId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Candidate not found with personId: "
                                            + request.getCandidateId()
                            ));

            if (personContactRepository.existsEmailForAnotherPerson(
                    email,
                    person.getPersonId()
            )) {
                throw new RuntimeException(
                        "This email is already registered with another person."
                );
            }

        } else {

            person = findPersonByEmail(email);

            if (person == null) {
                person = new Person();
                person.setFirstName(request.getFirstName());
                person.setMiddleName(request.getMiddleName());
                person.setLastName(request.getLastName());

                person = personRepository.save(person);
            }
        }

        saveOrUpdateContacts(person, request);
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

        ApplicationStageMaster stage = applicationStageRepository
                .findByApplicationStageName("REGISTERED")
                .orElseThrow(() ->
                        new RuntimeException("Stage REGISTERED Not Found")
                );

// Added by Shweta - 2026-10-30
        ApplicationStageMaster oldStage = application.getApplicationStage();

        application.setApplicationStage(stage);

        syncApplicationFields(request, application);

// Parent must exist before inserting FK-based history.
        studentApplicationRepository.save(application);

        studentStageHistoryService.recordApplicationChange(
                application,
                oldStage,
                stage,
                historyActorResolver.requireCurrentPerson(),
                "USER",
                "Application registered"
        );

        User user =
                userRepository
                        .findByPersonPersonId(person.getPersonId())
                        .orElse(null);

        // Only create and return a new temporary password when a new login
        // account is actually created. Never write plaintext to users.password.
        String generatedPassword = null;

        if (user == null) {

            generatedPassword = generatePassword();
            user = new User();
            user.setUsername(email);
            user.setPassword(passwordEncoder.encode(generatedPassword));
            user.setTemporaryPasswordEncrypted(
                    credentialCryptoService.encrypt(generatedPassword)
            );
            user.setPerson(person);
            user.setIsActive(true);
            user.setIsLocked(false);
            user.setFailedAttempts(0);
            user.setMustChangePassword(true);
            user.setPasswordChangedAt(null);

            user = userRepository.save(user);

            assignRoleToUser(user, "LEAD");

        } else {

            user.setUsername(email);
            userRepository.save(user);
        }
        saveCoreProfileTables(person, request);

        return StudentRegistrationResponse.builder()
                .personId(person.getPersonId())
                .username(email)
                .temporaryPassword(generatedPassword)
                .message("Student Registration Completed Successfully")
                .build();
    }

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

    @Transactional
    public StudentApplicationResponse updateApplication(StudentApplicationRequest request) {
        String email = resolvePrimaryEmail(request);

        Person person = findPersonByEmail(email);
        if (person == null) {
            throw new RuntimeException("Person Not Found");
        }

        StudentApplication application = studentApplicationRepository
                .findByPersonPersonIdForUpdate(person.getPersonId())
                .orElseThrow(() -> new RuntimeException("Application Not Found"));

        syncApplicationFields(request, application);

        studentApplicationRepository.save(application);

        saveCoreProfileTables(person, request);

        return getStudentProfile(email);
    }

    // Added by Shweta - 2026-09-29
    private void validateFinalVisa(Person person) {

        List<PersonVisa> visas =
                personVisaRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        if (visas == null || visas.isEmpty()) {
            throw new RuntimeException("Visa Type is required");
        }

        PersonVisa visa = visas.get(0);

        if (!hasText(visa.getVisaType())) {
            throw new RuntimeException("Visa Type is required");
        }

        NationalityMaster nationality =
                person.getNationality();

        if (nationality == null) {
            throw new RuntimeException(
                    "Nationality is required before final submission"
            );
        }

        boolean isAmerican =
                isUnitedStatesNationality(nationality);

        /*
         * =========================================================
         * U.S. NATIONALITY
         * =========================================================
         */
        if (isAmerican) {

            if (!"US Citizen".equalsIgnoreCase(visa.getVisaType())) {

                throw new RuntimeException(
                        "U.S. nationality requires Visa Type: US Citizen"
                );
            }

            return;
        }

        if ("US Citizen".equalsIgnoreCase(visa.getVisaType())) {
            return;
        }

        if ("Green Card".equalsIgnoreCase(visa.getVisaType())) {
            return;
        }

        /*
         * =========================================================
         * EAD
         * =========================================================
         */
        if ("EAD".equalsIgnoreCase(visa.getVisaType())) {

            if (!hasText(visa.getEadType())) {
                throw new RuntimeException(
                        "Type of EAD is required"
                );
            }

            if ("Other".equalsIgnoreCase(visa.getEadType())
                    && !hasText(visa.getOtherEadType())) {

                throw new RuntimeException(
                        "Please specify EAD Type"
                );
            }

            if (visa.getVisaExpiryDate() == null) {
                throw new RuntimeException(
                        "Visa Expiry is required for EAD"
                );
            }

            return;
        }

        throw new RuntimeException(
                "Invalid Visa Type"
        );
    }


    // Added by Shweta - 2026-12-04
// Version-specific policy acceptance and application submission
// happen atomically in one database transaction.
    @Transactional
    public void finalSubmit(
            String email,
            String clientIp,
            String userAgent,
            CandidatePrivacyConsentRequest consentRequest
    ) {

        if (consentRequest == null
                || consentRequest.getPolicyAcceptances() == null
                || consentRequest.getPolicyAcceptances().size() != 2) {

            throw HttpException.badRequest(
                    "Both required policies must be accepted."
            );
        }

        Person person = findPersonByEmail(email);

        if (person == null) {
            throw HttpException.notFound("Person not found.");
        }

        Long personId = person.getPersonId();

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonIdForUpdate(personId)
                        .orElseThrow(() ->
                                HttpException.notFound("Application not found.")
                        );

        // Existing application validations.
        validateFinalAddress(person);
        validateFinalVisa(person);
        validateFinalEmergencyContacts(person);

        List<PolicyVersion> activePolicies =
                policyVersionRepository.findPublishedPolicies(UtcDateTime.now());

        EnumMap<PolicyVersion.PolicyCode, PolicyVersion> latest =
                new EnumMap<>(PolicyVersion.PolicyCode.class);

        for (PolicyVersion policy : activePolicies) {
            latest.putIfAbsent(policy.getPolicyCode(), policy);
        }

        if (latest.size() != 2) {
            throw HttpException.badRequest(
                    "Required policies are not currently available."
            );
        }

        Map<Long, PolicyAcceptanceRequest> submittedAcceptances =
                new HashMap<>();

        for (PolicyAcceptanceRequest acceptance :
                consentRequest.getPolicyAcceptances()) {

            if (acceptance == null
                    || acceptance.getPolicyVersionId() == null
                    || acceptance.getContentSha256() == null
                    || acceptance.getContentSha256().isBlank()) {

                throw HttpException.badRequest(
                        "Invalid policy acceptance details."
                );
            }

            if (submittedAcceptances.put(
                    acceptance.getPolicyVersionId(),
                    acceptance
            ) != null) {
                throw HttpException.badRequest(
                        "Duplicate policy acceptance detected."
                );
            }
        }

        LocalDateTime submittedAtUtc = UtcDateTime.now();

        String safeUserAgent = userAgent;

        if (safeUserAgent != null && safeUserAgent.length() > 500) {
            safeUserAgent = safeUserAgent.substring(0, 500);
        }

        for (PolicyVersion.PolicyCode code :
                List.of(
                        PolicyVersion.PolicyCode.PRIVACY_POLICY,
                        PolicyVersion.PolicyCode.INFORMATION_SECURITY_POLICY
                )) {

            PolicyVersion policy = latest.get(code);

            if (policy == null) {
                throw HttpException.badRequest(
                        "A required policy is unavailable: " + code
                );
            }

            PolicyAcceptanceRequest acceptance =
                    submittedAcceptances.get(policy.getPolicyVersionId());

            if (acceptance == null) {
                throw HttpException.badRequest(
                        "Both required policies must be accepted."
                );
            }

            String actualHash = calculateSha256(policy.getContent());

            if (!actualHash.equalsIgnoreCase(policy.getContentSha256())
                    || !actualHash.equalsIgnoreCase(acceptance.getContentSha256())) {

                throw HttpException.badRequest(
                        "A policy has changed. Please review the latest version."
                );
            }

            boolean alreadyAccepted =
                    candidatePrivacyConsentRepository
                            .existsByPersonIdAndPolicyVersionId(
                                    personId,
                                    policy.getPolicyVersionId()
                            );

            if (!alreadyAccepted) {

                CandidatePrivacyConsent consent =
                        CandidatePrivacyConsent.builder()
                                .personId(personId)
                                .policyVersionId(policy.getPolicyVersionId())
                                .consentedAt(submittedAtUtc)
                                .ipAddress(clientIp)
                                .userAgent(safeUserAgent)
                                .build();

                candidatePrivacyConsentRepository.save(consent);
            }
            // Added by Shweta - 2026-12-04
// Final consent must follow the persisted review acknowledgement.
            boolean policyReviewed =
                    candidatePolicyReviewRepository
                            .existsByPersonIdAndPolicyVersionId(
                                    personId,
                                    policy.getPolicyVersionId()
                            )
                            ||
                            candidatePrivacyConsentRepository
                                    .existsByPersonIdAndPolicyVersionId(
                                            personId,
                                            policy.getPolicyVersionId()
                                    );

            if (!policyReviewed) {
                throw HttpException.badRequest(
                        "Please review both required policy documents before submission."
                );
            }
        }

        ApplicationStageMaster submittedStage =
                applicationStageRepository
                        .findByApplicationStageName("SUBMITTED")
                        .orElseThrow(() ->
                                new RuntimeException("Stage SUBMITTED Not Found")
                        );

        ApplicationStageMaster oldStage =
                application.getApplicationStage();

        studentStageHistoryService.recordApplicationChange(
                application,
                oldStage,
                submittedStage,
                historyActorResolver.requireCurrentPerson(),
                "USER",
                "Candidate accepted Privacy Policy and Information Security & Data Handling Policy and submitted application"
        );

        application.setApplicationStage(submittedStage);
        application.setAppliedDate(submittedAtUtc.toLocalDate());
        application.setSubmittedAt(submittedAtUtc);
        application.setSubmittedIp(clientIp);
        application.setRecheckReason(null);

        studentApplicationRepository.save(application);


// Added by Shweta - 2026-12-04
// Preserve the existing counselor notification flow.

        Employee counselor = application.getCounselor();

        if (counselor != null) {

            notificationService.notifyEmployee(
                    counselor,
                    application,
                    null,
                    "Application Submitted",
                    buildPersonName(person) + " has submitted the application.",
                    NotificationType.APPLICATION_SUBMITTED
            );
        }
    }

        @Transactional(readOnly = true)
    public StudentApplicationResponse getStudentProfile(String email) {
        Person person = findPersonByEmail(email);

        if (person == null) {
            throw new RuntimeException("Person Not Found with email: " + email);
        }

        StudentApplication application = studentApplicationRepository.findById(person.getPersonId()).orElse(null);

        List<PersonAddress> addresses = personAddressRepository.findByPersonPersonId(person.getPersonId());

        PersonAddress address = addresses.stream()
                .filter(item ->
                        item.getAddressType() != null
                                && hasText(item.getAddressType().getAddressTypeName())
                                && "CURRENT".equalsIgnoreCase(
                                item.getAddressType().getAddressTypeName()))
                .findFirst()
                .orElse(addresses.isEmpty() ? null : addresses.get(0));

        List<PersonAddressDto> addressList = new ArrayList<>();

        for (PersonAddress personAddress : addresses) {
            PersonAddressDto addressDto = new PersonAddressDto();

            addressDto.setAddressId(personAddress.getAddressId());
            addressDto.setAddressLine1(personAddress.getAddressLine1());
            addressDto.setAddressLine2(personAddress.getAddressLine2());
            addressDto.setCity(personAddress.getCity());
            addressDto.setState(personAddress.getState());
            addressDto.setCountry(personAddress.getCountry());
            addressDto.setZipCode(personAddress.getZipcode());

            if (personAddress.getAddressType() != null) {
                addressDto.setAddressTypeId(
                        personAddress.getAddressType().getAddressTypeId()
                );
                addressDto.setAddressTypeName(
                        personAddress.getAddressType().getAddressTypeName()
                );
            }

            addressList.add(addressDto);
        }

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

        List<PersonDocumentDto> documentList = new ArrayList<>();

        for (PersonDocument document : docEntities) {
            PersonDocumentDto documentDto = new PersonDocumentDto();

            documentDto.setPersonDocumentId(document.getPersonDocumentId());
            documentDto.setDocumentType(document.getDocumentType());
            documentDto.setFileName(document.getFileName());
            documentDto.setContentType(document.getContentType());
            documentDto.setFileSize(document.getFileSize());
            documentDto.setFileUrl(
                    "/api/person-documents/"
                            + document.getPersonDocumentId()
                            + "/file"
            );
            documentList.add(documentDto);
        }

        List<PersonEmergencyContact> emergencyContactEntities =
                personEmergencyContactRepository.findByPersonPersonId(person.getPersonId());

        List<PersonEmergencyContactResponse> emergencyContactList = new ArrayList<>();

        for (PersonEmergencyContact emergencyContact : emergencyContactEntities) {
            PersonEmergencyContactResponse emergencyDto = new PersonEmergencyContactResponse();

            emergencyDto.setEmergencyContactId(emergencyContact.getEmergencyContactId());
            emergencyDto.setPersonId(person.getPersonId());
            emergencyDto.setContactName(emergencyContact.getContactName());
            emergencyDto.setRelationship(emergencyContact.getRelationship());
            emergencyDto.setPhoneNumber(emergencyContact.getPhoneNumber());
            emergencyDto.setAddressLine1(emergencyContact.getAddressLine1());
            emergencyDto.setAddressLine2(emergencyContact.getAddressLine2());
            emergencyDto.setCity(emergencyContact.getCity());
            emergencyDto.setState(emergencyContact.getState());
            emergencyDto.setCountry(emergencyContact.getCountry());
            emergencyDto.setZipcode(emergencyContact.getZipcode());
            emergencyDto.setCreatedAt(emergencyContact.getCreatedAt());
            emergencyDto.setUpdatedAt(emergencyContact.getUpdatedAt());

            emergencyContactList.add(emergencyDto);
        }
        List<PersonVisaDto> visaList = new ArrayList<>();

        for (PersonVisa personVisa : visas) {
            PersonVisaDto visaDto = new PersonVisaDto();

            visaDto.setPersonVisaId(personVisa.getPersonVisaId());
            visaDto.setVisaType(personVisa.getVisaType());
            visaDto.setEadType(personVisa.getEadType());
            visaDto.setOtherEadType(personVisa.getOtherEadType());
            visaDto.setVisaExpiryDate(personVisa.getVisaExpiryDate());

            visaList.add(visaDto);
        }

        return StudentApplicationResponse.builder()
                .personId(person.getPersonId())
                .currentStep(application != null ? application.getCurrentStep() : 0)
                .firstName(person.getFirstName())
                .middleName(person.getMiddleName())
                .lastName(person.getLastName())
                .genderId(person.getGender() != null ? person.getGender().getGenderId() : null)
                .gender(person.getGender() != null ? person.getGender().getGenderName() : null)
                .nationalityId(person.getNationality() != null ? person.getNationality().getNationalityId() : null)
                .nationality(person.getNationality() != null ? person.getNationality().getNationalityName() : null)
                .birthYear(person.getBirthYear() != null ? person.getBirthYear().getValue() : null)
                .email(getPrimaryEmail(person))
                .phone(getPrimaryPhone(person))
                .alternatePhone(getAlternatePhone(person))
                .alternateEmail(getAlternateEmail(person))

                .addressLine(address != null ? address.getAddressLine1() : null)
                .addressLine2(address != null ? address.getAddressLine2() : null)
                .city(address != null ? address.getCity() : null)
                .state(address != null ? address.getState() : null)
                .country(address != null ? address.getCountry() : null)
                .zipcode(address != null ? address.getZipcode() : null)
                .addresses(addressList)

                .visaType(visa != null ? visa.getVisaType() : null)
                .eadType(visa != null ? visa.getEadType() : null)
                .otherEadType(visa != null ? visa.getOtherEadType() : null)
                .visaExpiryDate(visa != null ? visa.getVisaExpiryDate() : null)

                .documents(documentList)

                .educations(eduList)

                .experiences(expList)

                .emergencyContacts(emergencyContactList)
                .recheckReason(application != null ? application.getRecheckReason() : null)
                .applicationStage(application != null && application.getApplicationStage() != null
                        ? application.getApplicationStage().getApplicationStageName()
                        : "NOT_STARTED")
                .build();
    }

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

                currentStage = UtcDateTime.now().toLocalDate().isBefore(startDate)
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

        // Added by Shweta - 2026-10-30
        ApplicationStageMaster oldStage = app.getApplicationStage();

        studentStageHistoryService.recordApplicationChange(
                app,
                oldStage,
                stage,
                historyActorResolver.requireCurrentPerson(),
                "USER",
                "Application stage updated"
        );

        app.setApplicationStage(stage);

        studentApplicationRepository.save(app);
    }

    private void assignRoleToUser(User user, String roleName) {
        Role role = roleRepository.findByRoleName(roleName)
                .orElseThrow(() -> new RuntimeException(roleName + " role not found"));

        UserRole userRole = userRoleRepository.findByUser(user)
                .orElseGet(UserRole::new);

        userRole.setUser(user);
        userRole.setRole(role);

        userRoleRepository.save(userRole);
    }

    private LeadStatusMaster getLeadStatus(String statusName) {
        return leadStatusMasterRepository.findByStatusName(statusName)
                .orElseThrow(() -> new RuntimeException("Lead Status not found : " + statusName));
    }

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

    private String resolvePrimaryEmail(StudentApplicationRequest request) {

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

        return request.getEmail();
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }



    private void validateFinalDocuments(Person person) {

        List<PersonDocument> documents =
                personDocumentRepository.findByPersonPersonId(
                        person.getPersonId()
                );

        Set<String> uploadedTypes = new HashSet<>();

        if (documents != null) {
            for (PersonDocument doc : documents) {
                if (doc == null || !hasText(doc.getFileName())) {
                    continue;
                }

                String type = normalize(doc.getDocumentType());

                if (type != null) {
                    uploadedTypes.add(type.trim().toUpperCase(Locale.ROOT));
                }
            }
        }

        // Resume mandatory
        if (!uploadedTypes.contains("RESUME")) {
            throw new RuntimeException(
                    "Please upload your Resume before submitting the application."
            );
        }


        // Validate already saved Resume PDF
        PersonDocument savedResume = documents.stream()
                .filter(doc ->
                        doc != null
                                && "RESUME".equalsIgnoreCase(
                                normalize(doc.getDocumentType())
                        )
                                && hasText(doc.getFileName())
                )
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Please upload your Resume."
                ));



        boolean validPdf =
                savedResume.getFileName()
                        .toLowerCase(Locale.ROOT)
                        .endsWith(".pdf")
                        && "application/pdf".equalsIgnoreCase(
                        savedResume.getContentType()
                )
                        && hasValidPdfSignature(savedResume.getStorageKey());


        if (!validPdf) {
            throw new IllegalArgumentException(
                    "Your existing Resume is not a valid PDF. Please upload a PDF Resume."
            );
        }

        boolean hasPassport = uploadedTypes.contains("ID_PASSPORT");

        boolean hasGovernmentId =
                uploadedTypes.contains("ID_GOVERNMENT_ID");

        boolean hasDrivingFront =
                uploadedTypes.contains("ID_DRIVING_LICENSE_FRONT");

        boolean hasDrivingBack =
                uploadedTypes.contains("ID_DRIVING_LICENSE_BACK");

        // Driving License: both sides required
        if (hasDrivingFront && !hasDrivingBack) {
            throw new RuntimeException(
                    "Please upload the Back Image of your Driving License."
            );
        }

        if (hasDrivingBack && !hasDrivingFront) {
            throw new RuntimeException(
                    "Please upload the Front Image of your Driving License."
            );
        }

        boolean hasValidIdProof =
                hasPassport
                        || hasGovernmentId
                        || (hasDrivingFront && hasDrivingBack);

        if (!hasValidIdProof) {
            throw new RuntimeException(
                    "Please upload a valid ID Proof before submitting the application."
            );
        }
    }

    private void validateFinalEmergencyContacts(Person person) {

        List<PersonEmergencyContact> contacts =
                personEmergencyContactRepository
                        .findByPersonPersonId(
                                person.getPersonId()
                        );

        if (contacts == null || contacts.isEmpty()) {
            throw new RuntimeException(
                    "At least one emergency contact is required"
            );
        }

        String currentAddressCountry =
                getCurrentAddressCountry(person);

        if (!hasText(currentAddressCountry)) {
            throw new RuntimeException(
                    "Current address country is required before final submission"
            );
        }

        for (PersonEmergencyContact contact : contacts) {

            if (contact == null) {
                continue;
            }

            if (!hasText(contact.getCountry())) {
                throw new RuntimeException(
                        "Emergency contact country is required"
                );
            }

            if (!normalize(currentAddressCountry)
                    .equalsIgnoreCase(
                            normalize(contact.getCountry())
                    )) {

                throw new RuntimeException(
                        "Emergency contact country must match your current address country."
                );
            }
        }
    }
    private String buildPersonName(Person person) {
        if (person == null) {
            return "Student";
        }

        return java.util.stream.Stream.of(
                        person.getFirstName(),
                        person.getMiddleName(),
                        person.getLastName()
                )
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .reduce((first, second) -> first + " " + second)
                .orElse("Student");
    }

    private com.lms_erp.person.entity.CountryMaster resolveAddressCountry(String countryName) {
        if (!hasText(countryName)) {
            throw new IllegalArgumentException("Address country is required.");
        }
        return countryMasterRepository.findByCountryNameIgnoreCase(countryName.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Country not found in country_master: " + countryName));
    }

    private boolean hasValidPdfSignature(String storageKey) {

        if (storageKey == null || storageKey.isBlank()) {
            return false;
        }

        try (InputStream inputStream =
                     fileStorageService.download(storageKey)) {

            byte[] signature = inputStream.readNBytes(5);

            return signature.length == 5
                    && signature[0] == 0x25
                    && signature[1] == 0x50
                    && signature[2] == 0x44
                    && signature[3] == 0x46
                    && signature[4] == 0x2D;

        } catch (Exception ex) {
            log.error(
                    "Unable to validate resume PDF from S3. key={}",
                    storageKey,
                    ex
            );
            return false;
        }
    }
    // Added by Shweta - 2026-11-04
// Delete an old S3 object only after successful DB commit.
    private void deleteS3ObjectAfterCommit(String storageKey) {

        if (storageKey == null || storageKey.isBlank()) {
            return;
        }

        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            throw new IllegalStateException(
                    "Transaction synchronization is not active. Cannot safely delete S3 object."
            );
        }

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {
                        try {
                            fileStorageService.delete(storageKey);
                        } catch (RuntimeException ex) {
                            log.error(
                                    "S3 cleanup failed after DB commit. key={}",
                                    storageKey,
                                    ex
                            );
                        }
                    }
                }
        );
    }

    // Added by Shweta - 2026-11-04
// If the DB transaction rolls back, remove the newly uploaded S3 object.
    private void deleteS3ObjectAfterRollback(String storageKey) {

        if (storageKey == null || storageKey.isBlank()) {
            return;
        }

        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            throw new IllegalStateException(
                    "Transaction synchronization is not active. Cannot register S3 rollback cleanup."
            );
        }

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status != TransactionSynchronization.STATUS_COMMITTED) {
                            try {
                                fileStorageService.delete(storageKey);
                            } catch (RuntimeException ex) {
                                log.error(
                                        "New S3 object cleanup failed after DB rollback. key={}",
                                        storageKey,
                                        ex
                                );
                            }
                        }
                    }
                }
        );
    }
    @Transactional(readOnly = true)
    public List<BatchResponse> getAvailableFutureBatches(
            Long personId
    ) {

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonId(personId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Candidate not found"
                                )
                        );

        Long actorPersonId =
                historyActorResolver.requireCurrentPerson()
                        .getPersonId();

        if (application.getCounselor() == null
                || !Objects.equals(
                application.getCounselor().getPersonId(),
                actorPersonId
        )) {
            throw new RuntimeException(
                    "You are not authorized to manage this candidate"
            );
        }

        StudentBatch current =
                studentBatchRepository
                        .findTopByStudentApplicationOrderByAssignedDateDesc(
                                application
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Candidate batch not found"
                                )
                        );

        LocalDate today = UtcDateTime.now().toLocalDate();

        if (!"ENROLLED".equalsIgnoreCase(
                application.getApplicationStage()
                        .getApplicationStageName()
        )
                || !"ENROLLED".equalsIgnoreCase(
                current.getApplicationStage()
                        .getApplicationStageName()
        )
                || current.getDroppedDate() != null
                || current.getCompletedDate() != null
                || current.getBatch().getStartDate() == null
                || !today.isBefore(
                current.getBatch().getStartDate()
        )) {

            throw new RuntimeException(
                    "Batch can no longer be changed"
            );
        }

        return batchRepository.findAvailableFutureBatchesForProgram(
                current.getBatch().getProgram().getProgramId(),
                today
        );
    }
    @Transactional
    public void changeCandidateBatch(
            Long personId,
            Long newBatchId
    ) {

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonIdForUpdate(personId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Candidate not found"
                                )
                        );

        Long actorPersonId =
                historyActorResolver.requireCurrentPerson()
                        .getPersonId();

        if (application.getCounselor() == null
                || !Objects.equals(
                application.getCounselor().getPersonId(),
                actorPersonId
        )) {
            throw new RuntimeException(
                    "You are not authorized to manage this candidate"
            );
        }

        StudentBatch current =
                studentBatchRepository
                        .findTopByStudentApplicationOrderByAssignedDateDesc(
                                application
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Current batch not found"
                                )
                        );

        LocalDate today = UtcDateTime.now().toLocalDate();

        if (!"ENROLLED".equalsIgnoreCase(
                application.getApplicationStage()
                        .getApplicationStageName()
        )
                || !"ENROLLED".equalsIgnoreCase(
                current.getApplicationStage()
                        .getApplicationStageName()
        )
                || current.getDroppedDate() != null
                || current.getCompletedDate() != null
                || current.getBatch().getStartDate() == null
                || !today.isBefore(
                current.getBatch().getStartDate()
        )) {

            throw new RuntimeException(
                    "Candidate batch cannot be changed after batch commencement"
            );
        }

        Batch newBatch = batchRepository.findByIdForUpdate(newBatchId)
                .orElseThrow(() ->
                        new RuntimeException("New batch not found")
                );

        if (Objects.equals(
                current.getBatch().getBatchId(),
                newBatchId
        )) {
            throw new RuntimeException(
                    "Candidate is already assigned to this batch"
            );
        }

        if (!Objects.equals(
                current.getBatch().getProgram().getProgramId(),
                newBatch.getProgram().getProgramId()
        )) {
            throw new RuntimeException(
                    "Candidate can only move to a batch of the same program"
            );
        }

        if (newBatch.getStartDate() == null
                || !newBatch.getStartDate().isAfter(today)
                || newBatch.getEndDate() == null
                || newBatch.getEndDate().isBefore(
                newBatch.getStartDate()
        )) {
            throw new RuntimeException(
                    "Please select a valid future batch"
            );
        }

        String batchStatus =
                newBatch.getBatchStatus() != null
                        ? newBatch.getBatchStatus().getBatchStatusName()
                        : "";

        if ("COMPLETED".equalsIgnoreCase(batchStatus)
                || "CANCELLED".equalsIgnoreCase(batchStatus)) {
            throw new RuntimeException(
                    "Selected batch is not available"
            );
        }

        if (studentBatchRepository
                .existsByStudentApplicationPersonPersonIdAndBatchBatchId(
                        personId,
                        newBatchId
                )) {
            throw new RuntimeException(
                    "Candidate already has an enrollment record for this batch"
            );
        }

        long currentStrength =
                studentBatchRepository
                        .countCurrentlyEnrolledStudentsByBatchId(
                                newBatchId
                        );

        if (newBatch.getMaxStudents() != null
                && currentStrength >= newBatch.getMaxStudents()) {
            throw new RuntimeException(
                    "Selected batch has reached its maximum capacity"
            );
        }

        String previousBatchName =
                current.getBatch().getBatchName();

        String auditRemark =
                "Batch changed from "
                        + previousBatchName
                        + " to "
                        + newBatch.getBatchName()
                        + " on "
                        + today
                        + " by counsellor.";

        String existingRemarks =
                current.getRemarks() == null
                        ? ""
                        : current.getRemarks().trim();

        current.setRemarks(
                existingRemarks.isEmpty()
                        ? auditRemark
                        : existingRemarks + "\n" + auditRemark
        );

        current.setBatch(newBatch);

        studentBatchRepository.save(current);
    }
    @Transactional
    public void dropCandidate(
            Long personId,
            String reason
    ) {

        if (reason == null || reason.trim().isEmpty()) {
            throw new RuntimeException(
                    "Drop reason is required"
            );
        }

        reason = reason.trim();

        if (reason.length() > 500) {
            throw new RuntimeException(
                    "Drop reason cannot exceed 500 characters"
            );
        }

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonIdForUpdate(personId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Candidate not found"
                                )
                        );

        Long actorPersonId =
                historyActorResolver.requireCurrentPerson()
                        .getPersonId();

        if (application.getCounselor() == null
                || !Objects.equals(
                application.getCounselor().getPersonId(),
                actorPersonId
        )) {
            throw new RuntimeException(
                    "You are not authorized to drop this candidate"
            );
        }

        if (employeeRepository.existsById(personId)) {
            throw new RuntimeException(
                    "An existing employee cannot be dropped as a candidate"
            );
        }

        StudentBatch studentBatch =
                studentBatchRepository
                        .findTopByStudentApplicationOrderByAssignedDateDesc(
                                application
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Candidate batch not found"
                                )
                        );

        String applicationStage =
                application.getApplicationStage()
                        .getApplicationStageName();

        if (!"ENROLLED".equalsIgnoreCase(applicationStage)
                && !"IN_CLASS".equalsIgnoreCase(applicationStage)) {
            throw new RuntimeException(
                    "Only active enrolled candidates can be dropped"
            );
        }

        if (studentBatch.getDroppedDate() != null
                || studentBatch.getCompletedDate() != null) {
            throw new RuntimeException(
                    "Candidate is already dropped or completed"
            );
        }

        ApplicationStageMaster droppedStage =
                applicationStageRepository
                        .findByApplicationStageName("DROPPED")
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "DROPPED stage not found"
                                )
                        );

        ApplicationStageMaster oldApplicationStage =
                application.getApplicationStage();

        ApplicationStageMaster oldBatchStage =
                studentBatch.getApplicationStage();

        var actor = historyActorResolver.requireCurrentPerson();

        studentStageHistoryService.recordApplicationChange(
                application,
                oldApplicationStage,
                droppedStage,
                actor,
                "USER",
                "Candidate dropped by counsellor. Reason: " + reason
        );

        studentStageHistoryService.recordStudentBatchChange(
                studentBatch,
                oldBatchStage,
                droppedStage,
                actor,
                "USER",
                "Candidate dropped by counsellor. Reason: " + reason
        );

        LocalDate today = UtcDateTime.now().toLocalDate();

        application.setApplicationStage(droppedStage);

        studentBatch.setApplicationStage(droppedStage);
        studentBatch.setDroppedDate(today);
        studentBatch.setDropReason(reason);

        studentApplicationRepository.save(application);
        studentBatchRepository.save(studentBatch);
    }
    // Added by Shweta - 2026-12-04
// Return active policy snapshots with candidate-specific review status.
    @Transactional(readOnly = true)
    public List<PolicyVersionResponse> getActivePolicies(Long personId) {

        List<PolicyVersion> policies =
                policyVersionRepository.findPublishedPolicies(UtcDateTime.now());

        EnumMap<PolicyVersion.PolicyCode, PolicyVersion> latest =
                new EnumMap<>(PolicyVersion.PolicyCode.class);

        for (PolicyVersion policy : policies) {
            latest.putIfAbsent(policy.getPolicyCode(), policy);
        }

        if (latest.size() != 2
                || !latest.containsKey(PolicyVersion.PolicyCode.PRIVACY_POLICY)
                || !latest.containsKey(
                PolicyVersion.PolicyCode.INFORMATION_SECURITY_POLICY
        )) {

            throw HttpException.badRequest(
                    "The required candidate policies are not available."
            );
        }

        return List.of(
                buildPolicyResponse(
                        personId,
                        latest.get(PolicyVersion.PolicyCode.PRIVACY_POLICY)
                ),
                buildPolicyResponse(
                        personId,
                        latest.get(
                                PolicyVersion.PolicyCode.INFORMATION_SECURITY_POLICY
                        )
                )
        );
    }

    // Added by Shweta - 2026-12-04
    private PolicyVersionResponse buildPolicyResponse(
            Long personId,
            PolicyVersion policy
    ) {

        boolean reviewed =
                candidatePolicyReviewRepository
                        .existsByPersonIdAndPolicyVersionId(
                                personId,
                                policy.getPolicyVersionId()
                        )
                        ||
                        candidatePrivacyConsentRepository
                                .existsByPersonIdAndPolicyVersionId(
                                        personId,
                                        policy.getPolicyVersionId()
                                );

        return PolicyVersionResponse.from(policy, reviewed);
    }

    private String calculateSha256(String content) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    content.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(
                    "SHA-256 algorithm is unavailable.", ex
            );
        }
    }
    // Added by Shweta - 2026-12-04
// Persist candidate acknowledgement against an exact published policy version.
    @Transactional
    public void recordPolicyReview(
            Long personId,
            PolicyAcceptanceRequest request,
            String clientIp,
            String userAgent
    ) {

        if (personId == null
                || request == null
                || request.getPolicyVersionId() == null
                || request.getContentSha256() == null
                || request.getContentSha256().isBlank()) {

            throw HttpException.badRequest(
                    "Invalid policy review request."
            );
        }

        PolicyVersion policy =
                policyVersionRepository.findById(request.getPolicyVersionId())
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Policy version not found."
                                )
                        );

        LocalDateTime now = UtcDateTime.now();

        if (policy.getStatus() != PolicyVersion.PolicyStatus.PUBLISHED
                || policy.getEffectiveAt().isAfter(now)) {

            throw HttpException.conflict(
                    "This policy is no longer available for review."
            );
        }

        PolicyVersion latestPolicy =
                policyVersionRepository.findPublishedPolicies(now)
                        .stream()
                        .filter(p -> p.getPolicyCode() == policy.getPolicyCode())
                        .findFirst()
                        .orElseThrow(() ->
                                HttpException.conflict(
                                        "The latest policy is unavailable."
                                )
                        );

        if (!latestPolicy.getPolicyVersionId()
                .equals(policy.getPolicyVersionId())) {

            throw HttpException.conflict(
                    "A newer policy version is available. Please review it."
            );
        }

        String actualHash = calculateSha256(policy.getContent());

        if (!actualHash.equalsIgnoreCase(policy.getContentSha256())
                || !actualHash.equalsIgnoreCase(request.getContentSha256())) {

            throw HttpException.conflict(
                    "Policy content has changed. Please reload the policy."
            );
        }

        boolean alreadyReviewed =
                candidatePolicyReviewRepository
                        .existsByPersonIdAndPolicyVersionId(
                                personId,
                                policy.getPolicyVersionId()
                        );

        if (alreadyReviewed) {
            return;
        }

        String safeUserAgent = userAgent;

        if (safeUserAgent != null && safeUserAgent.length() > 500) {
            safeUserAgent = safeUserAgent.substring(0, 500);
        }

        CandidatePolicyReview review =
                CandidatePolicyReview.builder()
                        .personId(personId)
                        .policyVersionId(policy.getPolicyVersionId())
                        .reviewedAt(now)
                        .ipAddress(clientIp)
                        .userAgent(safeUserAgent)
                        .build();

        candidatePolicyReviewRepository.save(review);
    }
}
