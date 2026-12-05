package com.lms_erp.batch.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Request/response shapes for the student batch transfer feature. */
public final class BatchTransferDtos {

    private BatchTransferDtos() {
    }

    public record TransferRequest(Long targetBatchId, String reason) {
    }

    public record BatchInfo(
            Long batchId,
            String batchCode,
            String batchName,
            String programName,
            String schedule,
            LocalDate startDate,
            LocalDate endDate,
            Integer maxStudents,
            Integer currentStrength,
            Integer availableSeats,
            boolean full
    ) {
    }

    public record TransferOptionsResponse(
            Long studentPersonId,
            String studentName,
            String programName,
            BatchInfo currentBatch,
            List<BatchInfo> eligibleBatches
    ) {
    }

    public record TransferResponse(
            String message,
            Long studentPersonId,
            Long previousBatchId,
            Long newBatchId,
            LocalDateTime transferredAt
    ) {
    }

    public record TransferHistoryResponse(
            Long transferId,
            Long studentPersonId,
            String studentName,
            Long previousBatchId,
            String previousBatchName,
            Long newBatchId,
            String newBatchName,
            LocalDateTime transferredAt,
            Long transferredByPersonId,
            String transferredByName,
            String reason
    ) {
    }
}
