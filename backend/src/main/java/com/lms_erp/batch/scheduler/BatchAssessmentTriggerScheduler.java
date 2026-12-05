package com.lms_erp.batch.scheduler;

import com.lms_erp.batch.service.AssessmentTriggerService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class BatchAssessmentTriggerScheduler {

    private final AssessmentTriggerService assessmentTriggerService;

    /**
     * =====================================================
     * TESTING MODE
     * =====================================================
     *
     * Runs every minute so that the assessment trigger can
     * be tested immediately after creating a batch.
     *
     * IMPORTANT:
     * After testing, restore the production schedule below.
     */
    @Scheduled(cron = "0 * * * * *", zone = "UTC")
    public void processAssessmentTriggers() {

        System.out.println(
                "===== ASSESSMENT TRIGGER SCHEDULER RUNNING ====="
        );

        assessmentTriggerService.processAssessmentTriggers();
    }

    /**
     * =====================================================
     * PRODUCTION SCHEDULE - DISABLED FOR TESTING
     * =====================================================
     *
     * Original schedule: every day at 00:05 AM.
     *
     * Uncomment after testing and comment the testing
     * @Scheduled above.
     */
    // @Scheduled(cron = "0 5 0 * * *")
    // public void processAssessmentTriggersProduction() {
    //     assessmentTriggerService.processAssessmentTriggers();
    // }
}
