
package com.lms_erp.sales.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

// Added by Shweta - Sales contact-only update
@Getter
@Setter
public class SalesStudentContactRequest {

    @NotBlank(message = "Sales email is required.")
    @Size(max = 150, message = "Sales email cannot exceed 150 characters.")
    @jakarta.validation.constraints.Email(message = "Enter a valid sales email.")
    private String salesEmail;

    @NotBlank(message = "Sales phone is required.")
    @Pattern(
            regexp = "^\\d{3}-\\d{3}-\\d{4}$",
            message = "Sales phone must be in XXX-XXX-XXXX format."
    )
    private String salesPhone;
}
