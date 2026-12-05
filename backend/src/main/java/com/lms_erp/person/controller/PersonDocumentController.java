package com.lms_erp.person.controller;

import com.lms_erp.lead.repository.NotificationRepository;
import com.lms_erp.person.dto.DocumentFileResponse;
import com.lms_erp.person.dto.PersonDocumentDto;
import com.lms_erp.person.service.PersonDocumentService;
import org.springframework.http.ContentDisposition;
import java.nio.charset.StandardCharsets;

import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Set;
import java.util.Locale;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/person-documents")
@RequiredArgsConstructor
public class PersonDocumentController {

    private final PersonDocumentService personDocumentService;

    private final UserRepository userRepository;

    private final NotificationRepository notificationRepository;

    private static final String DOCUMENT_NOTIFICATION_TITLE = "Upload Required Documents";

    private String normalizeDocumentType(String value) {
        if (value == null) return "";
        String normalized = value.trim().toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        if (normalized.equals("EDUCATION") || normalized.equals("EDUCATIONAL_CERTIFICATE") || normalized.equals("DEGREE_CERTIFICATE")) return "EDUCATION_CERTIFICATE";
        if (normalized.equals("IDENTITY") || normalized.equals("ID_PROOF") || normalized.equals("AADHAAR") || normalized.equals("PASSPORT")) return "IDENTITY_PROOF";
        if (normalized.equals("OFFERLETTER")) return "OFFER_LETTER";
        if (normalized.equals("EXPERIENCE") || normalized.equals("EXPERIENCELETTER")) return "EXPERIENCE_LETTER";
        if (normalized.equals("PROFESSIONAL_CERTIFICATE_OTHER")) return "PROFESSIONAL_CERTIFICATE";
        return normalized;
    }

