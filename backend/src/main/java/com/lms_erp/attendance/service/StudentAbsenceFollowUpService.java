package com.lms_erp.attendance.service;

import com.lms_erp.attendance.dto.AbsenceFollowUpRequest;
import com.lms_erp.attendance.dto.AbsenceIncidentResponse;
import com.lms_erp.attendance.entity.StudentAbsenceIncident;
import com.lms_erp.attendance.entity.StudentAttendance;
import com.lms_erp.attendance.enums.AttendanceStatus;
import com.lms_erp.attendance.repository.StudentAbsenceIncidentRepository;
import com.lms_erp.attendance.repository.StudentAttendanceRepository;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.lead.enums.NotificationType;
import com.lms_erp.lead.service.NotificationService;
import com.lms_erp.person.entity.Person;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentBatchRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Three-consecutive-absence alert and the counsellor follow-up that goes with it.
 * Reads the existing attendance records (it never changes attendance marking)
 * and delivers through the existing notification system.
 */
@Service
@RequiredArgsConstructor
public class StudentAbsenceFollowUpService {

    private static final int CONSECUTIVE_ABSENCES = 3;
    private static final String INCIDENT_ENTITY_TYPE = "STUDENT_ABSENCE_INCIDENT";
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter DATE_TIME_FORMAT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm 'UTC'", Locale.ENGLISH);

    private final StudentAttendanceRepository attendanceRepository;
    private final StudentAbsenceIncidentRepository incidentRepository;
    private final StudentBatchRepository studentBatchRepository;
    private final EmployeeRepository employeeRepository;
    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    // =====================================================
    // DETECTION (called by the existing NotificationScheduler)
    // =====================================================

    @Transactional
    public void detectAndNotify() {
        for (Long studentBatchId : incidentRepository.findAbsenceCandidateStudentBatchIds()) {
            try {
                checkStudent(studentBatchId);
            } catch (Exception e) {
                System.err.println("Absence check failed for student batch " + studentBatchId);
                e.printStackTrace();
            }
        }
    }

    private void checkStudent(Long studentBatchId) {
        StudentBatch studentBatch = studentBatchRepository.findById(studentBatchId).orElse(null);
        if (studentBatch == null) {
            return;
        }

        // Newest first. Days with no record are simply not in this list, so they are
        // neither counted as absent nor treated as a reset. Only PRESENT resets the run.
        List<StudentAttendance> newestFirst =
                attendanceRepository.findByStudentBatchStudentBatchIdOrderByAttendanceDateDesc(studentBatchId);

        List<LocalDate> currentRun = new ArrayList<>();
        for (StudentAttendance record : newestFirst) {
            if (record.getAttendanceStatus() != AttendanceStatus.ABSENT) {
                break;
            }
            currentRun.add(0, record.getAttendanceDate());
        }
        if (currentRun.size() < CONSECUTIVE_ABSENCES) {
            return;
        }

        LocalDate runStart = currentRun.get(0);
        if (incidentRepository.existsByStudentBatchStudentBatchIdAndAbsentDate1(studentBatchId, runStart)) {
            return; // this absence incident was already notified
        }

        StudentApplication application = studentBatch.getStudentApplication();
        Batch batch = studentBatch.getBatch();
        Employee counsellor = application == null ? null : application.getCounselor();
        if (counsellor == null && batch != null) {
            counsellor = batch.getCounsellor();
        }
        if (application == null || batch == null || counsellor == null) {
            return; // nobody to notify yet; re-checked on the next run
        }

        StudentAbsenceIncident incident = incidentRepository.save(
                StudentAbsenceIncident.builder()
                        .studentBatch(studentBatch)
                        .counsellorPersonId(counsellor.getPersonId())
                        .absentDate1(currentRun.get(0))
                        .absentDate2(currentRun.get(1))
                        .absentDate3(currentRun.get(2))
                        .createdAt(UtcDateTime.now())
                        .build()
        );

        String studentName = fullName(application.getPerson());
        String message = "Student " + studentName
                + " has been absent for three consecutive days. "
                + "Please contact the student and update the follow-up."
                + "\nStudent ID: " + application.getPersonId()
                + "\nBatch: " + batch.getBatchName()
                + "\nAbsent Dates: " + incident.getAbsentDate1().format(DATE_FORMAT)
                + ", " + incident.getAbsentDate2().format(DATE_FORMAT)
                + ", " + incident.getAbsentDate3().format(DATE_FORMAT);

        notificationService.notifyAbsenceEvent(
                counsellor,
                application,
                batch,
                "Student Absent for 3 Consecutive Days",
                message,
                NotificationType.STUDENT_ABSENCE_ALERT,
                INCIDENT_ENTITY_TYPE,
                incident.getIncidentId()
        );
    }

