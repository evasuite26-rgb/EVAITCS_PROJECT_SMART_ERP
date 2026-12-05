package com.lms_erp.employee.serviceImpl;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.common.storage.FileStorageService;
import com.lms_erp.common.util.NameFormatterUtil;


import com.lms_erp.employee.dto.*;
import com.lms_erp.employee.entity.*;
import com.lms_erp.employee.exception.EmployeeNotFoundException;
import com.lms_erp.employee.repository.*;
import com.lms_erp.employee.service.EmployeeService;
import com.lms_erp.exception.HttpException;

import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonContactDto;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEducationDto;
import com.lms_erp.person.dto.PersonEmergencyContactRequest;
import com.lms_erp.person.dto.PersonEmergencyContactResponse;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.person.dto.PersonWorkExperienceDto;

import com.lms_erp.person.entity.*;
import com.lms_erp.person.repository.*;

import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.repository.NotificationRepository;
import com.lms_erp.user.entity.Role;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.entity.UserRole;
import com.lms_erp.user.repository.UserRepository;
import com.lms_erp.user.repository.UserRoleRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Locale;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional
public class EmployeeServiceImpl implements EmployeeService {

    // =====================================================
    // EMPLOYEE REPOSITORIES
    // =====================================================

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;

    private final EmployeeStatusRepository employeeStatusRepository;
    private final WorkModeRepository workModeRepository;

    private final LocationRepository locationRepository;
    private final CurrentUserService currentUserService;
    private final EmployeeStatusHistoryRepository employeeStatusHistoryRepository;
    private final EmployeeUpdateHistoryRepository employeeUpdateHistoryRepository;
    private final EmployeeActivityLogRepository employeeActivityLogRepository;
    private final NotificationRepository notificationRepository;
    private final FileStorageService fileStorageService;

    // =====================================================
    // PERSON REPOSITORIES
    // =====================================================

    private final PersonRepository personRepository;
    private final PersonContactRepository personContactRepository;
    private final PersonAddressRepository personAddressRepository;
    private final PersonEducationRepository personEducationRepository;
    private final PersonVisaRepository personVisaRepository;
    private final PersonDocumentRepository personDocumentRepository;
    private final PersonWorkExperienceRepository personWorkExperienceRepository;
    private final PersonEmergencyContactRepository personEmergencyContactRepository;


    // =====================================================
    // PERSON MASTER REPOSITORIES
    // =====================================================

    private final GenderMasterRepository genderMasterRepository;
    private final NationalityMasterRepository nationalityMasterRepository;
    private final ContactTypeMasterRepository contactTypeMasterRepository;
    private final AddressTypeMasterRepository addressTypeMasterRepository;
    private final CountryMasterRepository countryMasterRepository;


    // =====================================================
    // USER REPOSITORIES
    // =====================================================

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final StudentApplicationRepository studentApplicationRepository;


    // =====================================================
    // SERVICES
    // =====================================================

    private final PasswordEncoder passwordEncoder;
    private final com.lms_erp.lead.service.EmployeeCredentialCryptoService employeeCredentialCryptoService;


    // =====================================================
    // CREATE PERSON
    // =====================================================

    private Person createPerson(CreateEmployeeRequest request) {

        GenderMaster gender = null;

        if (request.getGenderId() != null) {

            gender =
                    genderMasterRepository.findById(
                                    request.getGenderId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Gender not found: "
                                                    + request.getGenderId()
                                    )
                            );
        }


        NationalityMaster nationality =
                nationalityMasterRepository.findById(request.getNationalityId())
                        .orElseThrow(() ->
                                new RuntimeException("Nationality not found"));

        Person person = Person.builder()
                .firstName(
                        NameFormatterUtil.toTitleCase(
                                request.getFirstName()
                        )
                )
                .middleName(
                        NameFormatterUtil.toTitleCase(
                                request.getMiddleName()
                        )
                )
                .lastName(
                        NameFormatterUtil.toTitleCase(
                                request.getLastName()
                        )
                )
                .gender(gender)
                .nationality(nationality)
                .birthYear(request.getBirthYear())
                .build();

        return personRepository.save(person);
    }


    // =====================================================
    // SAVE CONTACTS
    // =====================================================

    private void saveContacts(
            Person person,
            List<PersonContactDto> contacts
    ) {

        if (contacts == null || contacts.isEmpty()) {
            return;
        }

        for (PersonContactDto dto : contacts) {

            if (dto == null) {
                continue;
            }

            if (dto.getContactTypeId() == null) {
                continue;
            }

            ContactTypeMaster contactType =
                    contactTypeMasterRepository
                            .findById(dto.getContactTypeId())
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Contact Type not found: "
                                                    + dto.getContactTypeId()
                                    )
                            );

            CountryMaster country = null;

            if (dto.getCountryId() != null) {

                country =
                        countryMasterRepository
                                .findById(dto.getCountryId())
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Country not found: "
                                                        + dto.getCountryId()
                                        )
                                );
            }

            PersonContact contact =
                    PersonContact.builder()
                            .person(person)
                            .contactType(contactType)
                            .country(country)
                            .contactValue(dto.getContactValue())
                            .isPrimary(
                                    Boolean.TRUE.equals(
                                            dto.getIsPrimary()
                                    )
                            )
                            .build();

            personContactRepository.save(contact);
        }
    }


    // =====================================================
