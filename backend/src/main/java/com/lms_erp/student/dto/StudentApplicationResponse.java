package com.lms_erp.student.dto;

import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.dto.PersonEmergencyContactResponse;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.student.enums.MeetingStatus;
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
    private String gender;
    private Long nationalityId;
    private String nationality;
    private Integer birthYear;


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
    private String addressLine;
    private String addressLine2;
    private String city;
    private String state;
    private String country;
    private String zipcode;

    private List<PersonAddressDto> addresses;

    // VISA

    private String visaType;
    private String eadType;
    private String otherEadType;
    private LocalDate visaExpiryDate;

    private List<PersonVisaDto> visas;


    private List<PersonDocumentDto> documents;

    // EDUCATION

    private List<EducationRequest> educations;

    // EXPERIENCE

    private List<ExperienceRequest> experiences;

    // EMERGENCY CONTACT

    private List<PersonEmergencyContactResponse> emergencyContacts;
    private boolean invitationSent;

    private Boolean meetingScheduled;
    private Long meetingId;
    private MeetingStatus meetingStatus;

    private Long technicalMeetingId;
    private MeetingStatus technicalMeetingStatus;

    private Long finalReviewMeetingId;
    private MeetingStatus finalReviewMeetingStatus;

    // True when an Admin approved a "Convert to Employee" request for this student.
    private Boolean employeeConversionApproved;

    private boolean technicalAssessmentCompleted;
    private boolean counsellorCommunicationCompleted;
    private boolean finalReviewCommunicationCompleted;
}