
package com.lms_erp.student.service;

import com.lms_erp.person.entity.Person;
import com.lms_erp.student.entity.*;
import com.lms_erp.student.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

// Added by Shweta - 2026-10-30
@Service
@RequiredArgsConstructor
public class StudentStageHistoryService {

    private final StudentApplicationStageHistoryRepository
            applicationHistoryRepository;

    private final StudentBatchStageHistoryRepository
            studentBatchHistoryRepository;

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordApplicationChange(
            StudentApplication application,
            ApplicationStageMaster oldStage,
            ApplicationStageMaster newStage,
            Person actor,
            String source,
            String remarks
    ) {
        if (newStage == null || newStage.getApplicationStageId() == null) {
            throw new IllegalArgumentException("New application stage is required.");
        }

        Long oldId = oldStage == null
                ? null : oldStage.getApplicationStageId();

        Long newId = newStage.getApplicationStageId();

        if (Objects.equals(oldId, newId)) {
            return;
        }

        applicationHistoryRepository.save(
                StudentApplicationStageHistory.builder()
                        .studentApplication(application)
                        .oldStage(oldStage)
                        .newStage(newStage)
                        .changedByPerson(actor)
                        .changeSource(source)
                        .remarks(remarks)
                        .build()
        );
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordStudentBatchChange(
            StudentBatch studentBatch,
            ApplicationStageMaster oldStage,
            ApplicationStageMaster newStage,
            Person actor,
            String source,
            String remarks
    ) {
        if (newStage == null || newStage.getApplicationStageId() == null) {
            throw new IllegalArgumentException("New student-batch stage is required.");
        }

        Long oldId = oldStage == null
                ? null : oldStage.getApplicationStageId();

        Long newId = newStage.getApplicationStageId();

        if (Objects.equals(oldId, newId)) {
            return;
        }

        studentBatchHistoryRepository.save(
                StudentBatchStageHistory.builder()
                        .studentBatch(studentBatch)
                        .oldStage(oldStage)
                        .newStage(newStage)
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