// SAVE ADDRESSES
// =====================================================

    private void saveAddresses(
            Person person,
            List<PersonAddressDto> addresses
    ) {

        if (addresses == null || addresses.isEmpty()) {
            return;
        }

        for (PersonAddressDto dto : addresses) {

            if (dto == null) {
                continue;
            }

            // =================================================
            // VALIDATE ZIP CODE
            // =================================================

            String zipCode = dto.getZipCode();

            if (zipCode == null || zipCode.isBlank()) {

                throw new RuntimeException(
                        "Address Zip Code is required."
                );
            }

            zipCode = zipCode.trim();

            // =================================================
            // CREATE ADDRESS
            // =================================================

            PersonAddress address =
                    new PersonAddress();

            address.setPerson(person);

            // =================================================
            // ADDRESS TYPE
            // =================================================

            if (dto.getAddressTypeId() != null) {

                AddressTypeMaster addressType =
                        addressTypeMasterRepository
                                .findById(
                                        dto.getAddressTypeId()
                                )
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Address Type not found"
                                        )
                                );

                address.setAddressType(
                        addressType
                );
            }

            // =================================================
            // ADDRESS
            // =================================================

            address.setAddressLine1(
                    dto.getAddressLine1()
            );

            address.setAddressLine2(
                    dto.getAddressLine2()
            );

            // =================================================
            // LOCATION
            // =================================================

            address.setCity(
                    dto.getCity()
            );

            address.setState(
                    dto.getState()
            );

            address.setCountryMaster(resolveAddressCountry(dto.getCountry()));

            // =================================================
            // ZIP CODE
            // =================================================

            address.setZipcode(
                    zipCode
            );

            // =================================================
            // SAVE
            // =================================================

            personAddressRepository.save(
                    address
            );
        }
    }
    // =====================================================
    // SAVE EDUCATIONS
    // =====================================================

    private void saveEducations(
            Person person,
            List<PersonEducationDto> educations
    ) {

        if (educations == null || educations.isEmpty()) {
            return;
        }

        for (PersonEducationDto dto : educations) {

            if (dto == null ||
                    dto.getQualification() == null ||
                    dto.getQualification().isBlank()) {

                continue;
            }

            PersonEducation education =
                    new PersonEducation();

            education.setPerson(person);
            education.setQualification(
                    dto.getQualification()
            );
            education.setInstituteName(
                    dto.getInstituteName()
            );
            education.setFieldOfStudy(
                    dto.getFieldOfStudy()
            );
            education.setPassingYear(
                    dto.getPassingYear()
            );

            personEducationRepository.save(
                    education
            );
        }
    }


    // =====================================================
    // SAVE EMERGENCY CONTACTS
    // =====================================================

    private void saveEmergencyContacts(
            Person person,
            List<PersonEmergencyContactRequest> emergencyContacts
    ) {

        if (emergencyContacts == null ||
                emergencyContacts.isEmpty()) {

            return;
        }

        for (PersonEmergencyContactRequest dto :
                emergencyContacts) {

            if (dto == null) {
                continue;
            }

            if (dto.getContactName() == null ||
                    dto.getContactName().isBlank()) {

                continue;
            }

            if (dto.getRelationship() == null ||
                    dto.getRelationship().isBlank()) {

                continue;
            }

            if (dto.getPhoneNumber() == null ||
                    dto.getPhoneNumber().isBlank()) {

                continue;
            }

            PersonEmergencyContact emergencyContact =
                    PersonEmergencyContact.builder()
                            .person(person)
                            .contactName(
                                    dto.getContactName()
                            )
                            .relationship(
                                    dto.getRelationship()
                            )
                            .phoneNumber(
                                    dto.getPhoneNumber()
                            )
                            .addressLine1(
                                    dto.getAddressLine1()
                            )
                            .addressLine2(
                                    dto.getAddressLine2()
                            )
                            .city(
                                    dto.getCity()
                            )
                            .state(
                                    dto.getState()
                            )
                            .country(
                                    dto.getCountry()
                            )
                            .zipcode(
                                    dto.getZipcode()
                            )
                            .build();

            personEmergencyContactRepository.save(
                    emergencyContact
            );
        }
    }


    // =====================================================
    // SAVE VISAS
    // =====================================================

    private void saveVisas(
            Person person,
            List<PersonVisaDto> visas
    ) {

        if (visas == null || visas.isEmpty()) {
            return;
        }

        for (PersonVisaDto dto : visas) {

            if (dto == null) {
                continue;
            }

            PersonVisa visa =
                    PersonVisa.builder()
                            .person(person)

                            .visaType(
                                    dto.getVisaType()
                            )

                            .eadType(
                                    "EAD".equalsIgnoreCase(
                                            dto.getVisaType()
                                    )
                                            ? dto.getEadType()
                                            : null
                            )

                            .visaExpiryDate(
                                    "US Citizen".equalsIgnoreCase(
                                            dto.getVisaType()
                                    )
                                            ||
                                            "Green Card".equalsIgnoreCase(
                                                    dto.getVisaType()
                                            )
                                            ? null
                                            : dto.getVisaExpiryDate()
                            )

                            .build();

            personVisaRepository.save(visa);
        }
    }


    private void saveDocuments(
            Person person,
            List<PersonDocumentDto> documents,
            List<MultipartFile> files
    ) {

        if (documents == null || documents.isEmpty()) {
            return;
        }

        for (int i = 0; i < documents.size(); i++) {

            PersonDocumentDto dto = documents.get(i);

            if (dto == null ||
                    dto.getDocumentType() == null ||
                    dto.getDocumentType().isBlank()) {
                continue;
            }

            PersonDocument document = new PersonDocument();

            document.setPerson(person);

            document.setDocumentType(
                    dto.getDocumentType()
            );



            // ============================================
            // FILE
            // ============================================

            if (files != null && i < files.size()) {

                MultipartFile file = files.get(i);

                if (file != null && !file.isEmpty()) {

                    // Added by Shweta - 2026-11-04
                    String storageKey = fileStorageService.upload(
                            file,
                            "employee-documents/" + person.getPersonId()
                    );

                    try {
                        document.setFileName(file.getOriginalFilename());
                        document.setStorageKey(storageKey);
                        document.setContentType(file.getContentType());
                        document.setFileSize(file.getSize());

                        personDocumentRepository.save(document);

                    } catch (RuntimeException ex) {
                        try {
                            fileStorageService.delete(storageKey);
                        } catch (RuntimeException cleanupException) {
                            ex.addSuppressed(cleanupException);
                        }
                        throw ex;
                    }
                }
            }
        }
    }

    // =====================================================
    // SAVE WORK EXPERIENCES
    // =====================================================

    private void saveWorkExperiences(
            Person person,
            List<PersonWorkExperienceDto> workExperiences
    ) {

        if (workExperiences == null ||
                workExperiences.isEmpty()) {

            return;
        }

        for (PersonWorkExperienceDto dto :
                workExperiences) {

            if (dto == null ||
                    dto.getCompanyName() == null ||
                    dto.getCompanyName().isBlank()) {

                continue;
            }

            PersonWorkExperience experience =
                    new PersonWorkExperience();

            experience.setPerson(person);

            experience.setCompanyName(
                    dto.getCompanyName()
            );

            experience.setDesignation(
                    dto.getDesignation()
            );

            experience.setStartDate(
                    dto.getStartDate()
            );

            experience.setEndDate(
                    dto.getEndDate()
            );

            experience.setCurrentlyWorking(
                    dto.getCurrentlyWorking()
            );

            experience.setSkillsUsed(
                    dto.getSkillsUsed()
            );

            experience.setJobDescription(
                    dto.getJobDescription()
            );

            personWorkExperienceRepository.save(
                    experience
            );
        }
    }
    // =====================================================
    // CREATE EMPLOYEE ENTITY
    // =====================================================

    /**
     * Resolve the employee status for a new employee.
     * If no status is supplied by the frontend, default to ACTIVE.
     */
    private EmployeeStatusMaster getEmployeeStatusOrDefaultActive(Long employeeStatusId) {

        if (employeeStatusId != null) {
            return employeeStatusRepository.findById(employeeStatusId)
                    .orElseThrow(() ->
                            new RuntimeException("Employee Status not found")
                    );
        }

        return employeeStatusRepository.findByStatusName("ACTIVE")
                .orElseThrow(() ->
                        new RuntimeException("ACTIVE Employee Status not found")
                );
    }

    private Employee createEmployeeEntity(
            Person person,
            CreateEmployeeRequest request
    ) {

        Department department =
                request.getDepartmentId() != null
                        ? departmentRepository
                        .findById(request.getDepartmentId())
                        .orElseThrow(() ->
                                     new RuntimeException(
                                             "Department not found"
                                     )
                        )
                        : null;


        Designation designation =
                request.getDesignationId() != null
                        ? designationRepository
                        .findById(request.getDesignationId())
                        .orElseThrow(() ->
                                     new RuntimeException(
                                             "Designation not found"
                                     )
                        )
                        : null;


        EmployeeStatusMaster employeeStatus =
                getEmployeeStatusOrDefaultActive(request.getEmployeeStatusId());


        WorkMode workMode =
                request.getWorkModeId() != null
                        ? workModeRepository
                        .findById(request.getWorkModeId())
                        .orElseThrow(() ->
                                     new RuntimeException(
                                             "Work Mode not found"
                                     )
                        )
                        : null;





        Location location =
                request.getLocationId() != null
                        ? locationRepository
                        .findById(request.getLocationId())
                        .orElseThrow(() ->
                                     new RuntimeException(
                                             "Location not found"
                                     )
                        )
                        : null;


        String nationality =
                person.getNationality() != null
                        ? person.getNationality()
                        .getNationalityName()
                        : null;


        Employee employee =
                Employee.builder()
                        .person(person)

                        .employeeCode(
                                generateEmployeeCode(
                                        nationality
                                )
                        )
                        .workEmail(normalizeAndValidateWorkEmail(request.getWorkEmail()))

                        .joiningDate(
                                request.getJoiningDate() != null
                                        ? request.getJoiningDate()
                                        : UtcDateTime.now().toLocalDate()
                        )

                        .department(department)

                        .designation(designation)

                        .employmentType(
                                request.getEmploymentType()
                        )

                        .employeeStatus(
                                employeeStatus
                        )

                        .workMode(workMode)



                        .location(location)

                        .probationEndDate(
                                request.getProbationEndDate()
                        )



                        .build();


        return employeeRepository.save(employee);
    }


    // =====================================================
    // CREATE USER
    // =====================================================

    private User createUser(
            Person person,
            Employee employee,
            String rawPassword
    ) {
        String username = normalizeAndValidateWorkEmail(employee.getWorkEmail());

        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException(
                    "This company email is already assigned to a login account."
            );
        }

        User user = new User();
        user.setPerson(person);
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setIsActive(true);
        user.setIsLocked(false);
        user.setFailedAttempts(0);
        user.setMustChangePassword(true);
        user.setPasswordChangedAt(null);
        return userRepository.save(user);
    }

    private String normalizeAndValidateWorkEmail(String value) {
        String email = value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
        if (email.isBlank()
                || email.length() > 255
                || !email.matches("^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@evaitcs\\.com$")) {
            throw new IllegalArgumentException(
                    "Enter a valid company email ending with @evaitcs.com."
            );
        }
        return email;
    }

    /**
     * Validates the initial login password entered by the Admin.
     * The value is only ever passed to the BCrypt PasswordEncoder; it is never
     * stored, logged or returned. The confirmation value is used for this
     * comparison only and is not persisted.
     */
    private void validateAdminPassword(String password, String confirmPassword) {
        if (password == null || password.isEmpty()) {
            throw new IllegalArgumentException("Password is required.");
        }
        if (password.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }
        if (password.length() > 16) {
            throw new IllegalArgumentException("Password must not be more than 16 characters long.");
        }
        if (!password.matches(".*[A-Z].*")) {
            throw new IllegalArgumentException("Password must contain at least one uppercase letter (A-Z).");
        }
        if (!password.matches(".*[0-9].*")) {
            throw new IllegalArgumentException("Password must contain at least one number (0-9).");
        }
        if (!password.matches(".*[^A-Za-z0-9\\s].*")) {
            throw new IllegalArgumentException(
                    "Password must contain at least one special character (for example @, #, $, %, &).");
        }
        if (password.matches(".*\\s.*")) {
            throw new IllegalArgumentException("Password must not contain spaces.");
        }
        if (confirmPassword == null || !password.equals(confirmPassword)) {
            throw new IllegalArgumentException("Password and Confirm Password do not match.");
        }
    }

    // =====================================================
    // PRIMARY EMAIL
    // =====================================================

    private String getPrimaryEmail(Person person) {

        List<PersonContact> contacts =
                personContactRepository
                        .findByPerson(person);


        return contacts.stream()

                .filter(contact ->
                        Boolean.TRUE.equals(
                                contact.getIsPrimary()
                        )
                )

                .filter(contact ->
                        contact.getContactType() != null
                )

                .filter(contact ->
                        "PRIMARY_EMAIL"
                                .equalsIgnoreCase(
                                        contact.getContactType()
                                                .getContactTypeName()
                                )
                )

                .map(PersonContact::getContactValue)

                .filter(Objects::nonNull)

                .map(String::trim)

                .filter(email ->
                        !email.isBlank()
                )

                .findFirst()

                .orElse(null);
    }


    // =====================================================
    // PRIMARY PHONE
    // =====================================================

    private String getPrimaryPhone(Person person) {

        return personContactRepository
                .findByPerson(person)

                .stream()

                .filter(contact ->
                        Boolean.TRUE.equals(
                                contact.getIsPrimary()
                        )
                )

                .filter(contact ->
                        contact.getContactType() != null
                )

                .filter(contact ->
                        "PRIMARY_PHONE"
                                .equalsIgnoreCase(
                                        contact.getContactType()
                                                .getContactTypeName()
                                )
                )

                .map(PersonContact::getContactValue)

                .filter(Objects::nonNull)

                .map(String::trim)

                .filter(phone ->
                        !phone.isBlank()
                )

                .findFirst()

                .orElse(null);
    }


    // =====================================================
    // ASSIGN ROLE
    // =====================================================

    private Role assignRole(
            User user,
            Employee employee
    ) {

        Designation designation =
                employee.getDesignation();

        if (designation == null) {
            throw new RuntimeException(
                    "Designation not assigned."
            );
        }

        Role role =
                designation.getRole();

        if (role == null) {
            throw new RuntimeException(
                    "Role not configured for designation."
            );
        }

        List<UserRole> existingRoles =
                userRoleRepository.findByUser_UserId(
                        user.getUserId()
                );

        /*
         * Employee must have ONLY the role mapped
         * to his/her designation.
         *
         * Example:
         * LEAD -> designation role
         * STUDENT -> designation role
         */

        UserRole designationRoleAssignment =
                existingRoles.stream()
                        .filter(userRole ->
                                userRole.getRole() != null
                                        && Objects.equals(
                                        userRole.getRole().getRoleId(),
                                        role.getRoleId()
                                )
                        )
                        .findFirst()
                        .orElse(null);

        /*
         * Desired designation role already exists.
         * Keep it and remove all other roles
         * such as LEAD/STUDENT/old designation role.
         */
        if (designationRoleAssignment != null) {

            List<UserRole> oldRoles =
                    existingRoles.stream()
                            .filter(userRole ->
                                    !Objects.equals(
                                            userRole.getUserRoleId(),
                                            designationRoleAssignment.getUserRoleId()
                                    )
                            )
                            .toList();

            if (!oldRoles.isEmpty()) {
                userRoleRepository.deleteAll(oldRoles);
            }

        } else {

            /*
             * Desired designation role doesn't exist.
             *
             * If user already has LEAD/STUDENT/old role,
             * reuse the existing UserRole row instead of
             * inserting another row. This also avoids
             * user_roles unique-key conflicts.
             */
            if (!existingRoles.isEmpty()) {

                UserRole userRole =
                        existingRoles.get(0);

                userRole.setRole(role);

                userRoleRepository.save(userRole);

                /*
                 * Remove every remaining old role.
                 */
                if (existingRoles.size() > 1) {

                    List<UserRole> oldRoles =
                            existingRoles.stream()
                                    .skip(1)
                                    .toList();

                    userRoleRepository.deleteAll(oldRoles);
                }

            } else {

                /*
                 * No role exists at all.
                 * Create the designation role.
                 */
                UserRole userRole =
                        new UserRole();

                userRole.setUser(user);
                userRole.setRole(role);

                userRoleRepository.save(userRole);
            }
        }

        return role;
    }

    // =====================================================
    // BUILD EMPLOYEE RESPONSE
    // =====================================================

    private EmployeeResponse buildEmployeeResponse(
            Employee employee
    ) {

        Person person =
                employee.getPerson();


        User user = employee.getWorkEmail() == null
                ? userRepository.findEmployeeAccountByPersonPersonId(employee.getPersonId()).orElse(null)
                : userRepository.findByUsername(employee.getWorkEmail()).orElse(null);


        Role role = null;


        if (user != null) {

            List<UserRole> userRoles =
                    userRoleRepository
                            .findByUser_UserId(
                                    user.getUserId()
                            );


            if (!userRoles.isEmpty()) {

                role =
                        userRoles
                                .get(0)
                                .getRole();
            }
        }


        return EmployeeResponse.builder()

                // =====================================
                // EMPLOYEE
                // =====================================

                .personId(
                        employee.getPersonId()
                )

                .employeeCode(
                        employee.getEmployeeCode()
                )
                .workEmail(employee.getWorkEmail())


                // =====================================
                // PERSON
                // =====================================

                .fullName(
                        Stream.of(
                                        person.getFirstName(),
                                        person.getMiddleName(),
                                        person.getLastName()
                                )
                                .filter(Objects::nonNull)
                                .filter(name ->
                                        !name.isBlank()
                                )
                                .collect(
                                        Collectors.joining(" ")
                                )
                )


                // =====================================
                // CONTACT
                // =====================================

                .primaryEmail(
                        getPrimaryEmail(person)
                )

                .primaryPhone(
                        getPrimaryPhone(person)
                )


                // =====================================
                // PROFESSIONAL
                // =====================================

                .departmentName(
                        employee.getDepartment() != null
                                ? employee.getDepartment()
                                .getDepartmentName()
                                : null
                )

                .designationName(
                        employee.getDesignation() != null
                                ? employee.getDesignation()
                                .getDesignationName()
                                : null
                )

                .employmentType(
                        employee.getEmploymentType()
                )

                .employeeStatus(
                        employee.getEmployeeStatus() != null
                                ? employee.getEmployeeStatus()
                                .getStatusName()
                                : null
                )

                .workMode(
                        employee.getWorkMode() != null
                                ? employee.getWorkMode()
                                .getModeName()
                                : null
                )



                .locationName(
                        employee.getLocation() != null
                                ? employee.getLocation()
                                .getLocationName()
                                : null
                )


                // =====================================
                // DATES
                // =====================================

                .joiningDate(
                        employee.getJoiningDate()
                )

                .probationEndDate(
                        employee.getProbationEndDate()
                )


                // =====================================
                // AUDIT
                // =====================================

                .createdAt(
                        employee.getCreatedAt()
                )


                // =====================================
                // USER
                // =====================================

                .userId(
                        user != null
                                ? user.getUserId()
                                : null
                )

                .generatedUsername(
                        user != null
                                ? user.getUsername()
                                : null
                )

                .assignedRole(
                        role != null
                                ? role.getRoleName()
                                : null
                )

                .build();
    }


    // =====================================================
    // SUPER ADMIN ONE-TIME SETUP GUARDS (uses existing users.is_locked)
    // =====================================================

    private boolean isNotSuperAdminAccount() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return true;
        }
        User current = userRepository.findByUsername(authentication.getName()).orElse(null);
        if (current == null) {
            return true;
        }
        return userRoleRepository.findAllByUserUserId(current.getUserId()).stream()
                .map(ur -> ur.getRole() == null ? null : ur.getRole().getRoleName())
                .filter(Objects::nonNull)
                .noneMatch(name -> "SUPER_ADMIN".equalsIgnoreCase(name)
                        || "SUPERADMIN".equalsIgnoreCase(name));
    }

    private String getSelectedSetupRole() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            return null;
        }
        return authentication.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .filter(Objects::nonNull)
                .map(authority -> authority.toUpperCase(java.util.Locale.ROOT))
                .filter(authority -> "ROLE_ADMIN".equals(authority)
                        || "ROLE_COUNSELLOR".equals(authority))
                .map(authority -> authority.substring("ROLE_".length()))
                .findFirst().orElse(null);
    }

    private void validateSuperAdminSetupEmployee(CreateEmployeeRequest request) {
        if (isNotSuperAdminAccount()) {
            return;
        }

        boolean adminExists = !employeeRepository.findAllAdmins().isEmpty();
        boolean counsellorExists = !employeeRepository.findAllCounsellors().isEmpty();

        if (adminExists && counsellorExists) {
            lockSuperAdminAccounts();
            throw HttpException.forbidden(
                    "Initial setup is complete. Super Admin has been locked; ask an Admin to unlock the account."
            );
        }

        String selectedRole = getSelectedSetupRole();
        if (!"ADMIN".equals(selectedRole) && !"COUNSELLOR".equals(selectedRole)) {
            throw HttpException.forbidden(
                    "Super Admin may only create the initial Admin and Counsellor employees."
            );
        }

        if (request.getDesignationId() == null) {
            throw HttpException.badRequest("Designation is required for Super Admin setup.");
        }

        Designation designation = designationRepository.findById(request.getDesignationId())
                .orElseThrow(() -> HttpException.badRequest("Designation not found."));
        String targetRole = designation.getRole() == null
                ? null : designation.getRole().getRoleName();
        if (!selectedRole.equalsIgnoreCase(targetRole)) {
            throw HttpException.forbidden(
                    "Choose a designation mapped to the selected " + selectedRole + " role."
            );
        }

        if ("ADMIN".equals(selectedRole) && adminExists) {
            throw HttpException.forbidden("The one allowed Admin employee has already been created.");
        }
        if ("COUNSELLOR".equals(selectedRole) && counsellorExists) {
            throw HttpException.forbidden("The one allowed Counsellor employee has already been created.");
        }
    }

    private void validateSuperAdminSetupDesignation(Long designationId) {
        if (isNotSuperAdminAccount()) {
            return;
        }

        boolean adminExists = !employeeRepository.findAllAdmins().isEmpty();
        boolean counsellorExists = !employeeRepository.findAllCounsellors().isEmpty();

        if (adminExists && counsellorExists) {
            lockSuperAdminAccounts();
            throw HttpException.forbidden(
                    "Initial setup is complete. Super Admin has been locked; ask an Admin to unlock the account."
            );
        }

        String selectedRole = getSelectedSetupRole();
        if (!"ADMIN".equals(selectedRole) && !"COUNSELLOR".equals(selectedRole)) {
            throw HttpException.forbidden(
                    "Super Admin may only create the initial Admin and Counsellor employees."
            );
        }

        if (designationId == null) {
            throw HttpException.badRequest("Designation is required for Super Admin setup.");
        }

        Designation designation = designationRepository.findById(designationId)
                .orElseThrow(() -> HttpException.badRequest("Designation not found."));
        String targetRole = designation.getRole() == null
                ? null : designation.getRole().getRoleName();
        if (!selectedRole.equalsIgnoreCase(targetRole)) {
            throw HttpException.forbidden(
                    "Choose a designation mapped to the selected " + selectedRole + " role."
            );
        }

        if ("ADMIN".equals(selectedRole) && adminExists) {
            throw HttpException.forbidden("The one allowed Admin employee has already been created.");
        }
        if ("COUNSELLOR".equals(selectedRole) && counsellorExists) {
            throw HttpException.forbidden("The one allowed Counsellor employee has already been created.");
        }
    }

    private void lockSuperAdminAccountsIfSetupComplete() {
        if (!employeeRepository.findAllAdmins().isEmpty()
                && !employeeRepository.findAllCounsellors().isEmpty()) {
            lockSuperAdminAccounts();
        }
    }

    private void lockSuperAdminAccounts() {
        java.util.Set<Long> processedUserIds = new java.util.HashSet<>();
        for (String roleName : List.of("SUPER_ADMIN", "SUPERADMIN")) {
            for (UserRole userRole : userRoleRepository.findByRole_RoleName(roleName)) {
                User superAdminUser = userRole.getUser();
                if (superAdminUser != null && superAdminUser.getUserId() != null
                        && processedUserIds.add(superAdminUser.getUserId())) {
                    superAdminUser.setIsLocked(true);
                    userRepository.save(superAdminUser);
                }
            }
        }
    }

    // =====================================================
    // CREATE EMPLOYEE
    // =====================================================
    @Override
    @Transactional
    public EmployeeResponse createEmployee(
            CreateEmployeeRequest request,
            List<MultipartFile> documents
    ) {

        // Enforce setup limits before creating any person/user records.
        validateSuperAdminSetupEmployee(request);

        // =====================================
        // CHECK EMAIL DUPLICATION
        // =====================================

        if (request.getContacts() != null) {

            for (PersonContactDto contact : request.getContacts()) {

                if (contact == null ||
                        contact.getContactValue() == null ||
                        contact.getContactValue().isBlank()) {
                    continue;
                }

                ContactTypeMaster contactType =
                        contactTypeMasterRepository
                                .findById(contact.getContactTypeId())
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Contact Type not found"
                                        )
                                );

                String contactTypeName =
                        contactType.getContactTypeName();

                if ("PRIMARY_EMAIL".equalsIgnoreCase(contactTypeName)
                        || "ALTERNATE_EMAIL".equalsIgnoreCase(contactTypeName)) {

                    boolean emailExists =
                            personContactRepository
                                    .existsEmailForAnotherPerson(
                                            contact.getContactValue().trim(),
                                            null
                                    );

                    if (emailExists) {
                        throw new RuntimeException(
                                "This email address is already registered in the system."
                        );
                    }
                }
            }
        }

        // Validate the official company login identifier before creating the person.
        String normalizedWorkEmail = normalizeAndValidateWorkEmail(request.getWorkEmail());
        if (employeeRepository.existsByWorkEmailIgnoreCase(normalizedWorkEmail)) {
            throw new IllegalArgumentException(
                    "This company email is already assigned to another employee."
            );
        }
        request.setWorkEmail(normalizedWorkEmail);

        // Admin-defined initial password (validated before anything is saved).
        validateAdminPassword(request.getPassword(), request.getConfirmPassword());

        // =====================================
        // CREATE PERSON
        // =====================================

        Person person = createPerson(request);

        // =====================================
        // PERSON SUB MODULES
        // =====================================

        saveContacts(
                person,
                request.getContacts()
        );

        saveAddresses(
                person,
                request.getAddresses()
        );

        saveEducations(
                person,
                request.getEducations()
        );

        saveVisas(
                person,
                request.getVisas()
        );

        // =====================================
        // SAVE DOCUMENTS IN DATABASE
        // =====================================

        saveDocuments(
                person,
                request.getDocuments(),
                documents
        );

        saveWorkExperiences(
                person,
                request.getWorkExperiences()
        );

        saveEmergencyContacts(
                person,
                request.getEmergencyContacts()
        );

        // =====================================
        // CREATE EMPLOYEE
        // =====================================

        Employee employee =
                createEmployeeEntity(
                        person,
                        request
                );

        // =====================================
        // CREATE USER
        // =====================================

        User user =
                createUser(
                        person,
                        employee,
                        request.getPassword()
                );

        // =====================================
        // ASSIGN ROLE
        // =====================================

        assignRole(
                user,
                employee
        );

        // Notify the newly created employee to upload required documents.
        // REMINDER is an existing notification type, so no DB enum migration is needed.
        notificationRepository.save(
                LeadNotification.builder()
                        .employee(employee)
                        .title("Upload Required Documents")
                        .message("Please upload your Identity Proof and applicable Education Certificates. If you are an experienced employee, upload the Offer Letter and/or Experience Letter as required. Other professional certificates are optional.")
                        .notificationType(NotificationType.REMINDER)
                        .isRead(false)
                        .build()
        );

        // Lock Super Admin immediately after one Admin and one Counsellor exist.
        lockSuperAdminAccountsIfSetupComplete();

        // =====================================
        // ACTIVITY LOG
        // =====================================

        EmployeeActivityLog activityLog =
                EmployeeActivityLog.builder()
                        .employee(employee)
                        .activityType("CREATE")
                        .activityDescription(
                                "Employee created"
                        )
                        .createdBy(employee)
                        .build();

        employeeActivityLogRepository.save(
                activityLog
        );

        // =====================================
        // RESPONSE
        // =====================================

        return buildEmployeeResponse(
                employee
        );
    }
    // =====================================================
    // UPDATE EMPLOYEE
    // =====================================================

    @Override
    @Transactional
    public EmployeeResponse updateEmployee(
            Long personId,
            UpdateEmployeeRequest request,
            List<MultipartFile> documents
    ) {

        Employee employee =
                employeeRepository.findById(personId)
                        .orElseThrow(() ->
                                new EmployeeNotFoundException(
                                        "Employee not found"
                                )
                        );


        Person person =
                employee.getPerson();

        // Snapshot organizational values before applying the update.
        String previousDepartment = employee.getDepartment() != null
                ? employee.getDepartment().getDepartmentName() : null;
        Designation previousDesignationEntity = employee.getDesignation();
        String previousDesignation = previousDesignationEntity != null
                ? previousDesignationEntity.getDesignationName() : null;
        String previousOrganizationalLevel = getDesignationLevelValue(previousDesignationEntity);
        String previousRole = previousDesignationEntity != null
                && previousDesignationEntity.getRole() != null
                ? previousDesignationEntity.getRole().getRoleName() : null;


        // =================================================
        // PERSON UPDATE
        // =================================================
        if (request.getGenderId() != null) {

            person.setGender(
                    genderMasterRepository
                            .findById(
                                    request.getGenderId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Gender not found"
                                    )
                            )
            );
        }


        if (request.getNationalityId() != null) {

            person.setNationality(
                    nationalityMasterRepository
                            .findById(
                                    request.getNationalityId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Nationality not found"
                                    )
                            )
            );
        }


        person.setBirthYear(
                request.getBirthYear()
        );


        personRepository.save(person);


        // =================================================
