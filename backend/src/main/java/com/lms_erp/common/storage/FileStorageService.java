package com.lms_erp.common.storage;

import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;

public interface FileStorageService {

    String upload(MultipartFile file, String folder);

    // Added by Shweta - 2026-11-04
    String upload(
            byte[] data,
            String originalFilename,
            String contentType,
            String folder
    );

    InputStream download(String storageKey);

    void delete(String storageKey);

    boolean exists(String storageKey);
}