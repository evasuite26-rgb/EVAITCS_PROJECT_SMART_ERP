
package com.lms_erp.student.dto;

import com.lms_erp.student.entity.PolicyVersion;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class PolicyVersionResponse {

    private Long policyVersionId;
    private String policyCode;
    private String title;
    private Integer versionNumber;
    private String version;
    private String content;
    private String contentSha256;
    private LocalDateTime effectiveAt;
    private LocalDateTime publishedAt;
    private boolean reviewed;

    public static PolicyVersionResponse from(
            PolicyVersion policy,
            boolean reviewed
    ) {
        return PolicyVersionResponse.builder()
                .policyVersionId(policy.getPolicyVersionId())
                .policyCode(policy.getPolicyCode().name())
                .title(policy.getTitle())
                .versionNumber(policy.getVersionNumber())
                .version("v" + policy.getVersionNumber())
                .content(policy.getContent())
                .contentSha256(policy.getContentSha256())
                .effectiveAt(policy.getEffectiveAt())
                .publishedAt(policy.getPublishedAt())
                .reviewed(reviewed)
                .build();
    }
}