    private Long currentPersonId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new org.springframework.security.access.AccessDeniedException("Authentication required");
        }
        User user = userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new org.springframework.security.access.AccessDeniedException("User account not found"));
        if (user.getPerson() == null || user.getPerson().getPersonId() == null) {
            throw new org.springframework.security.access.AccessDeniedException("User is not linked to a person record");
        }
        return user.getPerson().getPersonId();
    }

    @GetMapping("/me")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('EMPLOYEE','EXTERNAL_TRAINER','TRAINER','PROJECT_COORDINATOR','TEAMLEAD','TEAMSALES','COUNSELLOR','COUNSELLOR_TEAM_LEAD','MANAGEMENT','INTERVIEW_COORDINATOR','CANDIDATE_COORDINATOR')")
    public ResponseEntity<List<PersonDocumentDto>> getMyDocuments() {
        return ResponseEntity.ok(personDocumentService.getDocumentsByPersonId(currentPersonId()));
    }

    /**
     * The document reminder should disappear only after the required checklist is complete.
     * Identity proof and education certificate are always required. The experience letter
     * alternative is satisfied by either Offer Letter or Experience Letter.
     */
    private boolean clearDocumentReminderIfComplete(Long personId) {
        List<PersonDocumentDto> docs = personDocumentService.getDocumentsByPersonId(personId);
        Set<String> uploadedTypes = docs.stream()
                .map(d -> normalizeDocumentType(d.getDocumentType()))
                .collect(java.util.stream.Collectors.toSet());

        boolean identityUploaded = uploadedTypes.contains("IDENTITY_PROOF");
        boolean educationUploaded = uploadedTypes.contains("EDUCATION_CERTIFICATE");
        boolean experienceSatisfied = uploadedTypes.contains("OFFER_LETTER")
                || uploadedTypes.contains("EXPERIENCE_LETTER");

        // Current checklist treats the one-of experience document rule as part of completion.
        boolean complete = identityUploaded && educationUploaded && experienceSatisfied;
        if (complete) {
            notificationRepository.deleteDocumentReminderForEmployee(
                    personId, DOCUMENT_NOTIFICATION_TITLE);
        }
        return complete;
    }

    @GetMapping("/me/requirements")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('EMPLOYEE','EXTERNAL_TRAINER','TRAINER','PROJECT_COORDINATOR','TEAMLEAD','TEAMSALES','COUNSELLOR','COUNSELLOR_TEAM_LEAD','MANAGEMENT','INTERVIEW_COORDINATOR','CANDIDATE_COORDINATOR')")
    public ResponseEntity<Map<String, Object>> getMyDocumentRequirements() {
        List<PersonDocumentDto> docs = personDocumentService.getDocumentsByPersonId(currentPersonId());
        Set<String> uploadedTypes = docs.stream()
                .map(d -> normalizeDocumentType(d.getDocumentType()))
                .collect(java.util.stream.Collectors.toSet());
        boolean checklistComplete = clearDocumentReminderIfComplete(currentPersonId());
        Map<String, Object> result = new HashMap<>();
        result.put("checklistComplete", checklistComplete);
        result.put("identityProofUploaded", uploadedTypes.contains("IDENTITY_PROOF"));
        result.put("educationCertificateUploaded", uploadedTypes.contains("EDUCATION_CERTIFICATE"));
        result.put("experienceDocumentSatisfied", uploadedTypes.contains("OFFER_LETTER") || uploadedTypes.contains("EXPERIENCE_LETTER"));
        result.put("experienceDocumentRule", "OFFER_LETTER_OR_EXPERIENCE_LETTER");
        result.put("otherProfessionalCertificatesOptional", true);
        return ResponseEntity.ok(result);
    }

    @PostMapping(value = "/me", consumes = "multipart/form-data")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('EMPLOYEE','EXTERNAL_TRAINER','TRAINER','PROJECT_COORDINATOR','TEAMLEAD','TEAMSALES','COUNSELLOR','COUNSELLOR_TEAM_LEAD','MANAGEMENT','INTERVIEW_COORDINATOR','CANDIDATE_COORDINATOR')")
    public ResponseEntity<PersonDocumentDto> addMyDocument(
            @RequestParam("documentType") String documentType,
            @RequestParam("file") MultipartFile file) {
        String normalizedType = normalizeDocumentType(documentType);
        Set<String> allowedTypes = Set.of("IDENTITY_PROOF", "EDUCATION_CERTIFICATE", "OFFER_LETTER", "EXPERIENCE_LETTER", "PROFESSIONAL_CERTIFICATE");
        if (!allowedTypes.contains(normalizedType)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Unsupported document type");
        }
        if (file == null || file.isEmpty()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Please choose a document file");
        }
        if (file.getSize() > 10L * 1024 * 1024) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.PAYLOAD_TOO_LARGE, "Maximum document size is 10 MB");
        }
        String contentType = file.getContentType();
        if (contentType == null || !(contentType.equalsIgnoreCase("application/pdf")
                || contentType.equalsIgnoreCase("image/png")
                || contentType.equalsIgnoreCase("image/jpeg"))) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Only PDF, PNG, and JPG/JPEG files are allowed");
        }
        PersonDocumentDto dto = new PersonDocumentDto();
        dto.setDocumentType(normalizedType);
        Long personId = currentPersonId();
        PersonDocumentDto saved = personDocumentService.addDocument(personId, dto, file);
        clearDocumentReminderIfComplete(personId);
        return ResponseEntity.ok(saved);
    }



    // =====================================================
    // ADD DOCUMENT
    // =====================================================

    @PostMapping(
            value = "/person/{personId}",
            consumes = "multipart/form-data"
    )

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNSELLOR','COUNSELLOR_TEAM_LEAD') or " +
            "(hasRole('STUDENT') and " +
            "@personDocumentService.isOwner(#personId))")

    public ResponseEntity<PersonDocumentDto> addDocument(

            @PathVariable Long personId,

            @RequestParam("documentType")
            String documentType,


            @RequestParam("file")
            MultipartFile file
    ) {

        PersonDocumentDto dto =
                new PersonDocumentDto();

        dto.setDocumentType(documentType);


        return ResponseEntity.ok(
                personDocumentService.addDocument(
                        personId,
                        dto,
                        file
                )
        );
    }

    // =====================================================
    // GET DOCUMENTS
    // =====================================================

    @GetMapping("/person/{personId}")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNSELLOR','COUNSELLOR_TEAM_LEAD') or " +
            "(hasRole('STUDENT') or hasRole('LEAD')) and " +
            "@personDocumentService.isOwner(#personId))")
    public ResponseEntity<List<PersonDocumentDto>> getDocuments(
            @PathVariable Long personId
    ) {

        return ResponseEntity.ok(
                personDocumentService
                        .getDocumentsByPersonId(personId)
        );
    }

    // =====================================================
    // UPDATE DOCUMENT
    // =====================================================
    @PutMapping(
            value = "/{documentId}",
            consumes = "multipart/form-data"
    )

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNSELLOR','COUNSELLOR_TEAM_LEAD') or " +
            "(hasRole('STUDENT') and " +
            "@personDocumentService.isDocumentOwner(#documentId))")
    public ResponseEntity<PersonDocumentDto> updateDocument(

            @PathVariable Long documentId,

            @RequestParam("documentType")
            String documentType,


            @RequestParam(
                    value = "file",
                    required = false
            )
            MultipartFile file
    ) {

        PersonDocumentDto dto =
                new PersonDocumentDto();

        dto.setDocumentType(documentType);

        return ResponseEntity.ok(
                personDocumentService.updateDocument(
                        documentId,
                        dto,
                        file
                )
        );
    }

    // =====================================================
    // DELETE DOCUMENT
    // =====================================================
    @DeleteMapping("/{documentId}")
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNSELLOR','COUNSELLOR_TEAM_LEAD') or " +
            "(hasRole('STUDENT') and " +
            "@personDocumentService.isDocumentOwner(#documentId))")
    public ResponseEntity<Void> deleteDocument(
            @PathVariable Long documentId
    ) {

        personDocumentService.deleteDocument(
                documentId
        );

        return ResponseEntity.noContent().build();
    }

    // =====================================================
    // VIEW DOCUMENT FROM DATABASE
    // =====================================================
    // Added by Shweta - 2026-11-04
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNSELLOR','COUNSELLOR_TEAM_LEAD') or " +
            "((hasRole('STUDENT') or hasRole('LEAD')) and " +
            "@personDocumentService.isDocumentOwner(#documentId))")
    @GetMapping("/{documentId}/file")
    public ResponseEntity<Resource> getDocumentFile(
            @PathVariable Long documentId
    ) {

        DocumentFileResponse fileResponse =
                personDocumentService.getDocumentFile(documentId);

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;

        if (fileResponse.getContentType() != null
                && !fileResponse.getContentType().isBlank()) {

            try {
                mediaType = MediaType.parseMediaType(
                        fileResponse.getContentType()
                );
            } catch (IllegalArgumentException ex) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }
        }

        String fileName = fileResponse.getFileName();

        if (fileName == null || fileName.isBlank()) {
            fileName = "document";
        }

        ContentDisposition contentDisposition =
                ContentDisposition.inline()
                        .filename(fileName, StandardCharsets.UTF_8)
                        .build();

        ResponseEntity.BodyBuilder response = ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        contentDisposition.toString()
                );

        if (fileResponse.getFileSize() != null
                && fileResponse.getFileSize() >= 0) {

            response.contentLength(fileResponse.getFileSize());
        }

        return response.body(fileResponse.getResource());
    }
}