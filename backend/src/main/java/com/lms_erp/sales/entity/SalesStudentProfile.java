package com.lms_erp.sales.entity;

import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonDocument;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity

@Table(
        name = "sales_student_profiles",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_sales_profile_assignment",
                        columnNames = "sales_student_assignment_id"
                ),
                @UniqueConstraint(
                        name = "uk_sales_student_profile_resume",
                        columnNames = "sales_resume_document_id"
                )
        }
)

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesStudentProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sales_student_profile_id")
    private Long salesStudentProfileId;

    // Candidate can have multiple historical Sales profiles.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "sales_student_person_id",
            nullable = false
    )
    private Person student;

    // Added by Shweta - 2026-10-26
    // Each profile belongs to one Sales assignment.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "sales_student_assignment_id"
    )
    private SalesStudentAssignment assignment;


    @Column(
            name = "sales_email",
            nullable = false,
            length = 150
    )
    private String salesEmail;

    @Column(
            name = "sales_phone",
            nullable = false,
            length = 20
    )
    private String salesPhone;

    @Column(
            name = "sales_linkedin_url",
            length = 255
    )
    private String salesLinkedinUrl;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "sales_resume_document_id",
            nullable = false,
            unique = true
    )
    private PersonDocument salesResumeDocument;



    @Column(
            name = "created_at",
            insertable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            insertable = false,
            updatable = false
    )
    private LocalDateTime updatedAt;
}