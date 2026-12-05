package com.lms_erp.attendance.entity;

import com.lms_erp.student.entity.StudentBatch;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One incident = one uninterrupted run of ABSENT attendance records
 * (three or more) for a student in a batch. The first absent date of the run
 * identifies the incident, so the same run never notifies twice, while a new
 * run after a PRESENT record creates a new incident.
 */
@Entity
@Table(
        name = "student_absence_incidents",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_absence_incident_student_start",
                columnNames = {"student_batch_id", "absent_date_1"}
        )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentAbsenceIncident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "incident_id")
    private Long incidentId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_batch_id", nullable = false)
    private StudentBatch studentBatch;

    @Column(name = "counsellor_person_id", nullable = false)
    private Long counsellorPersonId;

    @Column(name = "absent_date_1", nullable = false)
    private LocalDate absentDate1;

    @Column(name = "absent_date_2", nullable = false)
    private LocalDate absentDate2;

    @Column(name = "absent_date_3", nullable = false)
    private LocalDate absentDate3;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    // ---- Counsellor follow-up (null until submitted) ----

    @Column(name = "contacted")
    private Boolean contacted;

    @Column(name = "follow_up_result", length = 255)
    private String followUpResult;

    @Column(name = "counsellor_remarks", columnDefinition = "TEXT")
    private String counsellorRemarks;

    @Column(name = "follow_up_at")
    private LocalDateTime followUpAt;
}
