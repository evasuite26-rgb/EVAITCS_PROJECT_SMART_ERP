
package com.lms_erp.candidatecoordinator.repository;

import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorAssignment;
import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorFollowupTask;
import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorFollowupTask.TaskStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.time.LocalDate;
import java.util.List;

public interface CandidateCoordinatorFollowupTaskRepository
        extends JpaRepository<CandidateCoordinatorFollowupTask, Long> {

    boolean existsByAssignmentAssignmentIdAndPhaseAndScheduledDate(
            Long assignmentId,
            CandidateCoordinatorFollowupTask.FollowupPhase phase,
            LocalDate scheduledDate
    );

    @EntityGraph(attributePaths = {
            "assignment",
            "assignment.candidate",
            "assignment.coordinator"
    })
    List<CandidateCoordinatorFollowupTask>
    findByAssignmentCoordinatorPersonIdAndTaskStatusAndScheduledDateBetweenOrderByScheduledDateAsc(
            Long coordinatorPersonId,
            TaskStatus taskStatus,
            LocalDate fromDate,
            LocalDate toDate
    );

    @EntityGraph(attributePaths = {
            "assignment",
            "assignment.candidate",
            "assignment.coordinator"
    })
    List<CandidateCoordinatorFollowupTask>
    findByAssignmentCoordinatorPersonIdAndTaskStatusOrderByScheduledDateAsc(
            Long coordinatorPersonId,
            TaskStatus taskStatus
    );

    @EntityGraph(attributePaths = {
            "assignment",
            "assignment.candidate",
            "assignment.coordinator"
    })
    List<CandidateCoordinatorFollowupTask>
    findByAssignmentAssignmentIdAndTaskStatusOrderByScheduledDateAsc(
            Long assignmentId,
            TaskStatus taskStatus
    );

    List<CandidateCoordinatorFollowupTask>
    findByAssignmentAssignmentIdAndTaskStatus(
            Long assignmentId,
            TaskStatus taskStatus
    );
    @Modifying
    @Query(value = """
    INSERT INTO candidate_coordinator_followup_tasks
        (assignment_id, phase, scheduled_date, task_status)
    VALUES
        (:assignmentId, :phase, :scheduledDate, 'PENDING')
    ON DUPLICATE KEY UPDATE task_id = task_id
    """, nativeQuery = true)
    int insertTaskIfAbsent(
            @Param("assignmentId") Long assignmentId,
            @Param("phase") String phase,
            @Param("scheduledDate") LocalDate scheduledDate
    );
    // Added by Shweta - 2026-11-26
    Optional<CandidateCoordinatorFollowupTask>
    findByAssignmentAssignmentIdAndPhaseAndScheduledDate(
            Long assignmentId,
            CandidateCoordinatorFollowupTask.FollowupPhase phase,
            LocalDate scheduledDate
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
    UPDATE CandidateCoordinatorFollowupTask t
       SET t.taskStatus = :escalated
     WHERE t.taskStatus = :pending
       AND t.scheduledDate < :today
       AND t.assignment.assignmentId IN (
            SELECT a.assignmentId
              FROM CandidateCoordinatorAssignment a
             WHERE a.assignmentStatus = :activeStatus
       )
    """)
    int escalateOverduePendingTasks(
            @Param("pending") TaskStatus pending,
            @Param("escalated") TaskStatus escalated,
            @Param("today") LocalDate today,
            @Param("activeStatus") CandidateCoordinatorAssignment.AssignmentStatus activeStatus
    );

}
