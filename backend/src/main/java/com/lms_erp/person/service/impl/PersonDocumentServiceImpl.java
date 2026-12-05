package com.lms_erp.person.service.impl;

import com.lms_erp.person.dto.DocumentFileResponse;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonDocument;
import com.lms_erp.person.repository.PersonDocumentRepository;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.person.service.PersonDocumentService;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;
import com.lms_erp.common.storage.FileStorageService;

import org.springframework.core.io.InputStreamResource;
import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.stream.Collectors;

@Service("personDocumentService")
@RequiredArgsConstructor
@Slf4j
public class PersonDocumentServiceImpl
        implements PersonDocumentService {

    private final PersonRepository personRepository;
    private final PersonDocumentRepository personDocumentRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    // =====================================================
    // ADD DOCUMENT
    // =====================================================
    // Added by Shweta - 2026-11-04
    @Override
    public PersonDocumentDto addDocument(
            Long personId,
            PersonDocumentDto dto,
            MultipartFile file) {

        Person person = personRepository.findById(personId)
                .orElseThrow(() ->
                        new RuntimeException("Person not found"));

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Document file is required");
        }

        String storageKey = fileStorageService.upload(
                file,
                "person-documents/" + personId
        );

        try {
            PersonDocument document = new PersonDocument();

            document.setPerson(person);
            document.setDocumentType(dto.getDocumentType());
            document.setFileName(file.getOriginalFilename());
            document.setContentType(file.getContentType());
            document.setFileSize(file.getSize());

            // Store file in S3. MySQL stores only metadata and storage key.
            document.setStorageKey(storageKey);

            PersonDocument savedDocument =
                    personDocumentRepository.save(document);

            return mapToDto(savedDocument);

        } catch (RuntimeException ex) {

            // Clean up uploaded S3 object if database save fails.
            try {
                fileStorageService.delete(storageKey);
            } catch (RuntimeException cleanupException) {
                ex.addSuppressed(cleanupException);
                log.error(
                        "Failed to clean up S3 object after document save failure. Key: {}",
                        storageKey,
                        cleanupException
                );
            }

            throw ex;
        }
    }
    // =====================================================
    // GET DOCUMENTS
    // =====================================================

    @Override
    public List<PersonDocumentDto> getDocumentsByPersonId(
            Long personId) {

        return personDocumentRepository
                .findByPersonPersonId(personId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    // =====================================================
    // UPDATE DOCUMENT
    // =====================================================
    // Added by Shweta - 2026-11-04
    @Override
    public PersonDocumentDto updateDocument(
            Long documentId,
            PersonDocumentDto dto,
            MultipartFile file) {

        PersonDocument document =
                personDocumentRepository.findById(documentId)
                        .orElseThrow(() ->
                                new RuntimeException("Document not found"));

        if (dto.getDocumentType() != null
                && !dto.getDocumentType().isBlank()) {

            document.setDocumentType(dto.getDocumentType().trim());
        }

        if (file == null || file.isEmpty()) {
            return mapToDto(personDocumentRepository.save(document));
        }

        Long personId = document.getPerson().getPersonId();

        String newStorageKey = fileStorageService.upload(
                file,
                "person-documents/" + personId
        );

        String oldStorageKey = document.getStorageKey();

        PersonDocument savedDocument;

        try {
            document.setStorageKey(newStorageKey);
            document.setFileName(file.getOriginalFilename());
            document.setContentType(file.getContentType());
            document.setFileSize(file.getSize());


            savedDocument = personDocumentRepository.save(document);

        } catch (RuntimeException ex) {

            // New upload is not referenced by the database.
            try {
                fileStorageService.delete(newStorageKey);
            } catch (RuntimeException cleanupException) {
                ex.addSuppressed(cleanupException);
                log.error(
                        "Failed to clean up new S3 object after document update failure. Key: {}",
                        newStorageKey,
                        cleanupException
                );
            }

            throw ex;
        }

        // Delete previous S3 object only after the new DB reference is saved.
        if (oldStorageKey != null
                && !oldStorageKey.isBlank()
                && !oldStorageKey.equals(newStorageKey)) {

            try {
                fileStorageService.delete(oldStorageKey);
            } catch (RuntimeException cleanupException) {
                // DB now points to the new valid object.
                // Old object can be cleaned up through an orphan cleanup process.
                log.error(
                        "Old S3 document object could not be deleted. Key: {}",
                        oldStorageKey,
                        cleanupException
                );
            }
        }

        return mapToDto(savedDocument);
    }
    // =====================================================
    // DELETE DOCUMENT
    // =====================================================
    // Added by Shweta - 2026-11-04
    @Override
    public void deleteDocument(Long documentId) {

        PersonDocument document =
                personDocumentRepository.findById(documentId)
                        .orElseThrow(() ->
                                new RuntimeException("Document not found"));

        String storageKey = document.getStorageKey();

        // Remove DB reference first. If S3 cleanup fails,
        // the document record will not point to a missing object.
        personDocumentRepository.delete(document);

        if (storageKey != null && !storageKey.isBlank()) {
            try {
                fileStorageService.delete(storageKey);
            } catch (RuntimeException cleanupException) {
                // Database deletion is already complete.
                // Log for later orphan-object cleanup.
                log.error(
                        "Document deleted from database but S3 object cleanup failed. Key: {}",
                        storageKey,
                        cleanupException
                );
            }
        }
    }
    // =====================================================
    // MAP TO DTO
    // =====================================================
    private PersonDocumentDto mapToDto(
            PersonDocument document) {

        PersonDocumentDto dto =
                new PersonDocumentDto();

        dto.setPersonDocumentId(
                document.getPersonDocumentId()
        );

        dto.setDocumentType(
                document.getDocumentType()
        );


        dto.setFileName(
                document.getFileName()
        );

        dto.setContentType(
                document.getContentType()
        );

        dto.setFileSize(
                document.getFileSize()
        );

        return dto;
    }
    // Added by Shweta - 2026-11-04
    @Override
    public DocumentFileResponse getDocumentFile(Long documentId) {

        PersonDocument document =
                personDocumentRepository.findById(documentId)
                        .orElseThrow(() ->
                                new RuntimeException("Document not found"));

        if (document.getStorageKey() == null
                || document.getStorageKey().isBlank()) {
            throw new RuntimeException(
                    "Document file is not available in storage."
            );
        }

        return new DocumentFileResponse(
                new InputStreamResource(
                        fileStorageService.download(
                                document.getStorageKey()
                        )
                ),
                document.getFileName(),
                document.getContentType(),
                document.getFileSize()
        );
    }
    // =====================================================
// CHECK PERSON OWNER
// =====================================================

    @Override
    public boolean isOwner(Long personId) {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            return false;
        }

        String username =
                authentication.getName();

        User user =
                userRepository
                        .findByUsername(username)
                        .orElse(null);

        if (user == null ||
                user.getPerson() == null) {

            return false;
        }

        return user.getPerson()
                .getPersonId()
                .equals(personId);
    }


// =====================================================
// CHECK DOCUMENT OWNER
// =====================================================

    @Override
    public boolean isDocumentOwner(Long documentId) {

        PersonDocument document =
                personDocumentRepository
                        .findById(documentId)
                        .orElse(null);

        if (document == null ||
                document.getPerson() == null) {

            return false;
        }

        return isOwner(
                document.getPerson()
                        .getPersonId()
        );
    }
}