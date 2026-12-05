package com.lms_erp.batch.repository;

import com.lms_erp.batch.entity.TrainerBatchSchedule;
import com.lms_erp.batch.enums.TrainerBatchScheduleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TrainerBatchScheduleRepository
        extends JpaRepository<TrainerBatchSchedule, Long> {

    List<TrainerBatchSchedule> findByTrainerPersonId(Long personId);

    List<TrainerBatchSchedule> findByTrainerPersonIdAndStatus(
            Long personId,
            TrainerBatchScheduleStatus status
    );

    Optional<TrainerBatchSchedule> findByScheduleIdAndStatus(
            Long scheduleId,
            TrainerBatchScheduleStatus status
    );

    boolean existsByTrainerPersonIdAndStatus(
            Long personId,
            TrainerBatchScheduleStatus status
    );
}