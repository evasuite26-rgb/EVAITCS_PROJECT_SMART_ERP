package com.lms_erp.candidatecoordinator.repository;

import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorAssignment;
import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorAssignment.AssignmentStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CandidateCoordinatorAssignmentRepository
        extends JpaRepository<CandidateCoordinatorAssignment, Long> {

    Optional<CandidateCoordinatorAssignment>
    findFirstByCandidatePersonIdAndAssignmentStatusOrderByAssignedAtDesc(
            Long candidatePersonId,
            AssignmentStatus assignmentStatus
    );

    // Added by Shweta - 2026-11-27
    // Finds either a scheduled or active assignment for a candidate.
    Optional<CandidateCoordinatorAssignment>
    findFirstByCandidatePersonIdAndAssignmentStatusInOrderByAssignedAtDesc(
            Long candidatePersonId,
            Collection<AssignmentStatus> statuses
    );

    @EntityGraph(attributePaths = {"candidate", "coordinator", "studentBatch"})
    List<CandidateCoordinatorAssignment>
    findByCandidatePersonIdAndAssignmentStatusIn(
            Long candidatePersonId,
            Collection<AssignmentStatus> statuses
    );

    // Added by Shweta - 2026-12-02
    // Any assignment record for this exact enrollment prevents the daily
    // allocator from recreating ownership after a manual end/reassignment.
    boolean existsByStudentBatchStudentBatchId(Long studentBatchId);

    @EntityGraph(attributePaths = {"candidate", "coordinator", "assignedBy", "studentBatch", "studentBatch.batch"})
    Optional<CandidateCoordinatorAssignment>
    findTopByStudentBatchStudentBatchIdOrderByAssignmentIdDesc(Long studentBatchId);

    // Persistent round-robin cursor: the last batch-linked assignment is
    // the source of truth, so restarts never reset the sequence.
    @EntityGraph(attributePaths = {"coordinator"})
    Optional<CandidateCoordinatorAssignment>
    findTopByStudentBatchIsNotNullOrderByAssignmentIdDesc();

    boolean existsByCandidatePersonIdAndAssignmentStatus(
            Long candidatePersonId,
            AssignmentStatus assignmentStatus
    );

    @EntityGraph(attributePaths = {
            "candidate",
            "coordinator",
            "assignedBy",
            "studentBatch",
            "studentBatch.batch"
    })
    List<CandidateCoordinatorAssignment>
    findByCoordinatorPersonIdAndAssignmentStatusOrderByAssignedAtDesc(
            Long coordinatorPersonId,
            AssignmentStatus assignmentStatus
    );

    @EntityGraph(attributePaths = {
            "candidate",
            "coordinator",
            "assignedBy",
            "studentBatch",
            "studentBatch.batch"
    })
    List<CandidateCoordinatorAssignment>
    findByAssignmentStatusOrderByAssignedAtDesc(
            AssignmentStatus assignmentStatus
    );

    // Added by Shweta - 2026-11-27
    // Lock scheduled assignments while activating them.
    // This prevents duplicate activation/notifications across instances.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {
            "candidate",
            "coordinator",
            "assignedBy",
            "studentBatch",
            "studentBatch.batch",
            "studentBatch.applicationStage",
            "studentBatch.studentApplication",
            "studentBatch.studentApplication.applicationStage"
    })
    @Query("""
        SELECT a
        FROM CandidateCoordinatorAssignment a
        WHERE a.assignmentStatus = :status
        ORDER BY a.assignedAt ASC, a.assignmentId ASC
        """)
    List<CandidateCoordinatorAssignment> findScheduledAssignmentsForUpdate(
            @Param("status") AssignmentStatus status
    );

    // Added by Shweta - 2026-11-27
    // Fetch and lock only the logged-in coordinator's scheduled assignments.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {
            "candidate",
            "coordinator",
            "assignedBy",
            "studentBatch",
            "studentBatch.batch",
            "studentBatch.applicationStage",
            "studentBatch.studentApplication",
            "studentBatch.studentApplication.applicationStage"
    })
    @Query("""
        SELECT a
        FROM CandidateCoordinatorAssignment a
        WHERE a.coordinator.personId = :coordinatorPersonId
          AND a.assignmentStatus = :status
        ORDER BY a.assignedAt ASC, a.assignmentId ASC
        """)
    List<CandidateCoordinatorAssignment>
    findScheduledAssignmentsForCoordinatorForUpdate(
            @Param("coordinatorPersonId") Long coordinatorPersonId,
            @Param("status") AssignmentStatus status
    );
}