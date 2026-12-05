package com.lms_erp.sales.dto;

import com.lms_erp.person.dto.PersonAddressDto;
import com.lms_erp.person.dto.PersonVisaDto;
import com.lms_erp.student.dto.EducationRequest;
import com.lms_erp.student.dto.ExperienceRequest;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class SalesStudentProfileResponse {

    private Long salesStudentProfileId;

    private Long studentPersonId;

    private String studentName;

    private String location;

    private String primaryEmail;

    private String primaryPhone;

    private List<EducationRequest> education;

    private PersonAddressDto currentAddress;

    private List<PersonVisaDto> visas;

    private String salesEmail;

    private String salesPhone;

    private String salesLinkedinUrl;

    private Long salesResumeDocumentId;

    private String salesResumeFileName;

    private Long idProofDocumentId;
    private String idProofFileName;
}