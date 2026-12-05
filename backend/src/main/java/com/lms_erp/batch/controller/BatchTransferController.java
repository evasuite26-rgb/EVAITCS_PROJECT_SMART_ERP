package com.lms_erp.batch.controller;

import com.lms_erp.batch.dto.BatchTransferDtos.*;
import com.lms_erp.batch.service.BatchTransferService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/batches")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class BatchTransferController {

    private final BatchTransferService batchTransferService;

    @GetMapping("/{batchId}/students/{personId}/transfer-options")
    public TransferOptionsResponse getTransferOptions(
            @PathVariable Long batchId,
            @PathVariable Long personId
    ) {
        return batchTransferService.getTransferOptions(batchId, personId);
    }

    @PostMapping("/{batchId}/students/{personId}/transfer")
    public TransferResponse transfer(
            @PathVariable Long batchId,
            @PathVariable Long personId,
            @RequestBody TransferRequest request
    ) {
        return batchTransferService.transfer(batchId, personId, request);
    }

    @GetMapping("/{batchId}/transfer-history")
    public List<TransferHistoryResponse> getBatchTransferHistory(@PathVariable Long batchId) {
        return batchTransferService.getBatchHistory(batchId);
    }

    @GetMapping("/students/{personId}/transfer-history")
    public List<TransferHistoryResponse> getStudentTransferHistory(@PathVariable Long personId) {
        return batchTransferService.getStudentHistory(personId);
    }
}
