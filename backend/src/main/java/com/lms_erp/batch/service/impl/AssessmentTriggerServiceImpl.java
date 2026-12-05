package com.lms_erp.batch.service.impl;

import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.entity.BatchAssessmentTrigger;
import com.lms_erp.batch.repository.BatchAssessmentTriggerRepository;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.batch.service.AssessmentTriggerService;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.batch.entity.AssessmentCounselorReassignment;
import com.lms_erp.batch.service.AssessmentCounselorReassignmentService;
import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.lead.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import com.lms_erp.batch.enums.BatchAssessmentTriggerStatus;
@Service
@RequiredArgsConstructor
@Transactional
public class AssessmentTriggerServiceImpl
        implements AssessmentTriggerService {

    private final BatchRepository batchRepository;

    private final BatchAssessmentTriggerRepository
            batchAssessmentTriggerRepository;

    private final NotificationRepository notificationRepository;

    // Leave exception: reassignment per assessment trigger.
    private final AssessmentCounselorReassignmentService reassignmentService;

    private final EmployeeRepository employeeRepository;


    /*
     * ============================================================
     * ASSESSMENT WEEKS
     * ============================================================
     *
     * Week 1 -> Assessment 1
     * Week 3 -> Assessment 2
     * Week 5 -> Assessment 3
     * Week 7 -> Assessment 4
     * Week 8 -> Assessment 5
     *
     * Batch can start on ANY day.
     *
     * There is NO Monday restriction.
     * There is NO Wednesday restriction.
     */
    private static final Set<Integer> ASSESSMENT_WEEKS =
            Set.of(3, 5, 7, 9, 11, 12);


    // ============================================================
    // MAIN SCHEDULER METHOD
    // ============================================================

    @Override
    public void processAssessmentTriggers() {

        System.out.println(
                "========== ASSESSMENT TRIGGER STARTED =========="
        );

        LocalDate today = UtcDateTime.now().toLocalDate();

        System.out.println(
                "Today = " + today
        );

        List<Batch> batches =
                batchRepository.findAll();

        System.out.println(
                "Total batches = " + batches.size()
        );

        for (Batch batch : batches) {

            System.out.println(
                    "Checking Batch = "
                            + batch.getBatchId()
                            + " | Batch Code = "
                            + batch.getBatchCode()
                            + " | Start Date = "
                            + batch.getStartDate()
            );

            processBatch(
                    batch,
                    today
            );
        }

        System.out.println(
                "========== ASSESSMENT TRIGGER FINISHED =========="
        );
    }


    // ============================================================
    // PROCESS INDIVIDUAL BATCH
    // ============================================================

    private void processBatch(
            Batch batch,
            LocalDate today
    ) {

        /*
         * Batch must have a start date.
         */
        if (batch.getStartDate() == null) {

            System.out.println(
                    "SKIP: Batch "
                            + batch.getBatchId()
                            + " has no start date"
            );

            return;
        }


        LocalDate startDate =
                batch.getStartDate();


        /*
         * Do not process before batch starts.
         */
        if (today.isBefore(startDate)) {

            System.out.println(
                    "SKIP: Batch "
                            + batch.getBatchId()
                            + " has not started yet"
            );

            return;
        }


        /*
         * Calculate current batch week.
         *
         * Start date itself = Week 1.
         *
         * Example:
         *
         * Start Date = 30-Sep
         *
         * 30-Sep to 06-Oct = Week 1
         * 07-Oct to 13-Oct = Week 2
         * 14-Oct to 20-Oct = Week 3
         */
        long daysBetween =
                ChronoUnit.DAYS.between(
                        startDate,
                        today
                );


        int currentWeek =
                (int) (daysBetween / 7) + 1;


        System.out.println(
                "Batch "
                        + batch.getBatchId()
                        + " | Start Date = "
                        + startDate
                        + " | Today = "
                        + today
                        + " | Current Week = "
                        + currentWeek
        );


        /*
         * Process every configured assessment week that has already
         * started. This provides catch-up behavior if the batch was
         * created late, the scheduler missed Wednesday, or the service
         * was unavailable on the expected day.
         *
         * For the current assessment week, retain the Wednesday rule:
         * do not notify early, but do allow notification on Wednesday
         * and every day after it. Older assessment weeks are overdue
         * and must not be silently skipped.
         */
        for (Integer assessmentWeek : ASSESSMENT_WEEKS.stream()
                .filter(week -> week <= currentWeek)
                .sorted()
                .toList()) {

            // Week 11/12 scheduling requests must be generated on Wednesday,
            // matching the existing Counsellor workflow. If a Wednesday is
            // missed, the overdue request is picked up on the next Wednesday.
            if ((assessmentWeek == 11 || assessmentWeek == 12)
                    && today.getDayOfWeek() != DayOfWeek.WEDNESDAY) {
                continue;
            }

            if (assessmentWeek == currentWeek
                    && today.getDayOfWeek().getValue()
                    < DayOfWeek.WEDNESDAY.getValue()) {

                System.out.println(
                        "WAIT: Assessment notification is not due yet"
                                + " | Batch = " + batch.getBatchId()
                                + " | Week = " + assessmentWeek
                                + " | Today = " + today.getDayOfWeek()
                );
                continue;
            }

            System.out.println(
                    ">>> ASSESSMENT TRIGGER ELIGIBLE <<<"
                            + " | Batch = " + batch.getBatchId()
                            + " | Assessment Week = " + assessmentWeek
                            + " | Current Week = " + currentWeek
                            + " | Catch-up = " + (assessmentWeek < currentWeek)
            );

            createTriggerIfRequired(
                    batch,
                    assessmentWeek,
                    today
            );
        }

    }

    // ============================================================
    // CREATE / PROCESS ASSESSMENT TRIGGER
    // ============================================================

    private void createTriggerIfRequired(
            Batch batch,
            int assessmentWeek,
            LocalDate triggerDate
    ) {

        /*
         * Check whether a trigger already exists
         * for this batch + assessment week.
         */
        boolean alreadyExists =
                batchAssessmentTriggerRepository
                        .existsByBatch_BatchIdAndAssessmentWeek(
                                batch.getBatchId(),
                                assessmentWeek
                        );


        // ========================================================
        // EXISTING TRIGGER
        // ========================================================

        if (alreadyExists) {

            System.out.println(
                    "TRIGGER ALREADY EXISTS"
                            + " | Batch = "
                            + batch.getBatchId()
                            + " | Week = "
                            + assessmentWeek
            );


            BatchAssessmentTrigger existingTrigger =
                    batchAssessmentTriggerRepository
                            .findByBatch_BatchIdAndAssessmentWeek(
                                    batch.getBatchId(),
                                    assessmentWeek
                            )
                            .orElse(null);


            if (existingTrigger == null) {

                System.out.println(
                        "ERROR: Trigger exists check returned true "
                                + "but trigger could not be loaded"
                                + " | Batch = "
                                + batch.getBatchId()
                                + " | Week = "
                                + assessmentWeek
                );

                return;
            }


            /*
             * Already notified -> nothing more to do.
             */
            if (existingTrigger.getStatus()
                    == BatchAssessmentTriggerStatus.NOTIFIED) {

                System.out.println(
                        "SKIP: Assessment notification already sent"
                                + " | Batch = "
                                + batch.getBatchId()
                                + " | Week = "
                                + assessmentWeek
                );

                return;
            }


            /*
             * Trigger exists but is still PENDING.
             *
             * This can happen if the batch did not have
             * a counsellor when the trigger was first created.
             *
             * Retry notification now.
             */
            Employee counsellor =
                    batch.getCounsellor();


            if (counsellor == null) {

                System.out.println(
                        "WAITING: Batch "
                                + batch.getBatchId()
                                + " has no assigned counsellor"
                );

                return;
            }


            /*
             * Leave exception: if the First Counsellor has approved leave
             * during the scheduling period, raise an Admin reassignment
             * request instead. Trigger stays PENDING until Admin assigns.
             */
            if (reassignmentService.holdIfCounsellorOnLeave(
                    existingTrigger, counsellor)) {
                return;
            }

            /*
             * Send the pending assessment notification
             * to the COUNSELLOR.
             */
            createNotification(
                    counsellor,
                    batch,
                    assessmentWeek
            );

            // The original class trainer must also receive an automatic
            // assessment reminder for the historical batch.
            if (batch.getTrainer() != null) {
                createTrainerNotification(
                        batch.getTrainer(), batch, assessmentWeek
                );
            }


            /*
             * Mark trigger as notified.
             */
            existingTrigger.setStatus(
                    BatchAssessmentTriggerStatus.NOTIFIED
            );

            existingTrigger.setNotifiedAt(
                    UtcDateTime.now()
            );


            batchAssessmentTriggerRepository.save(
                    existingTrigger
            );


            System.out.println(
                    "PENDING TRIGGER NOTIFIED"
                            + " | Batch = "
                            + batch.getBatchId()
                            + " | Week = "
                            + assessmentWeek
                            + " | Counsellor Person ID = "
                            + counsellor.getPersonId()
            );

            return;
        }


        // ========================================================
        // CREATE NEW TRIGGER
        // ========================================================

        BatchAssessmentTrigger trigger =
                new BatchAssessmentTrigger();


        trigger.setBatch(
                batch
        );

        trigger.setAssessmentWeek(
                assessmentWeek
        );

        trigger.setTriggerDate(
                triggerDate
        );

        trigger.setStatus(
                BatchAssessmentTriggerStatus.PENDING
        );

        BatchAssessmentTrigger savedTrigger =
                batchAssessmentTriggerRepository.save(
                        trigger
                );


        System.out.println(
                "NEW ASSESSMENT TRIGGER CREATED"
                        + " | Batch = "
                        + batch.getBatchId()
                        + " | Week = "
                        + assessmentWeek
        );


        // ========================================================
        // GET COUNSELLOR
        // ========================================================

        /*
         * IMPORTANT:
         *
         * Assessment scheduling notification goes
         * to the COUNSELLOR.
         *
         * We intentionally DO NOT use:
         *
         *     batch.getTrainer()
         *
         * here.
         *
         * The trainer/external trainer will be selected/used
         * later during assessment meeting scheduling.
         */
        Employee counsellor =
                batch.getCounsellor();


        /*
         * No counsellor assigned yet.
         *
         * Keep trigger PENDING.
         *
         * Scheduler will retry on its next execution.
         */
        if (counsellor == null) {

            System.out.println(
                    "WAITING FOR COUNSELLOR"
                            + " | Batch = "
                            + batch.getBatchId()
                            + " | Week = "
                            + assessmentWeek
            );

            return;
        }


        // ========================================================
        // LEAVE EXCEPTION
        // First Counsellor on approved leave -> Admin reassigns this
        // trigger. Trigger stays PENDING; no counsellor notification.
        // ========================================================

        if (reassignmentService.holdIfCounsellorOnLeave(
                savedTrigger, counsellor)) {
            return;
        }

        // ========================================================
        // SEND NOTIFICATION TO COUNSELLOR
        // ========================================================

        createNotification(
                counsellor,
                batch,
                assessmentWeek
        );

        // Notify the original class trainer independently of the
        // counsellor's external-trainer scheduling request.
        if (batch.getTrainer() != null) {
            createTrainerNotification(batch.getTrainer(), batch, assessmentWeek);
        }

        // ========================================================
        // MARK TRIGGER AS NOTIFIED
        // ========================================================

        savedTrigger.setStatus(
                BatchAssessmentTriggerStatus.NOTIFIED
        );

        savedTrigger.setNotifiedAt(
                UtcDateTime.now()
        );


        batchAssessmentTriggerRepository.save(
                savedTrigger
        );


        System.out.println(
                "ASSESSMENT NOTIFICATION SENT"
                        + " | Batch = "
                        + batch.getBatchId()
                        + " | Week = "
                        + assessmentWeek
                        + " | Counsellor Person ID = "
                        + counsellor.getPersonId()
        );
    }


    // ============================================================
    // ADMIN ASSIGNED A REPLACEMENT COUNSELLOR (this trigger only)
    // ============================================================

    @Override
    public void assignReassignedCounsellor(
            Long reassignmentId,
            Long replacementPersonId
    ) {

        // Validates (pending, eligible, not already assigned), locks the
        // row and records the history (original, replacement, admin, UTC).
        AssessmentCounselorReassignment reassignment =
                reassignmentService.assign(
                        reassignmentId,
                        replacementPersonId
                );

        BatchAssessmentTrigger trigger =
                batchAssessmentTriggerRepository
                        .findById(reassignment.getTriggerId())
                        .orElseThrow(() -> new IllegalStateException(
                                "Assessment trigger not found"));

        Employee replacement =
                employeeRepository
                        .findById(replacementPersonId)
                        .orElseThrow(() -> new IllegalStateException(
                                "Replacement counsellor not found"));

        Batch batch = trigger.getBatch();

        // Same Assessment Required notification the First Counsellor
        // would have received.
        createNotification(
                replacement,
                batch,
                trigger.getAssessmentWeek()
        );

        // The class trainer reminder normally goes out together with the
        // counsellor notification, so it is sent now.
        if (batch.getTrainer() != null) {
            createTrainerNotification(
                    batch.getTrainer(), batch, trigger.getAssessmentWeek()
            );
        }

        trigger.setStatus(BatchAssessmentTriggerStatus.NOTIFIED);
        trigger.setNotifiedAt(UtcDateTime.now());
        batchAssessmentTriggerRepository.save(trigger);
    }


    // ============================================================
    // NOTIFY ORIGINAL CLASS TRAINER
    // ============================================================
    private void createTrainerNotification(
            Employee trainer, Batch batch, int assessmentWeek
    ) {
        if (trainer == null) return;

        LeadNotification notification = new LeadNotification();
        notification.setEmployee(trainer);
        notification.setBatch(batch);
        notification.setTitle("Week " + assessmentWeek + " Assessment Required");
        notification.setMessage(
                "Batch " + batch.getBatchCode() + " - " + batch.getBatchName()
                        + " requires your Class Trainer assessment for Week "
                        + assessmentWeek
                        + ((assessmentWeek == 11 || assessmentWeek == 12)
                        ? ". Please conduct the assessment on Saturday or Sunday."
                        : ".")
        );
        notification.setNotificationType(NotificationType.ASSESSMENT_REQUIRED);
        notification.setIsRead(false);
        notification.setCreatedAt(UtcDateTime.now());
        notificationRepository.save(notification);
    }

    // ============================================================
    // CREATE NOTIFICATION
    // ============================================================

    private void createNotification(
            Employee counsellor,
            Batch batch,
            int assessmentWeek
    ) {

        if (counsellor == null) {

            System.out.println(
                    "NOTIFICATION SKIPPED: Counsellor is null"
            );

            return;
        }


        LeadNotification notification =
                new LeadNotification();


        /*
         * ========================================================
         * NOTIFICATION RECIPIENT
         * ========================================================
         *
         * COUNSELLOR receives the notification.
         *
         * employee_person_id will therefore contain
         * the counsellor's personId.
         */
        notification.setEmployee(
                counsellor
        );


        /*
         * Attach batch to notification.
         */
        notification.setBatch(
                batch
        );


        notification.setTitle(
                "Assessment Required"
        );


        notification.setMessage(
                "Batch "
                        + batch.getBatchCode()
                        + " - "
                        + batch.getBatchName()
                        + " has reached Week "
                        + assessmentWeek
                        + ". Week "
                        + assessmentWeek
                        + " Assessment needs to be scheduled."
                        + ((assessmentWeek == 11 || assessmentWeek == 12)
                        ? " Please schedule the External Trainer meeting on Wednesday for an assessment on Saturday or Sunday."
                        : "")
        );


        notification.setNotificationType(
                NotificationType.ASSESSMENT_REQUIRED
        );


        notification.setIsRead(
                false
        );


        notification.setCreatedAt(
                UtcDateTime.now()
        );


        /*
         * Save notification.
         */
        notificationRepository.save(
                notification
        );


        System.out.println(
                "================================================"
        );

        System.out.println(
                "ASSESSMENT NOTIFICATION CREATED"
        );

        System.out.println(
                "Batch ID = "
                        + batch.getBatchId()
        );

        System.out.println(
                "Batch Code = "
                        + batch.getBatchCode()
        );

        System.out.println(
                "Assessment Week = "
                        + assessmentWeek
        );

        System.out.println(
                "COUNSELLOR Person ID = "
                        + counsellor.getPersonId()
        );

        System.out.println(
                "Notification Type = "
                        + NotificationType.ASSESSMENT_REQUIRED
        );

        System.out.println(
                "================================================"
        );
    }
}