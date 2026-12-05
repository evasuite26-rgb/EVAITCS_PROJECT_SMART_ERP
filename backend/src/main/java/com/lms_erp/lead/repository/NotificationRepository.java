package com.lms_erp.lead.repository;

import com.lms_erp.lead.entity.LeadNotification;
import com.lms_erp.lead.enums.NotificationType;
import jakarta.transaction.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository
        extends JpaRepository<LeadNotification, Long> {

    // Delete the creator-facing temporary credential notification once the
    // matching employee account changes its initial password.
    long deleteByEntityTypeAndEntityId(String entityType, Long entityId);

    boolean existsByEntityTypeAndEntityId(String entityType, Long entityId);

    List<LeadNotification> findByEntityTypeAndEntityIdAndNotificationType(
            String entityType,
            Long entityId,
            NotificationType notificationType
    );

    // Student-side LEAD login: own (non-employee) notifications, including credential notices.
    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :personId
          AND n.employee IS NULL
        ORDER BY n.createdAt DESC
        """)
    Page<LeadNotification> findLeadAccountNotifications(
            @Param("personId") Long personId,
            Pageable pageable
    );

    // =====================================================
    // EMPLOYEE NOTIFICATIONS - NORMAL
    // =====================================================

    List<LeadNotification>
    findByRecipientPersonIdOrderByCreatedAtDesc(
            Long employeePersonId
    );


    // =====================================================
    // EMPLOYEE NOTIFICATIONS - PAGINATED
    // =====================================================

    Page<LeadNotification>
    findByRecipientPersonIdOrderByCreatedAtDesc(
            Long employeePersonId,
            Pageable pageable
    );

    List<LeadNotification>
    findByRecipientPersonIdAndIsReadFalseOrderByCreatedAtDesc(
            Long employeePersonId
    );

    long countByRecipientPersonIdAndIsReadFalse(
            Long employeePersonId
    );

    List<LeadNotification>
    findByLead_PersonIdAndNotificationTypeAndIsReadFalse(
            Long personId,
            NotificationType notificationType
    );
    boolean existsByFollowup_FollowupIdAndNotificationType(
            Long followupId,
            NotificationType notificationType
    );

    List<LeadNotification>
    findByEmployee_PersonIdAndStudent_PersonIdAndNotificationType(
            Long employeePersonId,
            Long studentPersonId,
            NotificationType notificationType
    );
    long deleteByBatch_BatchIdAndNotificationType(
            Long batchId,
            NotificationType notificationType
    );

    // Remove the onboarding document reminder once this employee completes the checklist.
    long deleteByEmployee_PersonIdAndTitleAndNotificationType(
            Long employeePersonId,
            String title,
            NotificationType notificationType
    );

    // Remove document reminders regardless of legacy notification_type or title casing.
    // Native SQL is intentional here so the receiver column is matched directly.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.transaction.annotation.Transactional
    @Query(value = "DELETE FROM notifications " +
            "WHERE recipient_person_id = :personId " +
            "AND LOWER(TRIM(title)) = LOWER(TRIM(:title))", nativeQuery = true)
    int deleteDocumentReminderForEmployee(
            @Param("personId") Long employeePersonId,
            @Param("title") String title
    );

    // =====================================================
    // ACTIVE STUDENT NOTIFICATIONS
    // APPLICATION / TECHNICAL / MEETING RULES ONLY
    // =====================================================


    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :studentPersonId
          AND n.employee IS NULL
          AND (n.title IS NULL OR n.title <> 'Upload Required Documents')
          AND (
                n.entityType = 'EMPLOYEE_CREDENTIALS'
                OR n.notificationType NOT IN (
                    com.lms_erp.lead.enums.NotificationType.APPLICATION_SUBMITTED,
                    com.lms_erp.lead.enums.NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                    com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED,
                    com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                )
                OR (
                    n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                    AND n.createdAt >= :reminderCutoff
                )
                OR (
                    n.notificationType IN (
                        com.lms_erp.lead.enums.NotificationType.APPLICATION_SUBMITTED,
                        com.lms_erp.lead.enums.NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                        com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                    )
                    AND (
                        n.isRead = false
                        OR n.createdAt >= :normalCutoff
                    )
                )
          )
        ORDER BY n.createdAt DESC
        """)
    List<LeadNotification> findActiveStudentNotifications(
            @Param("studentPersonId") Long studentPersonId,
            @Param("normalCutoff") LocalDateTime normalCutoff,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );

    @Query(
            value = """
            SELECT n
            FROM LeadNotification n
            WHERE n.recipientPersonId = :studentPersonId
              AND n.employee IS NULL
              AND (n.title IS NULL OR n.title <> 'Upload Required Documents')
              AND (
                    n.entityType = 'EMPLOYEE_CREDENTIALS'
                    OR n.notificationType NOT IN (
                        com.lms_erp.lead.enums.NotificationType.APPLICATION_SUBMITTED,
                        com.lms_erp.lead.enums.NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                        com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED,
                        com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                    )
                    OR (
                        n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                        AND n.createdAt >= :reminderCutoff
                    )
                    OR (
                        n.notificationType IN (
                            com.lms_erp.lead.enums.NotificationType.APPLICATION_SUBMITTED,
                            com.lms_erp.lead.enums.NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                            com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                        )
                        AND (
                            n.isRead = false
                            OR n.createdAt >= :normalCutoff
                        )
                    )
              )
            ORDER BY n.createdAt DESC
            """,
            countQuery = """
            SELECT COUNT(n)
            FROM LeadNotification n
            WHERE n.recipientPersonId = :studentPersonId
              AND n.employee IS NULL
              AND (n.title IS NULL OR n.title <> 'Upload Required Documents')
              AND (
                    n.entityType = 'EMPLOYEE_CREDENTIALS'
                    OR n.notificationType NOT IN (
                        com.lms_erp.lead.enums.NotificationType.APPLICATION_SUBMITTED,
                        com.lms_erp.lead.enums.NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                        com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED,
                        com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                    )
                    OR (
                        n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                        AND n.createdAt >= :reminderCutoff
                    )
                    OR (
                        n.notificationType IN (
                            com.lms_erp.lead.enums.NotificationType.APPLICATION_SUBMITTED,
                            com.lms_erp.lead.enums.NotificationType.TECHNICAL_ASSESSMENT_COMPLETED,
                            com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                        )
                        AND (
                            n.isRead = false
                            OR n.createdAt >= :normalCutoff
                        )
                    )
              )
            """
    )
    Page<LeadNotification> findActiveStudentNotifications(
            @Param("studentPersonId") Long studentPersonId,
            @Param("normalCutoff") LocalDateTime normalCutoff,
            @Param("reminderCutoff") LocalDateTime reminderCutoff,
            Pageable pageable
    );
    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :employeePersonId
          AND n.notificationType IN (
                com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED,
                com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
          )
          AND (
                (
                    n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                    AND n.createdAt >= :reminderCutoff
                )

                OR

                (
                    n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                    AND (
                        n.isRead = false
                        OR n.createdAt >= :normalCutoff
                    )
                )
          )
        ORDER BY n.createdAt DESC
        """)
    List<LeadNotification> findActiveTrainerNotifications(
            @Param("employeePersonId") Long employeePersonId,
            @Param("normalCutoff") LocalDateTime normalCutoff,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );

    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :employeePersonId
          AND n.notificationType IN (
                com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED,
                com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
          )
          AND (
                (
                    n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                    AND n.createdAt >= :reminderCutoff
                )

                OR

                (
                    n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                    AND (
                        n.isRead = false
                        OR n.createdAt >= :normalCutoff
                    )
                )
          )
        """)
    Page<LeadNotification> findActiveTrainerNotifications(
            @Param("employeePersonId") Long employeePersonId,
            @Param("normalCutoff") LocalDateTime normalCutoff,
            @Param("reminderCutoff") LocalDateTime reminderCutoff,
            Pageable pageable
    );
