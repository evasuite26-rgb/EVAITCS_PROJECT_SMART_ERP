package com.lms_erp.student.controller;

import com.lms_erp.student.dto.ContractResponseDto;
import com.lms_erp.student.entity.Contract;
import com.lms_erp.student.service.ContractService;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.lms_erp.person.dto.DocumentFileResponse;
import org.springframework.core.io.Resource;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/admin/contracts")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminContractController {

    private final ContractService contractService;
    private final UserRepository userRepository;


    // =====================================================
    // UPLOAD CONTRACT
    // =====================================================

    @PostMapping
    public ResponseEntity<ContractResponseDto> uploadContract(

            @RequestParam("batchId")
            Long batchId,

            @RequestParam("file")
            MultipartFile file,

            Authentication authentication
    ) {

        String username = authentication.getName();

        User user =
                userRepository
                        .findByUsername(username)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Logged-in user not found."
                                )
                        );


        if (user.getPerson() == null ||
                user.getPerson().getPersonId() == null) {

            throw new RuntimeException(
                    "Person is not associated with logged-in user."
            );
        }


        Long uploadedByPersonId =
                user.getPerson().getPersonId();


        ContractResponseDto response =
                contractService.uploadContract(
                        batchId,
                        file,
                        uploadedByPersonId
                );


        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }


    // =====================================================
    // GET ALL ACTIVE CONTRACTS
    // =====================================================

    @GetMapping
    public ResponseEntity<List<ContractResponseDto>>
    getAllContracts() {

        return ResponseEntity.ok(
                contractService.getAllContracts()
        );
    }


    // =====================================================
    // GET CONTRACTS BY BATCH
    // =====================================================

    @GetMapping("/batch/{batchId}")
    public ResponseEntity<List<ContractResponseDto>>
    getContractsByBatch(
            @PathVariable Long batchId
    ) {

        return ResponseEntity.ok(
                contractService.getContractsByBatch(batchId)
        );
    }
    // Added by Shweta - 2026-11-04
    @GetMapping("/{contractId}/file")
    public ResponseEntity<Resource> viewContract(
            @PathVariable Long contractId
    ) {
        DocumentFileResponse fileResponse =
                contractService.getContractFile(contractId);

        MediaType mediaType = MediaType.APPLICATION_PDF;

        if (fileResponse.getContentType() != null
                && !fileResponse.getContentType().isBlank()) {

            mediaType = MediaType.parseMediaType(
                    fileResponse.getContentType()
            );
        }

        ContentDisposition contentDisposition =
                ContentDisposition.inline()
                        .filename(
                                fileResponse.getFileName(),
                                StandardCharsets.UTF_8
                        )
                        .build();

        ResponseEntity.BodyBuilder response = ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        contentDisposition.toString()
                );

        if (fileResponse.getFileSize() != null) {
            response.contentLength(fileResponse.getFileSize());
        }

        return response.body(fileResponse.getResource());
    }
}