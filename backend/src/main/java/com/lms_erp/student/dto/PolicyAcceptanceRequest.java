
package com.lms_erp.student.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PolicyAcceptanceRequest {

    private Long policyVersionId;

    private String contentSha256;
}
