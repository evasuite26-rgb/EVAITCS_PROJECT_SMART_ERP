package com.lms_erp.lead.scheduler;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.student.entity.Meeting;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.enums.MeetingStatus;
import com.lms_erp.student.enums.MeetingType;
import com.lms_erp.student.repository.MeetingRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Component
@RequiredArgsConstructor
public class MeetingReminderScheduler {

    private static final int REMINDER_MINUTES = 15;

    private static final DateTimeFormatter DATE_TIME_FORMATTER =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    private final MeetingRepository meetingRepository;
    private final EmployeeRepository employeeRepository;
    private final StudentApplicationRepository studentApplicationRepository;
    private final NotificationService notificationService;

    @Scheduled(fixedRate = 30000)
    @Transactional
    public void processMeetingReminders() {

        LocalDateTime now = UtcDateTime.now();

        LocalDateTime from =
                now.plusMinutes(REMINDER_MINUTES - 1);

        LocalDateTime to =
                now.plusMinutes(REMINDER_MINUTES);

        List<Meeting> meetings =
                meetingRepository.findMeetingsForReminder(
                        MeetingStatus.SCHEDULED,
                        from,
                        to
                );

        for (Meeting meeting : meetings) {

            try {
                processMeetingReminder(meeting);
            } catch (Exception e) {
                System.err.println(
                        "Error processing meeting reminder. Meeting ID: "
                                + meeting.getMeetingId()
                );

                e.printStackTrace();
            }
        }
    }

    private void processMeetingReminder(
            Meeting meeting
    ) {

        if (meeting == null) {
            return;
        }

        if (meeting.getStatus() != MeetingStatus.SCHEDULED) {
            return;
        }

        if (Boolean.TRUE.equals(
                meeting.getMeetingReminderSent()
        )) {
            return;
        }

        Employee participant =
                employeeRepository
                        .findByPersonId(
                                meeting.getParticipantPersonId()
                        )
                        .orElse(null);

        if (participant == null) {
            throw new IllegalStateException(
                    "Meeting participant not found: "
                            + meeting.getParticipantPersonId()
            );
        }

        Employee counselor =
                employeeRepository
                        .findByPersonId(
                                meeting.getCounselorPersonId()
                        )
                        .orElse(null);

        StudentApplication student =
                studentApplicationRepository
                        .findById(
                                meeting.getStudentPersonId()
                        )
                        .orElse(null);

        String meetingType =
                resolveMeetingType(
                        meeting.getMeetingType()
                );

        String studentName =
                resolveStudentName(student);

        String scheduledTime =
                meeting.getScheduledAt()
                        .format(DATE_TIME_FORMATTER);

        String title =
                "Meeting Reminder";

        String message =
                "Your "
                        + meetingType
                        + " meeting with "
                        + studentName
                        + " is scheduled in 15 minutes at "
                        + scheduledTime
                        + ".";

        notificationService.notifyEmployee(
                participant,
                student,
                null,
                title,
                message,
                NotificationType.MEETING_REMINDER
        );

        if (
                counselor != null
                        && !counselor.getPersonId().equals(
                        participant.getPersonId()
                )
        ) {
            notificationService.notifyEmployee(
                    counselor,
                    student,
                    null,
                    title,
                    "Reminder: "
                            + message,
                    NotificationType.MEETING_REMINDER
            );
        }

        int claimed =
                meetingRepository.markMeetingReminderSent(
                        meeting.getMeetingId(),
                        MeetingStatus.SCHEDULED
                );

        if (claimed != 1) {
            throw new IllegalStateException(
                    "Meeting reminder could not be marked as sent: "
                            + meeting.getMeetingId()
            );
        }
    }

    private String resolveMeetingType(
            MeetingType meetingType
    ) {

        if (meetingType == MeetingType.TECHNICAL_SCREEN) {
            return "technical screening";
        }

        if (meetingType == MeetingType.FINAL_REVIEW) {
            return "final review";
        }

        if (meetingType == MeetingType.BATCH_ASSESSMENT) {
            return "batch assessment";
        }

        return "meeting";
    }

    private String resolveStudentName(
            StudentApplication student
    ) {

        if (student == null || student.getPerson() == null) {
            return "the student";
        }

        String firstName =
                student.getPerson().getFirstName() == null
                        ? ""
                        : student.getPerson()
                          .getFirstName()
                          .trim();

        String lastName =
                student.getPerson().getLastName() == null
                        ? ""
                        : student.getPerson()
                          .getLastName()
                          .trim();

        String fullName =
                (firstName + " " + lastName).trim();

        return fullName.isBlank()
                ? "the student"
                : fullName;
    }
}
