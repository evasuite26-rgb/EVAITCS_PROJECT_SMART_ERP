package com.lms_erp.student.dto;

import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEmergencyContactResponse;
import com.lms_erp.person.dto.PersonVisaDto;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class StudentApplicationResponse {

    // PERSON

    private Long personId;

    private String firstName;
    private String middleName;
    private String lastName;

    private Long genderId;
    private Long nationalityId;

    private Integer birthYear;
    private Boolean isMarried;

    // CONTACT

    private String email;
    private String alternateEmail;

    private String phoneCountryCode;
    private String phone;

    private String alternateCountryCode;
    private String alternatePhone;

    // APPLICATION

    private Long applicationStageId;
    private String applicationStage;

    private LocalDate appliedDate;
    private LocalDate admissionDate;

    private String recheckReason;

    private Integer currentStep;

    // ADDRESS

    private String houseNumber;
    private String addressLine;
    private String city;
    private String state;
    private String country;
    private String zipcode;

    private List<PersonAddressDto> addresses;

    // VISA

    private String visaType;
    private String eadType;
    private LocalDate visaExpiryDate;

    private List<PersonVisaDto> visas;

    // DOCUMENTS

    private String resume;
    private String transcript;
    private String idProof;

    private List<PersonDocumentDto> documents;

    // EDUCATION

    private List<EducationRequest> educations;

    // EXPERIENCE

    private List<ExperienceRequest> experiences;

    // EMERGENCY CONTACT

    private List<PersonEmergencyContactResponse> emergencyContacts;

    // INVITATION

    private boolean invitationSent;
}