// CONTACTS
// =================================================
// Primary Email and Primary Phone are locked.
// Only Alternate Email / Alternate Phone can change.

        updateEmployeeContacts(
                person,
                request.getContacts()
        );


        // =================================================
        // ADDRESSES
        // =================================================

        personAddressRepository.deleteAll(
                personAddressRepository
                        .findByPersonPersonId(
                                person.getPersonId()
                        )
        );

        saveAddresses(
                person,
                request.getAddresses()
        );


        // =================================================
        // EDUCATIONS
        // =================================================

        personEducationRepository.deleteAll(
                personEducationRepository
                        .findByPersonPersonId(
                                person.getPersonId()
                        )
        );

        saveEducations(
                person,
                request.getEducations()
        );


        // =================================================
        // VISAS
        // =================================================

        personVisaRepository.deleteAll(
                personVisaRepository
                        .findByPersonPersonId(
                                person.getPersonId()
                        )
        );

        saveVisas(
                person,
                request.getVisas()
        );


        // =================================================
        // DOCUMENTS
        // =================================================

        updateDocuments(
                person,
                request.getDocuments(),
                documents
        );

        // =================================================
        // WORK EXPERIENCE
        // =================================================

        personWorkExperienceRepository.deleteAll(
                personWorkExperienceRepository
                        .findByPersonPersonId(
                                person.getPersonId()
                        )
        );

        saveWorkExperiences(
                person,
                request.getWorkExperiences()
        );


        // =================================================
        // EMERGENCY CONTACTS
        // =================================================

        personEmergencyContactRepository.deleteAll(
                personEmergencyContactRepository
                        .findByPersonPersonId(
                                person.getPersonId()
                        )
        );

        saveEmergencyContacts(
                person,
                request.getEmergencyContacts()
        );


        // =================================================
        // EMPLOYEE DETAILS
        // =================================================

        employee.setProbationEndDate(
                request.getProbationEndDate()
        );





        if (request.getDepartmentId() != null) {

            employee.setDepartment(
                    departmentRepository
                            .findById(
                                    request.getDepartmentId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Department not found"
                                    )
                            )
            );
        }


        Designation designation =
                employee.getDesignation();


        if (request.getDesignationId() != null) {

            designation =
                    designationRepository
                            .findById(
                                    request.getDesignationId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Designation not found"
                                    )
                            );

            employee.setDesignation(
                    designation
            );
        }


        if (request.getEmploymentType() != null) {

            employee.setEmploymentType(
                    request.getEmploymentType()
            );
        }


        // =================================================
        // STATUS
        // =================================================

        EmployeeStatusMaster oldStatus =
                employee.getEmployeeStatus();


        if (request.getEmployeeStatusId() != null) {

            employee.setEmployeeStatus(
                    employeeStatusRepository
                            .findById(
                                    request.getEmployeeStatusId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Employee Status not found"
                                    )
                            )
            );
        }


        // =================================================
        // WORK MODE
        // =================================================

        if (request.getWorkModeId() != null) {

            employee.setWorkMode(
                    workModeRepository
                            .findById(
                                    request.getWorkModeId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Work Mode not found"
                                    )
                            )
            );
        }





        // =================================================
        // LOCATION
        // =================================================

        if (request.getLocationId() != null) {

            employee.setLocation(
                    locationRepository
                            .findById(
                                    request.getLocationId()
                            )
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Location not found"
                                    )
                            )
            );
        }


        Employee updatedEmployee =
                employeeRepository.save(
                        employee
                );
        // =================================================
        // UPDATE USER ROLE
        // =================================================