    // =====================================================
    // INCIDENT DETAILS
    // =====================================================

    @Transactional(readOnly = true)
    public AbsenceIncidentResponse getIncident(Long incidentId) {
        StudentAbsenceIncident incident = ownedIncident(incidentId);
        return toResponse(incident);
    }

    // =====================================================
    // COUNSELLOR FOLLOW-UP
    // =====================================================

    @Transactional
    public AbsenceIncidentResponse submitFollowUp(Long incidentId, AbsenceFollowUpRequest request) {
        if (request == null || request.contacted() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Please select whether you contacted the student (Yes/No).");
        }
        String result = request.followUpResult() == null ? "" : request.followUpResult().trim();
        if (result.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Follow-up result is required.");
        }
        if (result.length() > 255) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Follow-up result must not be more than 255 characters.");
        }
        String remarks = request.counsellorRemarks() == null ? null : request.counsellorRemarks().trim();
        if (remarks != null && remarks.isEmpty()) {
            remarks = null;
        }

        StudentAbsenceIncident incident = ownedIncident(incidentId);
        if (incident.getFollowUpAt() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Follow-up has already been submitted for this absence.");
        }

        incident.setContacted(request.contacted());
        incident.setFollowUpResult(result);
        incident.setCounsellorRemarks(remarks);
        incident.setFollowUpAt(UtcDateTime.now());
        incidentRepository.save(incident);

        notifyAdmins(incident);
        return toResponse(incident);
    }

    private void notifyAdmins(StudentAbsenceIncident incident) {
        StudentBatch studentBatch = incident.getStudentBatch();
        StudentApplication application = studentBatch.getStudentApplication();
        Batch batch = studentBatch.getBatch();

        Employee counsellor = employeeRepository.findById(incident.getCounsellorPersonId()).orElse(null);
        String counsellorName = counsellor == null ? "-" : fullName(counsellor.getPerson());

        String message = "Absence follow-up submitted for student " + fullName(application.getPerson()) + "."
                + "\nBatch: " + batch.getBatchName()
                + "\nCounsellor: " + counsellorName
                + "\nContacted Student: " + (Boolean.TRUE.equals(incident.getContacted()) ? "Yes" : "No")
                + "\nFollow-Up Result: " + incident.getFollowUpResult()
                + "\nCounsellor Remarks: "
                + (incident.getCounsellorRemarks() == null ? "-" : incident.getCounsellorRemarks())
                + "\nFollow-Up Date & Time: " + incident.getFollowUpAt().format(DATE_TIME_FORMAT);

        for (Employee admin : employeeRepository.findAllAdmins()) {
            notificationService.notifyAbsenceEvent(
                    admin,
                    application,
                    batch,
                    "Absence Follow-Up Submitted",
                    message,
                    NotificationType.STUDENT_ABSENCE_FOLLOWUP_SUBMITTED,
                    INCIDENT_ENTITY_TYPE,
                    incident.getIncidentId()
            );
        }
    }

    // =====================================================
    // HELPERS
    // =====================================================

    /** Only the counsellor the incident was raised for may read or update it. */
    private StudentAbsenceIncident ownedIncident(Long incidentId) {
        StudentAbsenceIncident incident = incidentRepository.findById(incidentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Absence record not found."));
        Long currentPersonId = currentUserService.getCurrentPersonId();
        if (!Objects.equals(currentPersonId, incident.getCounsellorPersonId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "This absence follow-up is not assigned to you.");
        }
        return incident;
    }

    private AbsenceIncidentResponse toResponse(StudentAbsenceIncident incident) {
        StudentBatch studentBatch = incident.getStudentBatch();
        StudentApplication application = studentBatch.getStudentApplication();
        return new AbsenceIncidentResponse(
                incident.getIncidentId(),
                application.getPersonId(),
                fullName(application.getPerson()),
                studentBatch.getBatch().getBatchName(),
                List.of(incident.getAbsentDate1(), incident.getAbsentDate2(), incident.getAbsentDate3()),
                incident.getFollowUpAt() != null,
                incident.getContacted(),
                incident.getFollowUpResult(),
                incident.getCounsellorRemarks(),
                incident.getFollowUpAt()
        );
    }

    private String fullName(Person person) {
        if (person == null) {
            return "-";
        }
        String name = Stream.of(person.getFirstName(), person.getMiddleName(), person.getLastName())
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(" "));
        return name.isEmpty() ? "Person " + person.getPersonId() : name;
    }
}
