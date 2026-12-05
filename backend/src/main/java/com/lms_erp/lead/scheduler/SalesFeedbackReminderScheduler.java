package com.lms_erp.lead.scheduler;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.sales.entity.SalesInterview;
import com.lms_erp.sales.enums.SalesInterviewResult;
import com.lms_erp.sales.enums.SalesInterviewStatus;
import com.lms_erp.sales.repository.SalesInterviewRepository;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.repository.StudentApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import java.time.ZoneOffset;
import java.util.List;

@Component
@RequiredArgsConstructor
public class SalesFeedbackReminderScheduler {



    private final SalesInterviewRepository interviewRepository;
    private final EmployeeRepository employeeRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final NotificationService notificationService;

    // Added by Shweta - Check pending Sales feedback every minute
    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void sendPendingFeedbackReminders() {

        LocalDateTime cutoff = LocalDateTime.now(ZoneOffset.UTC)
                .minusHours(48);

        List<SalesInterview> overdueInterviews =
                interviewRepository
                        .findByStatusAndResultAndScheduledEndLessThanEqual(
                                SalesInterviewStatus.SCHEDULED,
                                "PENDING",
                                cutoff
                        );

        for (SalesInterview interview : overdueInterviews) {

            if (interview.getScheduledEnd() == null
                    || interview.getStudent() == null
                    || interview.getSalesPerson() == null) {
                continue;
            }

            Employee employee = employeeRepository
                    .findByPersonId(
                            interview.getSalesPerson().getPersonId()
                    )
                    .orElse(null);

            StudentApplication student =
                    studentApplicationRepository
                            .findByPersonPersonId(
                                    interview.getStudent().getPersonId()
                            )
                            .orElse(null);

            if (employee == null || student == null) {
                continue;
            }

            // Interview ended over 48 hours ago and is still awaiting feedback.
            interview.setStatus(SalesInterviewStatus.COMPLETED);
            interviewRepository.save(interview);

            notificationService.notifySalesFeedbackPending(
                    employee,
                    student,
                    interview
            );
        }
    }
}