//        User user =
//                userRepository
//                        .findByPersonPersonId(
//                                person.getPersonId()
//                        )
//                        .orElseThrow(() ->
//                                new RuntimeException(
//                                        "User not found"
//                                )
//                        );
//
//
//        if (designation != null &&
//                designation.getRole() != null) {
//
//            Role newRole =
//                    designation.getRole();
//
//
//            List<UserRole> roles =
//                    userRoleRepository
//                            .findByUser_UserId(
//                                    user.getUserId()
//                            );
//
//
//            if (roles.isEmpty()) {
//
//                UserRole userRole =
//                        new UserRole();
//
//                userRole.setUser(user);
//                userRole.setRole(newRole);
//
//                userRoleRepository.save(
//                        userRole
//                );
//
//            } else {
//
//                UserRole userRole =
//                        roles.get(0);
//
//                userRole.setRole(
//                        newRole
//                );
//
//                userRoleRepository.save(
//                        userRole
//                );
//            }
//        }

// =================================================
// UPDATE USER ROLE
// =================================================

        User user = employee.getWorkEmail() == null
                ? userRepository.findEmployeeAccountByPersonPersonId(employee.getPersonId())
                .orElseThrow(() -> new RuntimeException("Employee login account not found"))
                : userRepository.findByUsername(employee.getWorkEmail())
                .orElseThrow(() -> new RuntimeException("Employee login account not found"));

        if (designation != null &&
                designation.getRole() != null) {

            assignRole(
                    user,
                    updatedEmployee
            );
        }
        // Company login ID is immutable during ordinary employee profile updates.
        // Personal email remains in person_contacts and must never replace username.

        User currentUser =
                currentUserService.getCurrentUser();

        Employee changedBy =
                employeeRepository
                        .findByPersonPersonId(
                                currentUser
                                        .getPerson()
                                        .getPersonId()
                        )
                        .orElseThrow(() ->
                                new EmployeeNotFoundException(
                                        "Authenticated user is not an employee"
                                )
                        );

        // Automatically record only organizational values that changed.
        saveEmployeeUpdateHistory(
                updatedEmployee, changedBy, "Department",
                previousDepartment,
                updatedEmployee.getDepartment() != null
                        ? updatedEmployee.getDepartment().getDepartmentName() : null
        );
        saveEmployeeUpdateHistory(
                updatedEmployee, changedBy, "Designation",
                previousDesignation,
                updatedEmployee.getDesignation() != null
                        ? updatedEmployee.getDesignation().getDesignationName() : null
        );
        saveEmployeeUpdateHistory(
                updatedEmployee, changedBy, "Organizational Level",
                previousOrganizationalLevel,
                getDesignationLevelValue(updatedEmployee.getDesignation())
        );
        saveEmployeeUpdateHistory(
                updatedEmployee, changedBy, "Role",
                previousRole,
                updatedEmployee.getDesignation() != null
                        && updatedEmployee.getDesignation().getRole() != null
                        ? updatedEmployee.getDesignation().getRole().getRoleName() : null
        );

        EmployeeActivityLog activityLog =
                EmployeeActivityLog.builder()
                        .employee(updatedEmployee)
                        .activityType("UPDATE")
                        .activityDescription(
                                "Employee details updated"
                        )
                        .createdBy(changedBy)
                        .build();


        employeeActivityLogRepository.save(
                activityLog
        );


        // =================================================
        // STATUS HISTORY
        // =================================================

        if (request.getEmployeeStatusId() != null &&
                (
                        oldStatus == null
                                ||
                                !oldStatus
                                        .getEmployeeStatusId()
                                        .equals(
                                                updatedEmployee
                                                        .getEmployeeStatus()
                                                        .getEmployeeStatusId()
                                        )
                )
        ) {

            EmployeeStatusHistory history =
                    EmployeeStatusHistory.builder()
                            .employee(
                                    updatedEmployee
                            )
                            .oldStatus(
                                    oldStatus
                            )
                            .newStatus(
                                    updatedEmployee
                                            .getEmployeeStatus()
                            )
                            .changedBy(
                                    changedBy
                            )
                            .remarks(
                                    "Employee status updated"
                            )
                            .build();


            employeeStatusHistoryRepository.save(
                    history
            );
        }


        return buildEmployeeResponse(
                updatedEmployee
        );
    }


    private String getDesignationLevelValue(Designation designation) {
        if (designation == null) {
            return null;
        }
        if (designation.getOrganizationalLevel() != null) {
            return designation.getOrganizationalLevel().getLevelCode();
        }
        return designation.getDesignationLevel();
    }

    private void saveEmployeeUpdateHistory(
            Employee employee,
            Employee changedBy,
            String fieldName,
            String previousValue,
            String updatedValue
    ) {
        if (Objects.equals(previousValue, updatedValue)) {
            return;
        }

        employeeUpdateHistoryRepository.save(
                EmployeeUpdateHistory.builder()
                        .employee(employee)
                        .fieldName(fieldName)
                        .previousValue(previousValue)
                        .updatedValue(updatedValue)
                        .changedBy(changedBy)
                        // Store the audit timestamp explicitly in UTC, matching UtcDateTime
                        // used by the rest of this application.
                        .changedAt(UtcDateTime.now())
                        .build()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<EmployeeUpdateHistoryResponse> getEmployeeUpdateHistory(Long personId) {
        if (!employeeRepository.existsById(personId)) {
            throw new EmployeeNotFoundException("Employee not found");
        }

        return employeeUpdateHistoryRepository
                .findHistoryByEmployeePersonId(personId)
                .stream()
                .map(history -> {
                    Employee changedBy = history.getChangedBy();
                    String changedByName = null;

                    if (changedBy != null && changedBy.getPerson() != null) {
                        var actor = changedBy.getPerson();
                        changedByName = Stream.of(
                                        actor.getFirstName(),
                                        actor.getMiddleName(),
                                        actor.getLastName()
                                )
                                .filter(Objects::nonNull)
                                .filter(value -> !value.isBlank())
                                .collect(Collectors.joining(" "));
                    }

                    return EmployeeUpdateHistoryResponse.builder()
                            .historyId(history.getHistoryId())
                            .fieldName(history.getFieldName())
                            .previousValue(history.getPreviousValue())
                            .updatedValue(history.getUpdatedValue())
                            .changedAt(history.getChangedAt())
                            .changedByName(changedByName)
                            .build();
                })
                .toList();
    }


    // =====================================================
    // GET EMPLOYEE BY ID
    // =====================================================

    @Override
    public EmployeeProfileResponse getEmployeeById(
            Long personId
    ) {

        Employee employee =
                employeeRepository.findById(personId)
                        .orElseThrow(() ->
                                new EmployeeNotFoundException(
                                        "Employee not found"
                                )
                        );


        Person person =
                employee.getPerson();


        return EmployeeProfileResponse.builder()

                // =====================================
                // EMPLOYEE
                // =====================================

                .personId(
                        employee.getPersonId()
                )

                .employeeCode(
                        employee.getEmployeeCode()
                )
                .workEmail(employee.getWorkEmail())

                .joiningDate(
                        employee.getJoiningDate()
                )

                .probationEndDate(
                        employee.getProbationEndDate()
                )

                .employmentType(
                        employee.getEmploymentType()
                )




                // =====================================
                // PERSON
                // =====================================

                .fullName(
                        person != null
                                ? Stream.of(
                                        person.getFirstName(),
                                        person.getMiddleName(),
                                        person.getLastName()
                                )
                                .filter(Objects::nonNull)
                                .filter(name ->
                                        !name.isBlank()
                                )
                                .collect(
                                        Collectors.joining(" ")
                                )
                                : null
                )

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




// =====================================================
// GENDER
// =====================================================

                .genderId(
                        person != null &&
                                person.getGender() != null
                                ? person.getGender().getGenderId()
                                : null
                )

                .gender(
                        person != null &&
                                person.getGender() != null
                                ? person.getGender().getGenderName()
                                : null
                )


// =====================================================
// BIRTH YEAR
// =====================================================

                .birthYear(
                        person != null
                                ? person.getBirthYear()
                                : null
                )


// =====================================================
// NATIONALITY
// =====================================================

                .nationalityId(
                        person != null &&
                                person.getNationality() != null
                                ? person.getNationality().getNationalityId()
                                : null
                )

                .nationality(
                        person != null &&
                                person.getNationality() != null
                                ? person.getNationality().getNationalityName()
                                : null
                )



                // =====================================
                // CONTACT
                // =====================================

                .email(
                        person != null
                                ? getPrimaryEmail(person)
                                : null
                )

                .phone(
                        person != null
                                ? getPrimaryPhone(person)
                                : null
                )

                .contacts(
                        mapContacts(person)
                )


                // =====================================
                // PROFESSIONAL
                // =====================================

                .departmentId(
                        employee.getDepartment() != null
                                ? employee.getDepartment()
                                .getDepartmentId()
                                : null
                )

                .departmentName(
                        employee.getDepartment() != null
                                ? employee.getDepartment()
                                .getDepartmentName()
                                : null
                )

                .designationId(
                        employee.getDesignation() != null
                                ? employee.getDesignation()
                                .getDesignationId()
                                : null
                )

                .designationName(
                        employee.getDesignation() != null
                                ? employee.getDesignation()
                                .getDesignationName()
                                : null
                )

                .employeeStatusId(
                        employee.getEmployeeStatus() != null
                                ? employee.getEmployeeStatus()
                                .getEmployeeStatusId()
                                : null
                )

                .employeeStatus(
                        employee.getEmployeeStatus() != null
                                ? employee.getEmployeeStatus()
                                .getStatusName()
                                : null
                )

                .workModeId(
                        employee.getWorkMode() != null
                                ? employee.getWorkMode()
                                .getModeId()
                                : null
                )

                .workMode(
                        employee.getWorkMode() != null
                                ? employee.getWorkMode()
                                .getModeName()
                                : null
                )



                .locationId(
                        employee.getLocation() != null
                                ? employee.getLocation()
                                .getLocationId()
                                : null
                )

                .locationName(
                        employee.getLocation() != null
                                ? employee.getLocation()
                                .getLocationName()
                                : null
                )


                // =====================================
                // AUDIT
                // =====================================

                .createdAt(
                        employee.getCreatedAt()
                )


                // =====================================
                // SUB MODULES
                // =====================================

                .addresses(
                        mapAddresses(person)
                )

                .contacts(
                        mapContacts(person)
                )

                .educations(
                        mapEducations(person)
                )

                .visas(
                        mapVisas(person)
                )

                .documents(
                        mapDocuments(person)
                )

                .workExperiences(
                        mapWorkExperiences(person)
                )

                .emergencyContacts(
                        mapEmergencyContacts(person)
                )

                .build();
    }
    // =====================================================
    // GET ALL EMPLOYEES
    // =====================================================

    @Override
    public List<EmployeeResponse> getAllEmployees() {

        List<Employee> employees =
                employeeRepository
                        .findAllWithDetails();


        List<User> users =
                userRepository
                        .findAllWithPerson();


        Map<String, User> employeeUserMap =
                users.stream()
                        .filter(user -> user.getUsername() != null)
                        .collect(Collectors.toMap(
                                user -> user.getUsername().trim().toLowerCase(Locale.ROOT),
                                user -> user,
                                (first, ignored) -> first
                        ));

        List<EmployeeResponse> responseList =
                new ArrayList<>();


        for (Employee employee :
                employees) {

            Person person =
                    employee.getPerson();


            User user = employee.getWorkEmail() == null
                    ? userRepository.findEmployeeAccountByPersonPersonId(employee.getPersonId()).orElse(null)
                    : employeeUserMap.get(employee.getWorkEmail().trim().toLowerCase(Locale.ROOT));


            EmployeeResponse response =
                    EmployeeResponse.builder()

                            .personId(
                                    employee.getPersonId()
                            )

                            .employeeCode(
                                    employee.getEmployeeCode()
                            )
                            .workEmail(employee.getWorkEmail())

                            .fullName(
                                    person != null
                                            ? Stream.of(
                                                    person.getFirstName(),
                                                    person.getMiddleName(),
                                                    person.getLastName()
                                            )
                                            .filter(
                                                    Objects::nonNull
                                            )
                                            .filter(
                                                    name ->
                                                    !name.isBlank()
                                            )
                                            .collect(
                                                    Collectors.joining(" ")
                                            )
                                            : null
                            )

                            .primaryEmail(
                                    person != null
                                            ? getPrimaryEmail(
                                            person
                                    )
                                            : null
                            )

                            .alternateEmail(
                                    person != null
                                            ? getAlternateEmail(
                                            person
                                    )
                                            : null
                            )

                            .primaryPhone(
                                    person != null
                                            ? getPrimaryPhone(
                                            person
                                    )
                                            : null
                            )

                            .alternatePhone(
                                    person != null
                                            ? getAlternatePhone(
                                            person
                                    )
                                            : null
                            )

                            .departmentName(
                                    employee.getDepartment() != null
                                            ? employee.getDepartment()
                                            .getDepartmentName()
                                            : null
                            )

                            .designationName(
                                    employee.getDesignation() != null
                                            ? employee.getDesignation()
                                            .getDesignationName()
                                            : null
                            )

                            .employmentType(
                                    employee.getEmploymentType()
                            )

                            .employeeStatus(
                                    employee.getEmployeeStatus() != null
                                            ? employee.getEmployeeStatus()
                                            .getStatusName()
                                            : null
                            )

                            .workMode(
                                    employee.getWorkMode() != null
                                            ? employee.getWorkMode()
                                            .getModeName()
                                            : null
                            )


                            .locationName(
                                    employee.getLocation() != null
                                            ? employee.getLocation()
                                            .getLocationName()
                                            : null
                            )

                            .joiningDate(
                                    employee.getJoiningDate()
                            )

                            .probationEndDate(
                                    employee.getProbationEndDate()
                            )

                            .createdAt(
                                    employee.getCreatedAt()
                            )

                            .userId(
                                    user != null
                                            ? user.getUserId()
                                            : null
                            )
                            .generatedUsername(user != null ? user.getUsername() : null)

                            .build();


            responseList.add(response);
        }


        return responseList;
    }


    // =====================================================
    // DELETE EMPLOYEE
    // =====================================================

    @Override
    @Transactional
    public void deleteEmployee(Long personId) {

        Employee employee =
                employeeRepository.findById(personId)
                        .orElseThrow(() ->
                                new EmployeeNotFoundException(
                                        "Employee not found"
                                )
                        );

        Person person = employee.getPerson();

        // =====================================================
        // DELETE USER + USER ROLES
        // =====================================================

        if (person != null) {
            User employeeUser = employee.getWorkEmail() == null
                    ? userRepository.findEmployeeAccountByPersonPersonId(person.getPersonId()).orElse(null)
                    : userRepository.findByUsername(employee.getWorkEmail()).orElse(null);

            if (employeeUser != null) {
                userRoleRepository.deleteByUserUserId(employeeUser.getUserId());
                userRepository.delete(employeeUser);
            }
        }

        // =====================================================
        // DELETE EMPLOYEE
        // =====================================================

        employeeRepository.delete(employee);

        // =====================================================
        // Do not delete the shared person record when another login or
        // student application still belongs to this person.
        if (person != null
                && !userRepository.existsByPersonPersonId(person.getPersonId())
                && !studentApplicationRepository.existsById(person.getPersonId())) {
            personRepository.delete(person);
        }
    }


    // =====================================================
    // MAP ADDRESSES
    // =====================================================

    private List<PersonAddressDto> mapAddresses(
            Person person
    ) {

        if (person == null ||
                person.getAddresses() == null) {

            return List.of();
        }


        return person.getAddresses()

                .stream()

                .map(address -> {

                    PersonAddressDto dto =
                            new PersonAddressDto();


                    dto.setAddressId(
                            address.getAddressId()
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


                    return dto;

                })

                .toList();
    }


    // =====================================================
    // MAP EDUCATIONS
    // =====================================================

    private List<PersonEducationDto> mapEducations(
            Person person
    ) {

        if (person == null ||
                person.getEducations() == null) {

            return List.of();
        }


        return person.getEducations()

                .stream()

                .map(education -> {

                    PersonEducationDto dto =
                            new PersonEducationDto();

                    dto.setPersonEducationId(
                            education.getPersonEducationId()
                    );

                    dto.setQualification(
                            education.getQualification()
                    );

                    dto.setInstituteName(
                            education.getInstituteName()
                    );

                    dto.setFieldOfStudy(
                            education.getFieldOfStudy()
                    );

                    dto.setPassingYear(
                            education.getPassingYear()
                    );

                    return dto;

                })

                .toList();
    }


    // =====================================================
    // MAP VISAS
    // =====================================================

    private List<PersonVisaDto> mapVisas(
            Person person
    ) {

        if (person == null ||
                person.getVisas() == null) {

            return List.of();
        }


        return person.getVisas()

                .stream()

                .map(visa -> {

                    PersonVisaDto dto =
                            new PersonVisaDto();

                    dto.setPersonVisaId(
                            visa.getPersonVisaId()
                    );

                    dto.setVisaType(
                            visa.getVisaType()
                    );

                    dto.setEadType(
                            visa.getEadType()
                    );

                    dto.setOtherEadType(
                            visa.getOtherEadType()
                    );

                    dto.setVisaExpiryDate(
                            visa.getVisaExpiryDate()
                    );

                    return dto;

                })

                .toList();
    }


    // =====================================================
    // MAP DOCUMENTS
    // =====================================================

    private List<PersonDocumentDto> mapDocuments(
            Person person
    ) {

        if (person == null ||
                person.getDocuments() == null) {

            return List.of();
        }

        return person.getDocuments()
                .stream()
                .map(document -> {

                    PersonDocumentDto dto =
                            new PersonDocumentDto();

                    dto.setPersonDocumentId(
                            document.getPersonDocumentId()
                    );

                    dto.setDocumentType(
                            document.getDocumentType()
                    );



                    dto.setFileName(
                            document.getFileName()
                    );

                    dto.setContentType(
                            document.getContentType()
                    );

                    dto.setFileSize(
                            document.getFileSize()
                    );

                    return dto;

                })
                .toList();
    }

    // =====================================================
    // MAP WORK EXPERIENCES
    // =====================================================

    private List<PersonWorkExperienceDto>
    mapWorkExperiences(
            Person person
    ) {

        if (person == null ||
                person.getWorkExperiences() == null) {

            return List.of();
        }


        return person.getWorkExperiences()

                .stream()

                .map(exp -> {

                    PersonWorkExperienceDto dto =
                            new PersonWorkExperienceDto();

                    dto.setExperienceId(
                            exp.getExperienceId()
                    );

                    dto.setCompanyName(
                            exp.getCompanyName()
                    );

                    dto.setDesignation(
                            exp.getDesignation()
                    );

                    dto.setStartDate(
                            exp.getStartDate()
                    );

                    dto.setEndDate(
                            exp.getEndDate()
                    );

                    dto.setCurrentlyWorking(
                            exp.getCurrentlyWorking()
                    );

                    dto.setSkillsUsed(
                            exp.getSkillsUsed()
                    );

                    dto.setJobDescription(
                            exp.getJobDescription()
                    );

                    return dto;

                })

                .toList();
    }


    // =====================================================
    // MAP EMERGENCY CONTACTS
    // =====================================================

    private List<PersonEmergencyContactResponse>
    mapEmergencyContacts(
            Person person
    ) {

        if (person == null ||
                person.getEmergencyContacts() == null) {

            return List.of();
        }


        return person.getEmergencyContacts()

                .stream()

                .map(contact -> {

                    PersonEmergencyContactResponse response =
                            new PersonEmergencyContactResponse();


                    response.setEmergencyContactId(
                            contact.getEmergencyContactId()
                    );

                    response.setContactName(
                            contact.getContactName()
                    );

                    response.setRelationship(
                            contact.getRelationship()
                    );

                    response.setPhoneNumber(
                            contact.getPhoneNumber()
                    );

                    response.setAddressLine1(
                            contact.getAddressLine1()
                    );

                    response.setAddressLine2(
                            contact.getAddressLine2()
                    );

                    response.setCity(
                            contact.getCity()
                    );

                    response.setState(
                            contact.getState()
                    );

                    response.setCountry(
                            contact.getCountry()
                    );

                    response.setZipcode(
                            contact.getZipcode()
                    );


                    return response;

                })

                .toList();
    }


    // =====================================================
    // GENERATE ALPHABET
    // =====================================================

    private String generateAlphabet(
            long number
    ) {

        StringBuilder result =
                new StringBuilder();


        while (number > 0) {

            number--;

            result.insert(
                    0,
                    (char) (
                            'A' +
                                    (number % 26)
                    )
            );

            number =
                    number / 26;
        }


        return result.toString();
    }


    // =====================================================
    // COUNTRY CODE
    // =====================================================

    private String getCountryCode(
            String nationality
    ) {

        if (nationality == null ||
                nationality.isBlank()) {

            return "INT";
        }


        String cleaned =
                nationality
                        .replaceAll(
                                "[^A-Za-z]",
                                ""
                        )
                        .toUpperCase();


        if (cleaned.length() >= 3) {

            return cleaned.substring(
                    0,
                    3
            );
        }


        return cleaned;
    }


// =====================================================
// GENERATE EMPLOYEE CODE
// =====================================================

    private String generateEmployeeCode(String nationality) {

        String countryCode =
                getCountryCode(nationality);

        String prefix =
                "EVA" +
                        countryCode +
                        "36";

        String lastCode =
                employeeRepository
                        .findLastEmployeeCodeByPrefix(prefix);

        String alpha = "A";
        int number = 1;

        // =================================================
        // GET NEXT CODE FROM LAST CODE
        // =================================================

        if (lastCode != null &&
                !lastCode.isBlank() &&
                lastCode.startsWith(prefix)) {

            String suffix =
                    lastCode.substring(
                            prefix.length()
                    );

            String extractedAlpha =
                    suffix.replaceAll(
                            "\\d",
                            ""
                    );

            String extractedNumber =
                    suffix.replaceAll(
                            "\\D",
                            ""
                    );

            if (!extractedAlpha.isBlank()) {
                alpha = extractedAlpha;
            }

            if (!extractedNumber.isBlank()) {
                number =
                        Integer.parseInt(
                                extractedNumber
                        );
            }

            // =============================================
            // NEXT NUMBER
            // =============================================

            number++;

            // =============================================
            // 99 -> NEXT ALPHABET
            // =============================================

            if (number > 99) {

                long alphaNumber = 0;

                for (char ch :
                        alpha.toCharArray()) {

                    alphaNumber =
                            alphaNumber * 26
                                    + (
                                    ch - 'A' + 1
                            );
                }

                alpha =
                        generateAlphabet(
                                alphaNumber + 1
                        );

                number = 1;
            }
        }

        // =================================================
        // SAFETY CHECK
        // =================================================
        //
        // VERY IMPORTANT:
        //
        // Agar generated employee code already database
        //
        // =================================================

        String employeeCode =
                prefix +
                        alpha +
                        String.format(
                                "%02d",
                                number
                        );

        while (
                employeeRepository
                        .existsByEmployeeCode(
                                employeeCode
                        )
        ) {

            number++;

            // =============================================
            // 99 -> NEXT ALPHABET
            // =============================================

            if (number > 99) {

                long alphaNumber = 0;

                for (char ch :
                        alpha.toCharArray()) {

                    alphaNumber =
                            alphaNumber * 26
                                    + (
                                    ch - 'A' + 1
                            );
                }

                alpha =
                        generateAlphabet(
                                alphaNumber + 1
                        );

                number = 1;
            }

            employeeCode =
                    prefix +
                            alpha +
                            String.format(
                                    "%02d",
                                    number
                            );
        }

        // =================================================
        // FINAL UNIQUE CODE
        // =================================================

        return employeeCode;
    }
    // =====================================================
    // COUNSELLOR DROPDOWN
    // =====================================================

    @Override
    public List<CounsellorDropdownResponse>
    getCounsellorDropdown() {

        return employeeRepository
                .getCounsellorDropdown();
    }


    // =====================================================
    // MAP CONTACTS
    // =====================================================

    private List<PersonContactDto> mapContacts(
            Person person
    ) {

        if (person == null ||
                person.getContacts() == null) {

            return List.of();
        }


        return person.getContacts()

                .stream()

                .map(contact -> {

                    PersonContactDto dto =
                            new PersonContactDto();


                    dto.setPersonContactId(
                            contact.getContactId()
                    );


                    if (contact.getContactType() != null) {

                        dto.setContactTypeId(
                                contact.getContactType()
                                        .getContactTypeId()
                        );

                        dto.setContactTypeName(
                                contact.getContactType()
                                        .getContactTypeName()
                        );
                    }


                    dto.setContactValue(
                            contact.getContactValue()
                    );

                    dto.setIsPrimary(
                            contact.getIsPrimary()
                    );


                    if (contact.getCountry() != null) {

                        dto.setCountryId(
                                contact.getCountry()
                                        .getCountryId()
                        );

                        dto.setCountryName(
                                contact.getCountry()
                                        .getCountryName()
                        );
                    }


                    return dto;

                })

                .toList();
    }


    // =====================================================
    // ALTERNATE EMAIL
    // =====================================================

    private String getAlternateEmail(
            Person person
    ) {

        return personContactRepository
                .findByPerson(person)

                .stream()

                .filter(contact ->
                        contact.getContactType() != null
                )

                .filter(contact ->
                        "ALTERNATE_EMAIL"
                                .equalsIgnoreCase(
                                        contact.getContactType()
                                                .getContactTypeName()
                                )
                )

                .map(PersonContact::getContactValue)

                .filter(Objects::nonNull)

                .findFirst()

                .orElse(null);
    }


    // =====================================================
    // ALTERNATE PHONE
    // =====================================================

    private String getAlternatePhone(
            Person person
    ) {

        return personContactRepository
                .findByPerson(person)

                .stream()

                .filter(contact ->
                        contact.getContactType() != null
                )

                .filter(contact ->
                        "ALTERNATE_PHONE"
                                .equalsIgnoreCase(
                                        contact.getContactType()
                                                .getContactTypeName()
                                )
                )

                .map(PersonContact::getContactValue)

                .filter(Objects::nonNull)

                .findFirst()

                .orElse(null);
    }

    // =====================================================
// UPDATE ALTERNATE CONTACTS ONLY
// PRIMARY EMAIL & PRIMARY PHONE ARE LOCKED
// =====================================================

    private void updateEmployeeContacts(
            Person person,
            List<PersonContactDto> contacts
    ) {

        if (contacts == null) {
            return;
        }

        List<PersonContact> existingContacts =
                personContactRepository.findByPerson(person);

        for (PersonContactDto dto : contacts) {

            if (dto == null || dto.getContactTypeId() == null) {
                continue;
            }

            ContactTypeMaster contactType =
                    contactTypeMasterRepository
                            .findById(dto.getContactTypeId())
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Contact Type not found: "
                                                    + dto.getContactTypeId()
                                    )
                            );

            String typeName =
                    contactType.getContactTypeName();
// =================================================
// EMAIL DUPLICATION CHECK
// =================================================

            if ("ALTERNATE_EMAIL".equalsIgnoreCase(typeName)
                    && dto.getContactValue() != null
                    && !dto.getContactValue().isBlank()) {

                String email = dto.getContactValue().trim();

                boolean emailExists =
                        personContactRepository.existsEmailForAnotherPerson(
                                email,
                                person.getPersonId()
                        );

                if (emailExists) {
                    throw new RuntimeException(
                            "This email address is already registered in the system."
                    );
                }
            }
            // =================================================
            // PRIMARY EMAIL
            // =================================================

            if ("PRIMARY_EMAIL".equalsIgnoreCase(typeName)) {

                // NEVER UPDATE PRIMARY EMAIL
                continue;
            }

            // =================================================
            // PRIMARY PHONE
            // =================================================

            if ("PRIMARY_PHONE".equalsIgnoreCase(typeName)) {

                // NEVER UPDATE PRIMARY PHONE
                continue;
            }

            // =================================================
            // ALTERNATE CONTACTS
            // =================================================

            PersonContact existing =
                    existingContacts.stream()
                            .filter(contact ->
                                    contact.getContactType() != null
                            )
                            .filter(contact ->
                                    contact.getContactType()
                                            .getContactTypeId()
                                            .equals(
                                                    contactType.getContactTypeId()
                                            )
                            )
                            .findFirst()
                            .orElse(null);

            // =================================================
            // EMPTY VALUE
            // =================================================

            if (dto.getContactValue() == null ||
                    dto.getContactValue().isBlank()) {

                if (existing != null) {
                    personContactRepository.delete(existing);
                }

                continue;
            }

            // =================================================
            // CREATE ALTERNATE CONTACT
            // =================================================

            if (existing == null) {

                PersonContact contact =
                        PersonContact.builder()
                                .person(person)
                                .contactType(contactType)
                                .contactValue(
                                        dto.getContactValue().trim()
                                )
                                .isPrimary(false)
                                .build();

                if (dto.getCountryId() != null) {

                    CountryMaster country =
                            countryMasterRepository
                                    .findById(dto.getCountryId())
                                    .orElseThrow(() ->
                                            new RuntimeException(
                                                    "Country not found: "
                                                            + dto.getCountryId()
                                            )
                                    );

                    contact.setCountry(country);
                }

                personContactRepository.save(contact);

            } else {

                // =================================================
                // UPDATE ALTERNATE CONTACT
                // =================================================

                existing.setContactValue(
                        dto.getContactValue().trim()
                );

                existing.setIsPrimary(false);

                if (dto.getCountryId() != null) {

                    CountryMaster country =
                            countryMasterRepository
                                    .findById(dto.getCountryId())
                                    .orElseThrow(() ->
                                            new RuntimeException(
                                                    "Country not found: "
                                                            + dto.getCountryId()
                                            )
                                    );

                    existing.setCountry(country);

                } else {

                    existing.setCountry(null);
                }

                personContactRepository.save(existing);
            }
        }
    }

    // =====================================================
// GET MY PROFILE
// =====================================================

    @Override
    @Transactional(readOnly = true)
    public EmployeeProfileResponse getMyProfile() {

        User currentUser =
                currentUserService.getCurrentUser();

        if (currentUser == null ||
                currentUser.getPerson() == null) {

            throw new EmployeeNotFoundException(
                    "Authenticated user or person not found"
            );
        }

        Long personId =
                currentUser
                        .getPerson()
                        .getPersonId();

        return getEmployeeById(personId);
    }


    private void updateDocuments(
            Person person,
            List<PersonDocumentDto> documents,
            List<MultipartFile> files
    ) {

        if (documents == null || documents.isEmpty()) {
            return;
        }

        for (int i = 0; i < documents.size(); i++) {

            PersonDocumentDto dto = documents.get(i);

            if (dto == null ||
                    dto.getDocumentType() == null ||
                    dto.getDocumentType().isBlank()) {
                continue;
            }

            PersonDocument document;

            // =====================================================
            // EXISTING DOCUMENT
            // =====================================================

            if (dto.getPersonDocumentId() != null) {

                document = personDocumentRepository
                        .findById(dto.getPersonDocumentId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Document not found: " +
                                                dto.getPersonDocumentId()
                                )
                        );

                // SECURITY CHECK
                if (!document.getPerson()
                        .getPersonId()
                        .equals(person.getPersonId())) {

                    throw new RuntimeException(
                            "Document does not belong to this person"
                    );
                }

            } else {

                // NEW DOCUMENT
                document = new PersonDocument();
                document.setPerson(person);
            }

            document.setDocumentType(dto.getDocumentType().trim());

            // =====================================================
            // S3 FILE UPLOAD
            // =====================================================

            String newStorageKey = null;

            if (files != null && i < files.size()) {

                MultipartFile file = files.get(i);

                if (file != null && !file.isEmpty()) {

                    newStorageKey = fileStorageService.upload(
                            file,
                            "employee-documents/" + person.getPersonId()
                    );

                    document.setStorageKey(newStorageKey);
                    document.setFileName(file.getOriginalFilename());
                    document.setContentType(file.getContentType());
                    document.setFileSize(file.getSize());
                }
            }

            // =====================================================
            // SAVE DOCUMENT METADATA
            // =====================================================

            try {

                personDocumentRepository.save(document);

            } catch (RuntimeException ex) {

                // Remove newly uploaded S3 object if DB save fails.
                if (newStorageKey != null) {
                    try {
                        fileStorageService.delete(newStorageKey);
                    } catch (RuntimeException cleanupException) {
                        ex.addSuppressed(cleanupException);
                    }
                }

                throw ex;
            }
        }
    }

    // =====================================================
