package com.lms_erp.student.dto;

import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEmergencyContactResponse;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class StudentProfileResponse {

    private Long personId;

    // Added by Shweta - 2026-10-29
    private Long addressId;

    private String firstName;
    private String middleName;
    private String lastName;

    private Long genderId;
    private String gender;

    private Long nationalityId;
    private String nationality;

    private Integer birthYear;

    private String email;
    private String alternateEmail;

    private String phoneCountryCode;
    private String phone;

    private String alternateCountryCode;
    private String alternatePhone;

    private Long applicationStageId;
    private String applicationStage;

    private LocalDate appliedDate;
    private LocalDate admissionDate;

    private String recheckReason;

    private String addressLine;
    private String city;
    private String state;
    private String country;
    private String zipcode;

    private String visaType;
    private String eadType;
    private String otherEadType;
    private LocalDate visaExpiryDate;

    private List<PersonDocumentDto> documents;

    private List<EducationRequest> educations;

    private List<ExperienceRequest> experiences;

    private List<PersonEmergencyContactResponse> emergencyContacts;
}