
package com.lms_erp.candidatecoordinator.repository;

import com.lms_erp.candidatecoordinator.entity.CandidateCoordinatorCallLog;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandidateCoordinatorCallLogRepository
        extends JpaRepository<CandidateCoordinatorCallLog, Long> {

    @EntityGraph(attributePaths = {
            "task",
            "task.assignment",
            "task.assignment.candidate",
            "calledBy"
    })
    List<CandidateCoordinatorCallLog>
    findTop100ByTaskAssignmentCoordinatorPersonIdOrderByCalledAtDesc(
            Long coordinatorPersonId
    );

    List<CandidateCoordinatorCallLog>
    findByTaskTaskIdOrderByCalledAtDesc(Long taskId);

    long countByTaskTaskId(Long taskId);
}
