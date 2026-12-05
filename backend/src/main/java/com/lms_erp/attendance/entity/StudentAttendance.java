package com.lms_erp.attendance.entity;

import com.lms_erp.attendance.enums.AttendanceStatus;
import com.lms_erp.student.entity.StudentBatch;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "student_attendance",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_attendance_student_date",
                columnNames = {"student_batch_id", "attendance_date"}
        ),
        indexes = {
                @Index(name = "idx_attendance_date", columnList = "attendance_date"),
                @Index(name = "idx_attendance_student_date", columnList = "student_batch_id, attendance_date")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentAttendance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "attendance_id")
    private Long attendanceId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_batch_id", nullable = false)
    private StudentBatch studentBatch;

    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "attendance_status", nullable = false, length = 10)
    private AttendanceStatus attendanceStatus;
    @Column(name = "absence_notice", length = 15)
    private String absenceNotice;

    @Column(name = "marked_by_person_id", nullable = false)
    private Long markedByPersonId;

    @Column(name = "marked_at", nullable = false)
    private LocalDateTime markedAt;
}