// =====================================================
    // TRAINER UNREAD NOTIFICATIONS
    // =====================================================

    List<LeadNotification>
    findByRecipientPersonIdAndNotificationTypeInAndIsReadFalseOrderByCreatedAtDesc(
            Long employeePersonId,
            List<NotificationType> notificationTypes
    );


    // =====================================================
    // TRAINER UNREAD NOTIFICATION COUNT
    // =====================================================

    long countByRecipientPersonIdAndNotificationTypeInAndIsReadFalse(
            Long employeePersonId,
            List<NotificationType> notificationTypes
    );


    // =====================================================
    // ACTIVE UNREAD STUDENT NOTIFICATIONS
    // REMINDER EXPIRES AFTER 24 HOURS
    // =====================================================

    // Added by Shweta - 29 September 2026
    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :studentPersonId
          AND n.employee IS NULL
          AND (n.title IS NULL OR n.title <> 'Upload Required Documents')
          AND n.isRead = false
          AND (
                n.entityType = 'EMPLOYEE_CREDENTIALS'
                OR n.notificationType <> com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                OR n.createdAt >= :reminderCutoff
          )
        ORDER BY n.createdAt DESC
        """)
    List<LeadNotification> findActiveUnreadStudentNotifications(
            @Param("studentPersonId") Long studentPersonId,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );


    // =====================================================
    // ACTIVE UNREAD EMPLOYEE NOTIFICATIONS
    // REMINDER EXPIRES AFTER 24 HOURS
    // =====================================================

    // Added by Shweta - 29 September 2026
    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :employeePersonId
          AND n.isRead = false
          AND (
                n.notificationType <> com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                OR n.createdAt >= :reminderCutoff
          )
        ORDER BY n.createdAt DESC
        """)
    List<LeadNotification> findActiveUnreadEmployeeNotifications(
            @Param("employeePersonId") Long employeePersonId,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );


    // =====================================================
    // ACTIVE UNREAD TRAINER NOTIFICATIONS
    // =====================================================

    // Added by Shweta - 29 September 2026
    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :employeePersonId
          AND n.notificationType IN (
                com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED,
                com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
          )
          AND n.isRead = false
          AND (
                n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                OR (
                    n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                    AND n.createdAt >= :reminderCutoff
                )
          )
        ORDER BY n.createdAt DESC
        """)
    List<LeadNotification> findActiveUnreadTrainerNotifications(
            @Param("employeePersonId") Long employeePersonId,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );


    // =====================================================
    // ACTIVE UNREAD STUDENT NOTIFICATION COUNT
    // =====================================================

    // Added by Shweta - 29 September 2026
    @Query("""
        SELECT COUNT(n)
        FROM LeadNotification n
        WHERE n.recipientPersonId = :studentPersonId
          AND n.employee IS NULL
          AND (n.title IS NULL OR n.title <> 'Upload Required Documents')
          AND n.isRead = false
          AND (
                n.entityType = 'EMPLOYEE_CREDENTIALS'
                OR n.notificationType <> com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                OR n.createdAt >= :reminderCutoff
          )
        """)
    long countActiveUnreadStudentNotifications(
            @Param("studentPersonId") Long studentPersonId,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );


    // =====================================================
    // ACTIVE UNREAD EMPLOYEE NOTIFICATION COUNT
    // =====================================================


    @Query("""
        SELECT COUNT(n)
        FROM LeadNotification n
        WHERE n.recipientPersonId = :employeePersonId
          AND n.isRead = false
          AND (
                n.notificationType <> com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                OR n.createdAt >= :reminderCutoff
          )
        """)
    long countActiveUnreadEmployeeNotifications(
            @Param("employeePersonId") Long employeePersonId,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );


    // =====================================================
    // ACTIVE UNREAD TRAINER NOTIFICATION COUNT
    // =====================================================

    @Query("""
        SELECT COUNT(n)
        FROM LeadNotification n
        WHERE n.recipientPersonId = :employeePersonId
          AND n.notificationType IN (
                com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED,
                com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
          )
          AND n.isRead = false
          AND (
                n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                OR (
                    n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
                    AND n.createdAt >= :reminderCutoff
                )
          )
        """)
    long countActiveUnreadTrainerNotifications(
            @Param("employeePersonId") Long employeePersonId,
            @Param("reminderCutoff") LocalDateTime reminderCutoff
    );

    @Modifying(
            clearAutomatically = true,
            flushAutomatically = true
    )
    @Query("""
        DELETE FROM LeadNotification n
        WHERE n.batch.batchId = :batchId
          AND n.notificationType = :notificationType
          AND n.message LIKE CONCAT('%', :weekMessage, '%')
        """)
    int deleteAssessmentRequiredNotificationForBatchWeek(
            @Param("batchId") Long batchId,
            @Param("notificationType") NotificationType notificationType,
            @Param("weekMessage") String weekMessage
    );

//    added by shweta for sales

    // Added by Shweta - Sales notification routing and duplicate prevention

    List<LeadNotification>
    findByRecipientPersonIdAndNotificationTypeInOrderByCreatedAtDesc(
            Long employeePersonId,
            Collection<NotificationType> notificationTypes
    );


    boolean existsByNotificationTypeAndInterviewId(
            NotificationType notificationType,
            Long interviewId
    );



    @Modifying
    @Query("""
        UPDATE LeadNotification n
        SET n.isRead = true
        WHERE n.recipientPersonId = :studentPersonId
          AND n.notificationType IN :types
          AND n.isRead = false
        """)
    int markSalesProfileNotificationsRead(
            @Param("studentPersonId") Long studentPersonId,
            @Param("types") Collection<NotificationType> types
    );

    // Added by Shweta - Remove Sales interview reminder when interview ends
    long deleteByInterviewIdAndNotificationType(
            Long interviewId,
            NotificationType notificationType
    );
    boolean existsByEmployee_PersonIdAndNotificationTypeAndCreatedAtGreaterThanEqual(
            Long employeePersonId,
            NotificationType notificationType,
            LocalDateTime createdAt
    );

    // Added by Shweta - Find a slot-release notification for a specific Team Lead
    Optional<LeadNotification>
    findByEmployee_PersonIdAndSalesSlotHoldIdAndNotificationType(
            Long employeePersonId,
            Long salesSlotHoldId,
            NotificationType notificationType
    );

    // Added by Shweta - Remove slot-release notifications when the hold is released
    long deleteBySalesSlotHoldIdAndNotificationType(
            Long salesSlotHoldId,
            NotificationType notificationType
    );

    // Added by Shweta - Remove application and meeting notifications after enrollment - 2026-10-23
    @Modifying(
            flushAutomatically = true,
            clearAutomatically = true
    )
    @Transactional
    @Query("""
    DELETE FROM LeadNotification n
    WHERE n.student.personId = :studentPersonId
      AND n.employee IS NOT NULL
      AND n.notificationType IN :notificationTypes
