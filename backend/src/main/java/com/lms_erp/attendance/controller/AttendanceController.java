package com.lms_erp.attendance.controller;

import com.lms_erp.attendance.dto.AttendanceBatchDto;
import com.lms_erp.attendance.dto.AttendanceStudentDto;
import com.lms_erp.attendance.dto.MarkAttendanceRequest;
import com.lms_erp.attendance.service.AttendanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/trainer-attendance")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TRAINER')")
public class AttendanceController {

    private final AttendanceService attendanceService;

    @GetMapping("/batches")
    public List<AttendanceBatchDto> getBatches() {
        return attendanceService.myBatches();
    }

    @GetMapping("/batch/{batchId}/students")
    public List<AttendanceStudentDto> getStudents(
            @PathVariable Long batchId,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return attendanceService.getBatchStudents(batchId, date);
    }

    @PostMapping("/mark")
    public AttendanceStudentDto mark(@Valid @RequestBody MarkAttendanceRequest request) {
        return attendanceService.mark(request);
    }

    @GetMapping("/student-batch/{studentBatchId}/history")
    public List<AttendanceStudentDto> history(
            @PathVariable Long studentBatchId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return attendanceService.history(studentBatchId, from, to);
    }
}
