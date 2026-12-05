package com.lms_erp.common.storage;

import java.net.URI;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.util.StringUtils;

import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;

@Configuration
@EnableConfigurationProperties(StorageProperties.class)
public class StorageConfiguration {

    // Added by Shweta - 2026-11-04
    @Bean(destroyMethod = "close")
    @Lazy
    @ConditionalOnProperty(
            prefix = "app.storage",
            name = "provider",
            havingValue = "s3",
            matchIfMissing = true
    )
    public S3Client s3Client(StorageProperties properties) {

        var builder = S3Client.builder()
                .region(Region.of(properties.getRegion()))
                .credentialsProvider(
                        DefaultCredentialsProvider.create()
                )
                .httpClientBuilder(
                        UrlConnectionHttpClient.builder()
                );

        if (StringUtils.hasText(properties.getEndpoint())) {
            builder.endpointOverride(
                    URI.create(properties.getEndpoint())
            );
        }

        if (properties.isPathStyleAccess()) {
            builder.serviceConfiguration(
                    S3Configuration.builder()
                            .pathStyleAccessEnabled(true)
                            .build()
            );
        }

        return builder.build();
    }
}