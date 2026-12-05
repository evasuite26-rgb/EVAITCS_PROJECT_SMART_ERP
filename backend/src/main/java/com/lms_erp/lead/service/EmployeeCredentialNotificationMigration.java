package com.lms_erp.lead.service;

import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * One-time, idempotent cleanup.
 *
 * Employee login credentials are no longer delivered through notifications:
 * the Admin sets the password and shares the credentials manually. Any
 * EMPLOYEE_CREDENTIALS notices created by the earlier implementation (which
 * hold a reversibly-encrypted temporary password) are removed so that no
 * employee password material remains in the notification table.
 *
 * Only notifications with entityType = EMPLOYEE_CREDENTIALS are touched.
 */
@Component
@RequiredArgsConstructor
public class EmployeeCredentialNotificationMigration implements ApplicationRunner {

    private final NotificationRepository notificationRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<LeadNotification> legacy =
                notificationRepository.findByEntityType("EMPLOYEE_CREDENTIALS");

        if (!legacy.isEmpty()) {
            notificationRepository.deleteAll(legacy);
        }
    }
}
