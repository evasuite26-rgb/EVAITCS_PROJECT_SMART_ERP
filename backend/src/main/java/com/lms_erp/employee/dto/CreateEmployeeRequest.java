package com.lms_erp.employee.dto;

import com.lms_erp.person.dto.*;
import lombok.*;

import java.time.LocalDate;
import java.time.Year;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateEmployeeRequest {
  private String firstName;
    private String middleName;
    private String lastName;

    private Long genderId;
    private Year birthYear;
    private Long nationalityId;
 private String employeeCode;
    private String workEmail;

    // Admin-defined initial password. Validated and BCrypt-hashed by the
    // backend; never persisted as plain text and excluded from toString().
    @ToString.Exclude
    private String password;

    @ToString.Exclude
    private String confirmPassword;

    private LocalDate joiningDate;

    private Long departmentId;
    private Long designationId;

    private String employmentType;

    private Long employeeStatusId;
    private Long workModeId;

    private Long locationId;

    private LocalDate probationEndDate;

    // =====================================================
    // PERSON RELATED DETAILS
    // =====================================================

    private List<PersonAddressDto> addresses;

    private List<PersonContactDto> contacts;

    private List<PersonEducationDto> educations;

    private List<PersonVisaDto> visas;

    private List<PersonDocumentDto> documents;

    private List<PersonWorkExperienceDto> workExperiences;
 private List<PersonEmergencyContactRequest> emergencyContacts;
}