""")
    int deleteEmployeeApplicationNotifications(
            @Param("studentPersonId") Long studentPersonId,
            @Param("notificationTypes")
            Collection<NotificationType> notificationTypes
    );

    // Added by Shweta
    @Modifying
    @org.springframework.transaction.annotation.Transactional
    @Query("""
    DELETE FROM LeadNotification n
    WHERE n.notificationType =
        com.lms_erp.lead.enums.NotificationType.CANDIDATE_ENROLLED_COUNSELLOR
      AND n.createdAt < :cutoff
""")
    int deleteExpiredEnrollmentNotifications(
            @Param("cutoff") LocalDateTime cutoff
    );

    // Added by Shweta - 2026-10-24
// Idempotent lifecycle notification creation.
    boolean existsBySalesStudentAssignmentIdAndEmployee_PersonIdAndNotificationType(
            Long salesStudentAssignmentId,
            Long employeePersonId,
            NotificationType notificationType
    );

    // Added by Shweta - 2026-10-24
// Remove resolved Admin lifecycle notifications for this assignment only.
    @Modifying(flushAutomatically = true)
    @org.springframework.transaction.annotation.Transactional
    @Query("""
    DELETE FROM LeadNotification n
    WHERE n.salesStudentAssignmentId = :assignmentId
      AND n.notificationType IN :types
      AND n.employee IS NOT NULL
    """)
    int deleteResolvedSalesLifecycleNotifications(
            @Param("assignmentId") Long assignmentId,
            @Param("types") Collection<NotificationType> types
    );



    // Employee/Admin views must not expose credentials intended for the original Student login.
    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :personId
          AND (n.entityType IS NULL OR n.entityType <> 'EMPLOYEE_CREDENTIALS')
        ORDER BY n.createdAt DESC
        """)
    List<LeadNotification> findNonCredentialNotifications(
            @Param("personId") Long personId
    );

    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :personId
          AND (n.entityType IS NULL OR n.entityType <> 'EMPLOYEE_CREDENTIALS')
        ORDER BY n.createdAt DESC
        """)
    Page<LeadNotification> findNonCredentialNotifications(
            @Param("personId") Long personId,
            Pageable pageable
    );

    @Query("""
        SELECT n
        FROM LeadNotification n
        WHERE n.recipientPersonId = :personId
          AND n.isRead = false
          AND (n.entityType IS NULL OR n.entityType <> 'EMPLOYEE_CREDENTIALS')
        ORDER BY n.createdAt DESC
        """)
    List<LeadNotification> findUnreadNonCredentialNotifications(
            @Param("personId") Long personId
    );

    @Query("""
        SELECT COUNT(n)
        FROM LeadNotification n
        WHERE n.recipientPersonId = :personId
          AND n.isRead = false
          AND (n.entityType IS NULL OR n.entityType <> 'EMPLOYEE_CREDENTIALS')
        """)
    long countUnreadNonCredentialNotifications(
            @Param("personId") Long personId
    );

    List<LeadNotification> findByEntityType(String entityType);

    // Added by Shweta - 2026-11-23
// Prevent duplicate batch handover notifications for the same Admin.
    boolean existsByBatch_BatchIdAndEmployee_PersonIdAndNotificationType(
            Long batchId,
            Long employeePersonId,
            NotificationType notificationType
    );

    // Added by Shweta - 2026-11-23
// Remove all Admin notifications after the batch is handed over.
    @Modifying(
            clearAutomatically = true,
            flushAutomatically = true
    )
    @Query("""
    DELETE FROM LeadNotification n
    WHERE n.batch.batchId = :batchId
      AND n.notificationType = :notificationType
    """)
    int deleteBatchSalesHandoverNotifications(
            @Param("batchId") Long batchId,
            @Param("notificationType") NotificationType notificationType
    );

    // Added by Srishti Nigam - 26 Nov 2026 - Remove the Admin's "Employee Conversion Request"
    // (meeting scheduling) notification once the employee conversion is completed.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
        DELETE FROM LeadNotification n
        WHERE n.notificationType = :notificationType
          AND LOWER(TRIM(n.title)) = LOWER(TRIM(:title))
          AND (n.entityId = :studentPersonId
               OR n.student.personId = :studentPersonId)
        """)
    int deleteEmployeeConversionRequestNotifications(
            @Param("studentPersonId") Long studentPersonId,
            @Param("title") String title,
            @Param("notificationType") NotificationType notificationType
    );

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.transaction.annotation.Transactional
    @Query("""
        DELETE FROM LeadNotification n
        WHERE n.student.personId = :studentPersonId
          AND n.recipientPersonId = :employeePersonId
          AND n.employee IS NOT NULL
          AND (
                (n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                 AND n.title = 'Meeting Scheduled')
                OR n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
          )
        """)
    int deleteScreeningMeetingNotificationsForEmployee(
            @Param("studentPersonId") Long studentPersonId,
            @Param("employeePersonId") Long employeePersonId
    );

    // Same as above for every employee (Admin + Team Leads + counsellor + ITA).
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.transaction.annotation.Transactional
    @Query("""
        DELETE FROM LeadNotification n
        WHERE n.student.personId = :studentPersonId
          AND n.employee IS NOT NULL
          AND (
                (n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_SCHEDULED
                 AND n.title = 'Meeting Scheduled')
                OR n.notificationType = com.lms_erp.lead.enums.NotificationType.MEETING_REMINDER
          )
        """)
    int deleteScreeningMeetingNotificationsForStudent(
            @Param("studentPersonId") Long studentPersonId
    );

    // Lead-stage notices of a candidate that has now been enrolled.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.transaction.annotation.Transactional
    @Query("""
        DELETE FROM LeadNotification n
        WHERE n.lead.personId = :leadPersonId
          AND n.employee IS NOT NULL
          AND n.notificationType IN :notificationTypes
        """)
    int deleteLeadStageNotifications(
            @Param("leadPersonId") Long leadPersonId,
            @Param("notificationTypes") Collection<NotificationType> notificationTypes
    );
}