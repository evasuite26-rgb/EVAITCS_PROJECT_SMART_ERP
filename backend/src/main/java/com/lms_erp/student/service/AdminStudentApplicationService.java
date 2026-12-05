package com.lms_erp.student.service;

import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEmergencyContactResponse;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonAddress;
import com.lms_erp.person.entity.PersonContact;
import com.lms_erp.person.entity.PersonDocument;
import com.lms_erp.person.entity.PersonEducation;
import com.lms_erp.person.entity.PersonEmergencyContact;
import com.lms_erp.person.entity.PersonVisa;
import com.lms_erp.person.entity.PersonWorkExperience;
import com.lms_erp.person.repository.PersonAddressRepository;
import com.lms_erp.person.repository.PersonContactRepository;
import com.lms_erp.person.repository.PersonDocumentRepository;
import com.lms_erp.person.repository.PersonEducationRepository;
import com.lms_erp.person.repository.PersonEmergencyContactRepository;
import com.lms_erp.person.repository.PersonVisaRepository;
import com.lms_erp.person.repository.PersonWorkExperienceRepository;
import com.lms_erp.student.dto.AdminApplicationListResponse;
import com.lms_erp.student.dto.EducationRequest;
import com.lms_erp.student.dto.ExperienceRequest;
import com.lms_erp.student.dto.StudentApplicationResponse;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.enums.MeetingType;
import com.lms_erp.student.invitation.ApplicationInvitationTokenRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.lms_erp.student.entity.Meeting;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.repository.MeetingRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminStudentApplicationService {

    private final StudentApplicationRepository studentApplicationRepository;
    private final PersonAddressRepository personAddressRepository;
    private final PersonVisaRepository personVisaRepository;
    private final PersonEducationRepository personEducationRepository;
    private final PersonWorkExperienceRepository personWorkExperienceRepository;
    private final PersonDocumentRepository personDocumentRepository;
    private final PersonContactRepository personContactRepository;
    private final PersonEmergencyContactRepository personEmergencyContactRepository;
    private final ApplicationInvitationTokenRepository invitationTokenRepository;
    private final MeetingRepository meetingRepository;
    private final MeetingService meetingService;

    @Transactional(readOnly = true)
    public StudentApplicationResponse getStudentProfile(Long personId) {

        log.info(
                "Fetching complete student application for personId: {}",
                personId
        );

        StudentApplication application =
                studentApplicationRepository
                        .findByPersonPersonId(personId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Application Not Found"
                                )
                        );

        Person person = application.getPerson();

        if (person == null) {
            throw new RuntimeException(
                    "Person Not Found for Application"
            );
        }

        Long actualPersonId = person.getPersonId();

        boolean invitationSent =
                invitationTokenRepository
                        .findTopByStudentApplicationOrderByCreatedAtDesc(
                                application
                        )
                        .isPresent();

        List<PersonContact> contactEntities =
                personContactRepository
                        .findByPersonPersonId(
                                actualPersonId
                        );

        List<PersonAddress> addressEntities =
                personAddressRepository
                        .findByPersonPersonId(
                                actualPersonId
                        );

        List<PersonAddressDto> addressList =
                new ArrayList<>();

        String addressLine = null;
        String city = null;
        String state = null;
        String country = null;
        String zipcode = null;

        for (PersonAddress address : addressEntities) {

            PersonAddressDto dto =
                    new PersonAddressDto();

            dto.setAddressId(
                    address.getAddressId()
            );

            dto.setAddressTypeId(
                    address.getAddressType() != null
                            ? address.getAddressType()
                            .getAddressTypeId()
                            : null
            );

            dto.setAddressTypeName(
                    address.getAddressType() != null
                            ? address.getAddressType()
                            .getAddressTypeName()
                            : null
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

            addressList.add(dto);

            if (addressLine == null) {

                addressLine =
                        address.getAddressLine1();

                city =
                        address.getCity();

                state =
                        address.getState();

                country =
                        address.getCountry();

                zipcode =
                        address.getZipcode();
            }
        }

        List<PersonVisa> visaEntities =
                personVisaRepository
                        .findByPersonPersonId(
                                actualPersonId
                        );

        List<PersonVisaDto> visaList =
                new ArrayList<>();

        String visaType = null;
        String eadType = null;
        java.time.LocalDate visaExpiryDate = null;

        for (PersonVisa visa : visaEntities) {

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

            dto.setOtherEadType( visa.getOtherEadType() );

            dto.setVisaExpiryDate(
                    visa.getVisaExpiryDate()
            );

            visaList.add(dto);

            if (visaType == null) {

                visaType =
                        visa.getVisaType();

                eadType =
                        visa.getEadType();

                visaExpiryDate =
                        visa.getVisaExpiryDate();
            }
        }

        List<PersonEducation> educationEntities =
                personEducationRepository
                        .findByPersonPersonId(
                                actualPersonId
                        );

        List<EducationRequest> educationList =
                new ArrayList<>();

        for (PersonEducation education : educationEntities) {

            EducationRequest dto =
                    new EducationRequest();

            dto.setInstituteName(
                    education.getInstituteName()
            );

            dto.setQualification(
                    education.getQualification()
            );

            dto.setFieldOfStudy(
                    education.getFieldOfStudy()
            );

            if (education.getPassingYear() != null) {

                dto.setPassingYear(
                        String.valueOf(
                                education.getPassingYear()
                        )
                );
            }

            educationList.add(dto);
        }

        List<PersonWorkExperience> experienceEntities =
                personWorkExperienceRepository
                        .findByPersonPersonId(
                                actualPersonId
                        );

        List<ExperienceRequest> experienceList =
                new ArrayList<>();

        for (PersonWorkExperience experience :
                experienceEntities) {

            ExperienceRequest dto =
                    new ExperienceRequest();

            dto.setCompanyName(
                    experience.getCompanyName()
            );

            dto.setDesignation(
                    experience.getDesignation()
            );

            dto.setStartDate(
                    experience.getStartDate()
            );

            dto.setEndDate(
                    experience.getEndDate()
            );

            experienceList.add(dto);
        }
// =====================================================
// GENERIC DOCUMENTS
// =====================================================

        List<PersonDocument> documentEntities =
                personDocumentRepository
                        .findByPersonPersonId(actualPersonId);

        List<PersonDocumentDto> documentList =
                new ArrayList<>();

        for (PersonDocument document : documentEntities) {

            if (document == null) {
                continue;
            }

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

            // Generic document file URL
            dto.setFileUrl(
                    "/api/person-documents/"
                            + document.getPersonDocumentId()
                            + "/file"
            );

            documentList.add(dto);
        }

        List<PersonEmergencyContact>
                emergencyContactEntities =
                personEmergencyContactRepository
                        .findByPersonPersonId(
                                actualPersonId
                        );

        List<PersonEmergencyContactResponse>
                emergencyContactList =
                new ArrayList<>();

        for (PersonEmergencyContact contact :
                emergencyContactEntities) {

            PersonEmergencyContactResponse dto =
                    new PersonEmergencyContactResponse();

            dto.setEmergencyContactId(
                    contact.getEmergencyContactId()
            );

            dto.setPersonId(
                    actualPersonId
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

        String applicationStage = null;
        Long applicationStageId = null;

        if (application.getApplicationStage() != null) {

            applicationStage =
                    application
                            .getApplicationStage()
                            .getApplicationStageName();

            applicationStageId =
                    application
                            .getApplicationStage()
                            .getApplicationStageId();
        }

        Long genderId = null;

        String gender = null;

        if (person.getGender() != null) {

            genderId =
                    person
                            .getGender()
                            .getGenderId();
            gender =
                    person
                            .getGender()
                            .getGenderName();
        }

        // =====================================================
// NATIONALITY
// =====================================================

        Long nationalityId = null;

        String nationality = null;

        if (person.getNationality() != null) {

            nationalityId =
                    person
                            .getNationality()
                            .getNationalityId();

            nationality =
                    person
                            .getNationality()
                            .getNationalityName();
        }

        Integer birthYear = null;

        if (person.getBirthYear() != null) {

            birthYear =
                    person
                            .getBirthYear()
                            .getValue();
        }

        String phoneCountryCode =
                getPhoneCountryCode(
                        contactEntities,
                        "PRIMARY_PHONE"
                );

        String alternateCountryCode =
                getPhoneCountryCode(
                        contactEntities,
                        "ALTERNATE_PHONE"
                );

        boolean technicalAssessmentCompleted =
                meetingService.isTechnicalAssessmentCompleted(
                        application.getPersonId()
                );

        boolean counsellorCommunicationCompleted =
                meetingService.isCounsellorCommunicationCompleted(
                        application.getPersonId()
                );

        boolean finalReviewCommunicationCompleted =
                meetingService.isFinalReviewCommunicationCompleted(
                        application.getPersonId()
                );

        Meeting scheduledMeeting =
                meetingRepository
                        .findFirstByStudentPersonIdAndStatusOrderByScheduledAtAsc(
                                actualPersonId,
                                MeetingStatus.SCHEDULED
                        )
                        .orElse(null);

        Optional<Meeting> technicalMeeting =
                meetingRepository
                        .findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
                                actualPersonId,
                                MeetingType.TECHNICAL_SCREEN
                        );

        Optional<Meeting> finalReviewMeeting =
                meetingRepository
                        .findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
                                actualPersonId,
                                MeetingType.FINAL_REVIEW
                        );
        return StudentApplicationResponse.builder()

                .personId(
                        actualPersonId
                )

                .firstName(
                        person.getFirstName()
                )

                .middleName(
                        person.getMiddleName()
                )

                .lastName(
                        person.getLastName()
                )

                .genderId(
                        genderId
                )

                .gender(
                        gender
                )

                .nationalityId(
                        nationalityId
                )

                .nationality(
                        nationality
                )

                .birthYear(
                        birthYear
                )

                .email(
                        getContactValue(
                                contactEntities,
                                "PRIMARY_EMAIL",
                                "ALTERNATE_EMAIL"
                        )
                )

                .alternateEmail(
                        getContactValue(
                                contactEntities,
                                "ALTERNATE_EMAIL",
                                null
                        )
                )

                .phoneCountryCode(
                        phoneCountryCode
                )

                .phone(
                        getContactValue(
                                contactEntities,
                                "PRIMARY_PHONE",
                                "ALTERNATE_PHONE"
                        )
                )

                .alternateCountryCode(
                        alternateCountryCode
                )

                .alternatePhone(
                        getContactValue(
                                contactEntities,
                                "ALTERNATE_PHONE",
                                null
                        )
                )

                .applicationStageId(
                        applicationStageId
                )

                .applicationStage(
                        applicationStage
                )

                .meetingScheduled(
                        scheduledMeeting != null
                )



                .meetingId(
                        scheduledMeeting != null
                                ? scheduledMeeting.getMeetingId()
                                : null
                )

                .meetingStatus(
                        scheduledMeeting != null
                                ? scheduledMeeting.getStatus()
                                : null
                )

                .technicalMeetingId(
                        technicalMeeting
                                .map(Meeting::getMeetingId)
                                .orElse(null)
                )
                .technicalMeetingStatus(
                        technicalMeeting
                                .map(Meeting::getStatus)
                                .orElse(null)
                )
                .finalReviewMeetingId(
                        finalReviewMeeting
                                .map(Meeting::getMeetingId)
                                .orElse(null)
                )
                .finalReviewMeetingStatus(
                        finalReviewMeeting
                                .map(Meeting::getStatus)
                                .orElse(null)
                )
                .employeeConversionApproved(
                        meetingService.isEmployeeConversionApproved(
                                application.getPersonId()
                        )
                )

                .technicalAssessmentCompleted(
                        technicalAssessmentCompleted
                )
                .counsellorCommunicationCompleted(
                        counsellorCommunicationCompleted
                )
                .finalReviewCommunicationCompleted(
                        finalReviewCommunicationCompleted
                )

                .appliedDate(
                        application.getAppliedDate()
                )

                .admissionDate(
                        application.getAdmissionDate()
                )

                .recheckReason(
                        application.getRecheckReason()
                )

                .currentStep(
                        application.getCurrentStep()
                )


                .addressLine(
                        addressLine
                )

                .city(
                        city
                )

                .state(
                        state
                )

                .country(
                        country
                )

                .zipcode(
                        zipcode
                )

                .addresses(
                        addressList
                )

                .visaType(
                        visaType
                )

                .eadType(
                        eadType
                )

                .visaExpiryDate(
                        visaExpiryDate
                )

                .visas(
                        visaList
                )

                .documents(
                        documentList
                )

                .educations(
                        educationList
                )

                .experiences(
                        experienceList
                )

                .emergencyContacts(
                        emergencyContactList
                )

                .invitationSent(
                        invitationSent
                )

                .build();
    }

    @Transactional(readOnly = true)
    public List<AdminApplicationListResponse> getAllApplications() {

        log.info(
                "Fetching all submitted student applications"
        );

        List<StudentApplication> applications =
                studentApplicationRepository
                        .findByApplicationStageApplicationStageName(
                                "SUBMITTED"
                        );

        List<AdminApplicationListResponse> response =
                new ArrayList<>();

        for (StudentApplication application :
                applications) {

            Person person =
                    application.getPerson();

            if (person == null) {

                log.warn(
                        "Skipping application because person is null"
                );

                continue;
            }

            List<PersonContact> contacts =
                    personContactRepository
                            .findByPersonPersonId(
                                    person.getPersonId()
                            );

            AdminApplicationListResponse dto =
                    new AdminApplicationListResponse();

            dto.setPersonId(
                    person.getPersonId()
            );

            dto.setFirstName(
                    person.getFirstName()
            );

            dto.setMiddleName(
                    person.getMiddleName()
            );

            dto.setLastName(
                    person.getLastName()
            );

            dto.setEmail(
                    getContactValue(
                            contacts,
                            "PRIMARY_EMAIL",
                            "ALTERNATE_EMAIL"
                    )
            );

            dto.setApplicationStage(
                    application.getApplicationStage() != null
                            ? application
                            .getApplicationStage()
                            .getApplicationStageName()
                            : null
            );

            dto.setBatchName(
                    null
            );

            response.add(
                    dto
            );
        }

        return response;
    }

    private String getContactValue(
            List<PersonContact> contacts,
            String primaryType,
            String fallbackType
    ) {

        if (
                contacts == null
                        || contacts.isEmpty()
        ) {

            return null;
        }

        String primaryValue =
                contacts.stream()

                        .filter(contact ->

                                contact.getContactType() != null

                                        && primaryType.equalsIgnoreCase(

                                        contact
                                                .getContactType()
                                                .getContactTypeName()
                                )
                        )

                        .map(
                                PersonContact::getContactValue
                        )

                        .filter(value ->

                                value != null

                                        && !value
                                        .trim()
                                        .isEmpty()
                        )

                        .findFirst()

                        .orElse(null);

        if (primaryValue != null) {

            return primaryValue;
        }

        if (fallbackType != null) {

            return contacts.stream()

                    .filter(contact ->

                            contact.getContactType() != null

                                    && fallbackType.equalsIgnoreCase(

                                    contact
                                            .getContactType()
                                            .getContactTypeName()
                            )
                    )

                    .map(
                            PersonContact::getContactValue
                    )

                    .filter(value ->

                            value != null

                                    && !value
                                    .trim()
                                    .isEmpty()
                    )

                    .findFirst()

                    .orElse(null);
        }

        return null;
    }

    private String getPhoneCountryCode(
            List<PersonContact> contacts,
            String contactType
    ) {

        if (
                contacts == null
                        || contacts.isEmpty()
        ) {

            return null;
        }

        return contacts.stream()

                .filter(contact ->

                        contact.getContactType() != null

                                && contactType.equalsIgnoreCase(

                                contact
                                        .getContactType()
                                        .getContactTypeName()
                        )
                )

                .filter(contact ->

                        contact.getCountry() != null
                )

                .map(contact ->

                        contact
                                .getCountry()
                                .getCountryName()
                )

                .findFirst()

                .orElse(null);
    }
}