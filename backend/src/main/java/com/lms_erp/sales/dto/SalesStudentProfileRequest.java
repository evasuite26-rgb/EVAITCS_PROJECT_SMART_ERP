package com.lms_erp.sales.dto;

import com.lms_erp.person.dto.PersonAddressDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class SalesStudentProfileRequest {

    @NotBlank(message = "Sales email is required.")
    @Email(message = "Please enter a valid sales email.")
    @Size(max = 150, message = "Sales email cannot exceed 150 characters.")
    private String salesEmail;

    @NotBlank(message = "Sales phone is required.")
    private String salesPhone;

    @Size(
            max = 255,
            message = "LinkedIn URL cannot exceed 255 characters."
    )
    private String salesLinkedinUrl;

    @Valid
    @NotNull(message = "Current address is required.")
    private PersonAddressDto currentAddress;
}