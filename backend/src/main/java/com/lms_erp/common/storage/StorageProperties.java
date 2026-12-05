package com.lms_erp.common.storage;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "app.storage")
public class StorageProperties {

    private String provider = "s3";

    private String bucket;

    private String region = "ap-south-1";

    private String endpoint;

    private boolean pathStyleAccess = false;
}