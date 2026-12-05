package com.lms_erp.common.storage;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.UUID;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

@Service
@RequiredArgsConstructor
public class S3StorageService implements FileStorageService {

    private final ObjectProvider<S3Client> s3ClientProvider;
    private final StorageProperties properties;

    private S3Client getClient() {
        if (!StringUtils.hasText(properties.getBucket())) {
            throw new StorageException(
                    "AWS S3 bucket is not configured. "
                            + "Set AWS_S3_BUCKET before uploading files."
            );
        }

        return s3ClientProvider.getObject();
    }

    @Override
    public String upload(MultipartFile file, String folder) {

        if (file == null || file.isEmpty()) {
            throw new StorageException("Uploaded file is empty.");
        }

        validateFolder(folder);

        String extension = getSafeExtension(
                file.getOriginalFilename()
        );

        String storageKey =
                folder.replaceAll("/+$", "")
                        + "/"
                        + UUID.randomUUID()
                        + extension;

        String contentType =
                StringUtils.hasText(file.getContentType())
                        ? file.getContentType()
                        : "application/octet-stream";

        try (InputStream inputStream = file.getInputStream()) {

            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(properties.getBucket())
                    .key(storageKey)
                    .contentType(contentType)
                    .contentLength(file.getSize())
                    .build();

            getClient().putObject(
                    request,
                    RequestBody.fromInputStream(
                            inputStream,
                            file.getSize()
                    )
            );

            return storageKey;

        } catch (IOException | S3Exception ex) {
            throw new StorageException(
                    "Unable to upload file to S3 storage.",
                    ex
            );
        }
    }

    @Override
    public InputStream download(String storageKey) {

        validateStorageKey(storageKey);

        try {
            return getClient().getObject(
                    GetObjectRequest.builder()
                            .bucket(properties.getBucket())
                            .key(storageKey)
                            .build()
            );

        } catch (S3Exception ex) {
            throw new StorageException(
                    "Unable to download file from S3 storage.",
                    ex
            );
        }
    }

    @Override
    public void delete(String storageKey) {

        if (!StringUtils.hasText(storageKey)) {
            return;
        }

        validateStorageKey(storageKey);

        try {
            getClient().deleteObject(
                    DeleteObjectRequest.builder()
                            .bucket(properties.getBucket())
                            .key(storageKey)
                            .build()
            );

        } catch (S3Exception ex) {
            throw new StorageException(
                    "Unable to delete file from S3 storage.",
                    ex
            );
        }
    }

    @Override
    public boolean exists(String storageKey) {

        if (!StringUtils.hasText(storageKey)) {
            return false;
        }

        validateStorageKey(storageKey);

        try {
            getClient().headObject(
                    HeadObjectRequest.builder()
                            .bucket(properties.getBucket())
                            .key(storageKey)
                            .build()
            );

            return true;

        } catch (S3Exception ex) {

            if (ex.statusCode() == 404) {
                return false;
            }

            throw new StorageException(
                    "Unable to verify file in S3 storage.",
                    ex
            );
        }
    }

    private void validateFolder(String folder) {

        if (!StringUtils.hasText(folder)
                || folder.startsWith("/")
                || folder.contains("..")
                || folder.contains("\\")
                || folder.contains("://")) {

            throw new StorageException("Invalid storage folder.");
        }
    }

    private void validateStorageKey(String storageKey) {

        if (!StringUtils.hasText(storageKey)
                || storageKey.startsWith("/")
                || storageKey.contains("..")
                || storageKey.contains("\\")
                || storageKey.contains("://")) {

            throw new StorageException("Invalid storage key.");
        }
    }

    private String getSafeExtension(String originalFilename) {

        if (!StringUtils.hasText(originalFilename)) {
            return "";
        }

        String filename = originalFilename.trim();
        int lastDot = filename.lastIndexOf('.');

        if (lastDot < 0 || lastDot == filename.length() - 1) {
            return "";
        }

        String extension = filename.substring(lastDot)
                .toLowerCase(Locale.ROOT);

        return extension.matches("\\.[a-z0-9]{1,10}")
                ? extension
                : "";
    }
    // Added by Shweta - 2026-11-04
    @Override
    public String upload(
            byte[] data,
            String originalFilename,
            String contentType,
            String folder
    ) {
        if (data == null || data.length == 0) {
            throw new StorageException("Uploaded file is empty.");
        }

        validateFolder(folder);

        String extension = getSafeExtension(originalFilename);

        String storageKey = folder.replaceAll("/+$", "")
                + "/"
                + UUID.randomUUID()
                + extension;

        String safeContentType = StringUtils.hasText(contentType)
                ? contentType
                : "application/octet-stream";

        try {
            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(properties.getBucket())
                    .key(storageKey)
                    .contentType(safeContentType)
                    .contentLength((long) data.length)
                    .build();

            getClient().putObject(request, RequestBody.fromBytes(data));

            return storageKey;

        } catch (software.amazon.awssdk.core.exception.SdkException ex) {
            throw new StorageException(
                    "Unable to upload file to S3 storage.",
                    ex
            );
        }
    }
}