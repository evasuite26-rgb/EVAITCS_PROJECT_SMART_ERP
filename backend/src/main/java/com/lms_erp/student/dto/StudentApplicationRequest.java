package com.lms_erp.student.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonContactDto;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEducationDto;
import com.lms_erp.person.dto.PersonEmergencyContactRequest;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.person.dto.PersonWorkExperienceDto;

import lombok.Getter;
import lombok.Setter;

import org.springframework.web.multipart.MultipartFile;

import java.time.Year;
import java.util.List;

@Getter
@Setter
public class StudentApplicationRequest {

    private Long candidateId;

    private Long personId;

    private Integer currentStep;

    private String firstName;

    private String middleName;

    private String lastName;

    private Long genderId;

    private Year birthYear;

    private Long nationalityId;

    private List<PersonContactDto> contacts;

    private List<PersonAddressDto> addresses;

    private List<PersonEducationDto> educations;

    private List<PersonVisaDto> visas;

    private List<PersonWorkExperienceDto> workExperiences;

    private List<PersonDocumentDto> documents;

    private List<Integer> documentFileIndexes;

    private List<MultipartFile> documentFiles;

    private List<PersonEmergencyContactRequest> emergencyContacts;

    private String email;

    private String alternateEmail;

    private String phoneCountryCode;

    private String phone;

    private String alternateCountryCode;

    private String alternatePhone;

    private String addressLine;

    private String addressLine2;

    private String city;

    private String state;

    private String country;

    @JsonAlias({"zipcode","zipCode"}) private String zipCode;

    private String visaType;

    private String eadType;

    private String otherEadType;

    private String visaExpiryDate;
}