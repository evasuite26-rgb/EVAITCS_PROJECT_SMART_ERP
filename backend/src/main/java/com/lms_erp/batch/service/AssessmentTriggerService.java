package com.lms_erp.batch.service;

public interface AssessmentTriggerService {

    void processAssessmentTriggers();

    /**
     * Admin assigned a replacement counsellor for ONE assessment trigger
     * (First Counsellor on approved leave). Sends the normal Assessment
     * Required notification to the replacement and completes the trigger.
     */
    void assignReassignedCounsellor(
            Long reassignmentId,
            Long replacementPersonId
    );
}