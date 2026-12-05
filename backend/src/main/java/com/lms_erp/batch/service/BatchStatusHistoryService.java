
package com.lms_erp.batch.service;

import com.lms_erp.batch.entity.*;
import com.lms_erp.batch.repository.BatchStatusHistoryRepository;
import com.lms_erp.person.entity.Person;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

// Added by Shweta - 2026-10-30
@Service
@RequiredArgsConstructor
public class BatchStatusHistoryService {

    private final BatchStatusHistoryRepository historyRepository;

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordChange(
            Batch batch,
            BatchStatusMaster oldStatus,
            BatchStatusMaster newStatus,
            Person actor,
            String source,
            String remarks
    ) {
        if (newStatus == null || newStatus.getBatchStatusId() == null) {
            throw new IllegalArgumentException("New batch status is required.");
        }

        Long oldId = oldStatus == null
                ? null : oldStatus.getBatchStatusId();

        Long newId = newStatus.getBatchStatusId();

        if (Objects.equals(oldId, newId)) {
            return;
        }

        historyRepository.save(
                BatchStatusHistory.builder()
                        .batch(batch)
                        .oldStatus(oldStatus)
                        .newStatus(newStatus)
                        .changedByPerson(actor)
                        .changeSource(source)
                        .remarks(remarks)
                        .build()
        );
    }

    // Added by Shweta - 2026-10-30
    private void validateHistoryActor(
            Person actor,
            String source
    ) {
        if (source == null || source.isBlank()) {
            throw new IllegalArgumentException(
                    "History change source is required"
            );
        }

        if ("USER".equals(source) && actor == null) {
            throw new IllegalArgumentException(
                    "User-initiated change requires an actor"
            );
        }

        if ("SYSTEM".equals(source) && actor != null) {
            throw new IllegalArgumentException(
                    "System changes must not impersonate a user"
            );
        }
    }
}
