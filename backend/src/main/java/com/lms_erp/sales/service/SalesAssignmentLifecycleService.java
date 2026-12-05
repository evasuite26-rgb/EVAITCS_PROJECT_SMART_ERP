
package com.lms_erp.sales.service;

import java.util.List;
import java.util.Map;

// Added by Shweta - 2026-10-24
public interface SalesAssignmentLifecycleService {

    void processDueAssignments();

    void expireAssignment(Long assignmentId);

    List<Map<String, Object>> getPendingReviews();

    List<Map<String, Object>> getCandidateHistory(
            Long studentPersonId
    );

    Map<String, Object> reassignCandidate(
            Long assignmentId,
            Long newSalesEmployeePersonId
    );

    Map<String, Object> markInactive(
            Long assignmentId
    );

    // Added by Shweta - 2026-10-24
    // Admin approval only. No Sales employee selection.
    Map<String, Object> restartCandidate(
            Long assignmentId
    );

    // Added by Shweta - 2026-10-24
    // Team Lead sees approved candidates.
    List<Map<String, Object>> getPendingRestarts();

    // Added by Shweta - 2026-10-24
    // Only Team Lead creates the new 150-day assignment.
    Map<String, Object> assignRestartCandidate(
            Long assignmentId,
            Long salesEmployeePersonId
    );
}
