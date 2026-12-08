
package com.lms_erp.student.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class CandidatePrivacyConsentRequest {

    private List<PolicyAcceptanceRequest> policyAcceptances;
}