// CREATE EMPLOYEE FROM EXISTING APPLICATION PERSON
// =====================================================
    @Override
    @Transactional
    public EmployeeResponse createEmployeeFromApplication(
            Long personId,
            String employeeCode,
            String workEmail,
            LocalDate joiningDate,
            Long departmentId,
            Long designationId,
            String employmentType,
            Long employeeStatusId,
            Long workModeId,

            Long locationId,
            LocalDate probationEndDate
    ) {

        // =====================================================
        // VALIDATE REQUIRED VALUES
        // =====================================================

        if (personId == null) {
            throw new RuntimeException("Person ID is required");
        }

        if (joiningDate == null) {
            throw new RuntimeException("Joining Date is required");
        }

        if (departmentId == null) {
            throw new RuntimeException("Department is required");
        }

        if (designationId == null) {
            throw new RuntimeException("Designation is required");
        }

        if (employmentType == null || employmentType.isBlank()) {
            throw new RuntimeException("Employment Type is required");
        }

        // Apply the one-time Super Admin setup guard to application enrollment too.
        validateSuperAdminSetupDesignation(designationId);

        String normalizedWorkEmail = normalizeAndValidateWorkEmail(workEmail);
        if (employeeRepository.existsByWorkEmailIgnoreCase(normalizedWorkEmail)) {
            throw new IllegalArgumentException(
                    "This company email is already assigned to another employee."
            );
        }

        // =====================================================
        // GET EXISTING PERSON
        // =====================================================

        Person person =
                personRepository.findById(personId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Person not found: " + personId
                                )
                        );

        // =====================================================
        // PREVENT DUPLICATE EMPLOYEE
        // =====================================================

        if (employeeRepository.existsById(personId)) {
            throw new RuntimeException(
                    "Employee already exists for this application."
            );
        }

        // =====================================================
        // MASTER DATA
        // =====================================================

        Department department =
                departmentRepository.findById(departmentId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Department not found"
                                )
                        );

        Designation designation =
                designationRepository.findById(designationId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Designation not found"
                                )
                        );

        EmployeeStatusMaster employeeStatus =
                getEmployeeStatusOrDefaultActive(employeeStatusId);

        WorkMode workMode =
                workModeId != null
                        ? workModeRepository.findById(workModeId)
                        .orElseThrow(() ->
                                     new RuntimeException(
                                             "Work Mode not found"
                                     )
                        )
                        : null;



        Location location =
                locationId != null
                        ? locationRepository.findById(locationId)
                        .orElseThrow(() ->
                                     new RuntimeException(
                                             "Location not found"
                                     )
                        )
                        : null;

        // =====================================================
        // EMPLOYEE CODE
        // =====================================================

        String finalEmployeeCode = employeeCode;

        if (finalEmployeeCode == null ||
                finalEmployeeCode.isBlank()) {

            String nationality =
                    person.getNationality() != null
                            ? person.getNationality()
                            .getNationalityName()
                            : null;

            finalEmployeeCode =
                    generateEmployeeCode(nationality);
        } else {
            finalEmployeeCode = finalEmployeeCode.trim();

            if (employeeRepository.existsByEmployeeCode(
                    finalEmployeeCode
            )) {
                throw new RuntimeException(
                        "Employee code already exists."
                );
            }
        }

        // =====================================================
        // CREATE EMPLOYEE USING EXISTING PERSON
        // =====================================================

        Employee employee =
                Employee.builder()
                        .person(person)
                        .employeeCode(finalEmployeeCode)
                        .workEmail(normalizedWorkEmail)
                        .joiningDate(joiningDate)
                        .department(department)
                        .designation(designation)
                        .employmentType(employmentType.trim())
                        .employeeStatus(employeeStatus)
                        .workMode(workMode)

                        .location(location)
                        .probationEndDate(probationEndDate)

                        .build();

        Employee savedEmployee =
                employeeRepository.save(employee);

        // =====================================================
        // USER
        // =====================================================

        // Temporary password: same generator as Student Invitations.
        // Only the BCrypt hash is stored (createUser); the plain value lives
        // in memory just long enough to build the encrypted notification.
        String temporaryPassword =
                com.lms_erp.common.util.PasswordGenerator.generateInvitationPassword();

        User user = createUser(
                person,
                savedEmployee,
                temporaryPassword
        );

        // =====================================================
        // ASSIGN DESIGNATION ROLE
        // =====================================================

        assignRole(
                user,
                savedEmployee
        );

        // Notify employees created through the existing-application conversion flow too.
        // REMINDER is already supported by the current notification schema.
        notificationRepository.save(
                LeadNotification.builder()
                        .employee(savedEmployee)
                        .title("Upload Required Documents")
                        .message("Please upload your Identity Proof and applicable Education Certificates. If you are an experienced employee, upload the Offer Letter and/or Experience Letter as required. Other professional certificates are optional.")
                        .notificationType(NotificationType.REMINDER)
                        .isRead(false)
                        .build()
        );

        // Deliver the credentials to the person's ORIGINAL (student) login via the
        // existing in-app notification mechanism. Password is stored encrypted only.
        createEmployeeCredentialNotification(
                person,
                user,
                normalizedWorkEmail,
                temporaryPassword
        );

        // Lock Super Admin after both the initial Admin and Counsellor exist.
        lockSuperAdminAccountsIfSetupComplete();

        // =====================================================
        // ACTIVITY LOG
        // =====================================================

        EmployeeActivityLog activityLog =
                EmployeeActivityLog.builder()
                        .employee(savedEmployee)
                        .activityType("CREATE")
                        .activityDescription(
                                "Employee created from application"
                        )
                        .createdBy(savedEmployee)
                        .build();

        employeeActivityLogRepository.save(
                activityLog
        );

        // =====================================================
        // RESPONSE
        // =====================================================

        return buildEmployeeResponse(
                savedEmployee
        );
    }


    // =====================================================
    // EMPLOYEE CREDENTIAL NOTIFICATION
    // =====================================================
    // Recipient = the person's original (student/personal-email) login, i.e.
    // recipientPersonId with no employee link. entityId = the NEW employee
    // user id, so it can be removed precisely after the password change.
    private void createEmployeeCredentialNotification(
            Person person,
            User employeeUser,
            String workEmail,
            String temporaryPassword
    ) {
        if (notificationRepository.existsByEntityTypeAndEntityId(
                "EMPLOYEE_CREDENTIALS",
                employeeUser.getUserId()
        )) {
            return;
        }

        String message =
                "Employee Work Email: " + workEmail + "\n"
                        + "Temporary password: " + temporaryPassword + "\n"
                        + "Copy these credentials and log in to the Employee Dashboard. "
                        + "You must change this temporary password on your first login.";

        notificationRepository.save(
                LeadNotification.builder()
                        .recipientPersonId(person.getPersonId())
                        .entityType("EMPLOYEE_CREDENTIALS")
                        .entityId(employeeUser.getUserId())
                        .title("Employee Login Credentials")
                        .message(employeeCredentialCryptoService.encryptPasswordInMessage(message))
                        .notificationType(NotificationType.REMINDER)
                        .isRead(false)
                        .build()
        );
    }

    private CountryMaster resolveAddressCountry(String countryName) {
        if (countryName == null || countryName.isBlank()) {
            throw new IllegalArgumentException("Address country is required.");
        }
        return countryMasterRepository.findByCountryNameIgnoreCase(countryName.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Country not found in country_master: " + countryName));
    }
}
