
package com.lms_erp.sales.scheduler;

import com.lms_erp.sales.service.SalesAssignmentLifecycleService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Added by Shweta - 2026-10-24
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "sales.lifecycle.scheduler.enabled",
        havingValue = "true"
)
public class SalesAssignmentLifecycleScheduler {

    private final SalesAssignmentLifecycleService lifecycleService;

    @Scheduled(
            cron = "${sales.lifecycle.scheduler.cron:0 0 * * * *}",
            zone = "UTC"
    )
    public void processLifecycleDeadlines() {

        log.info("Sales lifecycle scheduler started");

        try {
            lifecycleService.processDueAssignments();

            log.info("Sales lifecycle scheduler completed");

        } catch (Exception exception) {

            log.error(
                    "Sales lifecycle scheduler failed. "
                            + "Due assignments will be retried on next run.",
                    exception
            );
        }
    }
}
