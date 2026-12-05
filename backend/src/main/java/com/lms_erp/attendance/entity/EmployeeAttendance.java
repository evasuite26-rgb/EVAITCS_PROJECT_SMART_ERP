package com.lms_erp.attendance.entity;

import com.lms_erp.attendance.enums.EmployeeAttendanceStatus;
import com.lms_erp.common.UtcDateTime;
import com.lms_erp.employee.entity.Employee;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Added by Shweta - 2026-11-13
@Entity
@Table(
        name = "employee_attendance",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_employee_attendance_date",
                        columnNames = {"employee_person_id", "attendance_date"}
                )
        },
        indexes = {
                @Index(
                        name = "idx_employee_attendance_date",
                        columnList = "attendance_date"
                ),
                @Index(
                        name = "idx_employee_attendance_status_date",
                        columnList = "attendance_status, attendance_date"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeAttendance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "attendance_id")
    private Long attendanceId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "employee_person_id",
            referencedColumnName = "person_id",
            nullable = false
    )
    private Employee employee;

    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "attendance_status", nullable = false, length = 10)
    private EmployeeAttendanceStatus attendanceStatus;

    @Column(name = "marked_at")
    private LocalDateTime markedAt;

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = UtcDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        updatedAt = now;
    }

    // Added by Shweta - 2026-11-13
    @PreUpdate
    protected void onUpdate() {
        updatedAt = UtcDateTime.now();
    }
}