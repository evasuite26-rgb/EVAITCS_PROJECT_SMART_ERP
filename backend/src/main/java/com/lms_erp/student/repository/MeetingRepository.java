package com.lms_erp.student.repository;

import com.lms_erp.student.entity.Meeting;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.enums.MeetingType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface MeetingRepository extends JpaRepository<Meeting, Long> {

    boolean existsByParticipantPersonIdAndScheduledAtAndStatus(
            Long participantPersonId,
            LocalDateTime scheduledAt,
            MeetingStatus status
    );

    boolean existsByCounselorPersonIdAndScheduledAtAndStatus(
            Long counselorPersonId,
            LocalDateTime scheduledAt,
            MeetingStatus status
    );

    boolean existsByStudentPersonIdAndScheduledAtAndStatus(
            Long studentPersonId,
            LocalDateTime scheduledAt,
            MeetingStatus status
    );


    boolean existsByStudentPersonIdAndStatus(
            Long studentPersonId,
            MeetingStatus status
    );

    Optional<Meeting> findFirstByStudentPersonIdAndStatusOrderByScheduledAtAsc(
            Long studentPersonId,
            MeetingStatus status
    );

    @Query("""
        SELECT m
        FROM Meeting m
        WHERE
            m.studentPersonId = :personId
            OR m.counselorPersonId = :personId
            OR m.participantPersonId = :personId
        ORDER BY m.scheduledAt ASC
        """)
    List<Meeting> findMyMeetings(
            @Param("personId") Long personId
    );

    // Added by Srishti Nigam - 26 Nov 2026 - Team Lead can see every Final Review (Admin) meeting
    List<Meeting> findByMeetingTypeOrderByScheduledAtAsc(
            MeetingType meetingType
    );

    @Query("""
        SELECT m
        FROM Meeting m
        WHERE
            (
                m.studentPersonId = :personId
                OR m.counselorPersonId = :personId
                OR m.participantPersonId = :personId
            )
            AND m.status = :status
        ORDER BY m.scheduledAt ASC
        """)
    List<Meeting> findMyMeetingsByStatus(
            @Param("personId") Long personId,
            @Param("status") MeetingStatus status
    );

    Optional<Meeting> findFirstByStudentPersonIdAndMeetingTypeAndStatusOrderByScheduledAtDesc(
            Long studentPersonId,
            MeetingType meetingType,
            MeetingStatus status
    );

    boolean existsByStudentPersonIdAndMeetingTypeAndStatus(
            Long studentPersonId,
            MeetingType meetingType,
            MeetingStatus status
    );

    Optional<Meeting>
    findFirstByStudentPersonIdAndMeetingTypeOrderByScheduledAtDesc(
            Long studentPersonId,
            MeetingType meetingType
    );

    @Query("""
    SELECT CASE
        WHEN COUNT(m) > 0 THEN true
        ELSE false
    END
    FROM Meeting m
    WHERE m.studentPersonId = :studentPersonId
      AND m.batchId = :batchId
      AND m.assessmentWeek = :assessmentWeek
      AND m.status = :status
""")
    boolean existsByStudentPersonIdAndBatchIdAndAssessmentWeekAndStatus(
            @Param("studentPersonId") Long studentPersonId,
            @Param("batchId") Long batchId,
            @Param("assessmentWeek") Integer assessmentWeek,
            @Param("status") MeetingStatus status
    );

    @Query("""
        SELECT m
        FROM Meeting m
        WHERE m.status = :status
          AND m.meetingReminderSent = false
          AND m.scheduledAt > :from
          AND m.scheduledAt <= :to
        ORDER BY m.scheduledAt ASC
        """)
    List<Meeting> findMeetingsForReminder(
            @Param("status") MeetingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    @Modifying
    @Query("""
        UPDATE Meeting m
        SET m.meetingReminderSent = true
        WHERE m.meetingId = :meetingId
          AND m.meetingReminderSent = false
          AND m.status = :status
        """)
    int markMeetingReminderSent(
            @Param("meetingId") Long meetingId,
            @Param("status") MeetingStatus status
    );

    // =========================================================
// NEW ADDED BY SRISHTI
// Check whether an active assessment request already exists
// for the same student, batch and assessment week.
// =========================================================
    boolean existsByStudentPersonIdAndBatchIdAndAssessmentWeekAndStatusIn(
            Long studentPersonId,
            Long batchId,
            Integer assessmentWeek,
            List<MeetingStatus> statuses
    );
    List<Meeting> findByParticipantPersonIdAndMeetingTypeOrderByScheduledAtAsc(
            Long participantPersonId,
            MeetingType meetingType
    );

    List<Meeting> findByStudentPersonIdAndMeetingTypeOrderByScheduledAtAsc(
            Long studentPersonId,
            MeetingType meetingType
    );

    //NEWW
    long countByBatchIdAndAssessmentWeekAndMeetingType(
            Long batchId,
            Integer assessmentWeek,
            MeetingType meetingType
    );

    long countByBatchIdAndAssessmentWeekAndMeetingTypeAndStatus(
            Long batchId,
            Integer assessmentWeek,
            MeetingType meetingType,
            MeetingStatus status
    );
}