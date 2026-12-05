package com.lms_erp.batch.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Audit trail of every student batch transfer. Rows are only ever inserted.
 */
@Entity
@Table(
        name = "student_batch_transfer_history",
        indexes = {
                @Index(name = "idx_sbt_student", columnList = "student_person_id"),
                @Index(name = "idx_sbt_prev_batch", columnList = "previous_batch_id"),
                @Index(name = "idx_sbt_new_batch", columnList = "new_batch_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchTransferHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "transfer_id")
    private Long transferId;

    @Column(name = "student_batch_id", nullable = false)
    private Long studentBatchId;

    @Column(name = "student_person_id", nullable = false)
    private Long studentPersonId;

    @Column(name = "previous_batch_id", nullable = false)
    private Long previousBatchId;

    @Column(name = "new_batch_id", nullable = false)
    private Long newBatchId;

    @Column(name = "transferred_at", nullable = false)
    private LocalDateTime transferredAt;

    @Column(name = "transferred_by_person_id", nullable = false)
    private Long transferredByPersonId;

    @Column(name = "reason", length = 500)
    private String reason;
}
