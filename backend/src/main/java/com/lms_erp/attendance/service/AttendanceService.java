package com.lms_erp.attendance.service;

import com.lms_erp.attendance.dto.AttendanceBatchDto;
import com.lms_erp.attendance.dto.AttendanceStudentDto;
import com.lms_erp.attendance.dto.MarkAttendanceRequest;
import com.lms_erp.attendance.entity.StudentAttendance;
import com.lms_erp.attendance.enums.AttendanceStatus;
import com.lms_erp.attendance.repository.StudentAttendanceRepository;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.StudentBatchRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AttendanceService {



    private final CurrentUserService currentUserService;
    private final BatchRepository batchRepository;
    private final StudentBatchRepository studentBatchRepository;
    private final StudentAttendanceRepository attendanceRepository;

    /** Returns only non-completed/non-cancelled batches assigned to the logged-in trainer. */
    @Transactional(readOnly = true)
    public List<AttendanceBatchDto> myBatches() {
        Long trainerPersonId = currentUserService.getCurrentEmployee().getPersonId();

        return batchRepository.findAttendanceBatchesByTrainerPersonId(trainerPersonId)
                .stream()
                .map(batch -> new AttendanceBatchDto(
                        batch.getBatchId(),
                        batch.getBatchCode(),
                        batch.getBatchName(),
                        batch.getProgram() == null ? null : batch.getProgram().getProgramName(),
                        batch.getStartDate(),
                        batch.getEndDate()
                ))
                .toList();
    }

    /** Returns active enrolled students and their attendance for the requested date (today by default). */
    @Transactional(readOnly = true)
    public List<AttendanceStudentDto> getBatchStudents(Long batchId, LocalDate requestedDate) {
        Batch batch = ownedBatch(batchId);
        ensureOngoingBatch(batch);
        LocalDate attendanceDate = requestedDate == null
                ? UtcDateTime.now().toLocalDate()
                : requestedDate;

        return studentBatchRepository.findActiveAttendanceStudentsByBatchId(batchId)
                .stream()
                .map(studentBatch -> toStudentDto(studentBatch, attendanceDate))
                .toList();
    }

    /** Attendance can be created/updated during the trainer attendance workflow, and only for today. */
    @Transactional
    public AttendanceStudentDto mark(MarkAttendanceRequest request) {
        if (request == null || request.studentBatchId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "studentBatchId is required.");
        }

        String status = normalize(request.attendanceStatus());
        if (!"PRESENT".equals(status) && !"ABSENT".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be PRESENT or ABSENT.");
        }

        String notice = normalize(request.absenceNotice());
        if ("ABSENT".equals(status)) {
            if (!"INFORMED".equals(notice) && !"NOT_INFORMED".equals(notice)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Select INFORMED or NOT_INFORMED for an absent student."
                );
            }
        } else {
            // An absence notice is meaningful only when the student is absent.
            notice = null;
        }

        StudentBatch studentBatch = studentBatchRepository.findById(request.studentBatchId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student enrollment not found."));

        Long batchId = studentBatch.getBatch() == null ? null : studentBatch.getBatch().getBatchId();
        if (batchId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student enrollment has no assigned batch.");
        }
        Batch owned = ownedBatch(batchId);
        ensureOngoingBatch(owned);
        ensureActiveEnrollment(studentBatch);

        LocalDate today = UtcDateTime.now().toLocalDate();
        StudentAttendance record = attendanceRepository
                .findByStudentBatchStudentBatchIdAndAttendanceDate(studentBatch.getStudentBatchId(), today)
                .orElseGet(() -> StudentAttendance.builder()
                        .studentBatch(studentBatch)
                        .attendanceDate(today)
                        .build());

        record.setAttendanceStatus(AttendanceStatus.valueOf(status));
        record.setAbsenceNotice(notice);
        record.setMarkedByPersonId(currentUserService.getCurrentEmployee().getPersonId());
        record.setMarkedAt(UtcDateTime.now());

        StudentAttendance saved = attendanceRepository.save(record);
        return toStudentDto(studentBatch, saved.getAttendanceDate(), saved);
    }

    /** Returns date-descending history only for a student enrolled in a batch assigned to this trainer. */
    @Transactional(readOnly = true)
    public List<AttendanceStudentDto> history(Long studentBatchId, LocalDate from, LocalDate to) {
        if (studentBatchId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "studentBatchId is required.");
        }

        StudentBatch studentBatch = studentBatchRepository.findById(studentBatchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student enrollment not found."));

        Long batchId = studentBatch.getBatch() == null ? null : studentBatch.getBatch().getBatchId();
        if (batchId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student enrollment has no assigned batch.");
        }
        ownedBatch(batchId);
        if ((from == null) != (to == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Both from and to dates are required for a date range.");
        }
        if (from != null && from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from date must be on or before to date.");
        }

        List<StudentAttendance> history = from == null
                ? attendanceRepository.findByStudentBatchStudentBatchIdOrderByAttendanceDateDesc(studentBatchId)
                : attendanceRepository.findByStudentBatchStudentBatchIdAndAttendanceDateBetweenOrderByAttendanceDateDesc(studentBatchId, from, to);
        return history.stream()
                .map(record -> toStudentDto(studentBatch, record.getAttendanceDate(), record))
                .toList();
    }

    private AttendanceStudentDto toStudentDto(StudentBatch studentBatch, LocalDate date) {
        StudentAttendance record = attendanceRepository
                .findByStudentBatchStudentBatchIdAndAttendanceDate(studentBatch.getStudentBatchId(), date)
                .orElse(null);
        return toStudentDto(studentBatch, date, record);
    }

    private AttendanceStudentDto toStudentDto(
            StudentBatch studentBatch,
            LocalDate date,
            StudentAttendance record
    ) {
        var application = studentBatch.getStudentApplication();
        var person = application == null ? null : application.getPerson();
        if (person == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student person details are missing.");
        }

        String studentName = java.util.stream.Stream.of(
                        person.getFirstName(), person.getMiddleName(), person.getLastName())
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .reduce((first, second) -> first + " " + second)
                .orElse("Student " + person.getPersonId());

        return new AttendanceStudentDto(
                studentBatch.getStudentBatchId(),
                person.getPersonId(),
                studentName,
                record == null ? null : record.getAttendanceStatus().name(),
                record == null ? null : record.getAbsenceNotice(),
                date
        );
    }

    private Batch ownedBatch(Long batchId) {
        if (batchId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "batchId is required.");
        }

        Long trainerPersonId = currentUserService.getCurrentEmployee().getPersonId();
        Batch batch = batchRepository.findBatchDetails(batchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Batch not found."));

        if (batch.getTrainer() == null || !Objects.equals(trainerPersonId, batch.getTrainer().getPersonId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This batch is not assigned to you.");
        }
        return batch;
    }


    private void ensureOngoingBatch(Batch batch) {
        String status = batch.getBatchStatus() == null ? null : batch.getBatchStatus().getBatchStatusName();
        if (status == null || !"ONGOING".equalsIgnoreCase(status)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Attendance is available only for ongoing batches.");
        }
    }

    private void ensureActiveEnrollment(StudentBatch studentBatch) {
        String stageName = studentBatch.getApplicationStage() == null
                ? null
                : studentBatch.getApplicationStage().getApplicationStageName();
        // In this schema, active training enrollments may be represented as ENROLLED or ACTIVE.
        boolean activeStage =
                "IN_CLASS".equalsIgnoreCase(stageName);
        if (!activeStage || studentBatch.getDroppedDate() != null || studentBatch.getCompletedDate() != null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only active enrolled students can be marked for attendance."
            );
        }
    }

    private String normalize(String value) {
        return value == null ? null : value.trim().toUpperCase(Locale.ROOT);
    }
}