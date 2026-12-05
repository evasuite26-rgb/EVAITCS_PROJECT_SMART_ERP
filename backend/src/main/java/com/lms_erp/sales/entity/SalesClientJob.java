package com.lms_erp.sales.entity;

import com.lms_erp.person.entity.Person;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sales_client_jobs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesClientJob {

 @Id
 @GeneratedValue(strategy = GenerationType.IDENTITY)
 @Column(name = "sales_client_job_id")
 private Long salesClientJobId;

 @ManyToOne(fetch = FetchType.LAZY, optional = false)
 @JoinColumn(name = "sales_client_id", nullable = false)
 private SalesClient client;

 @Column(name = "sales_job_id", length = 100)
 private String salesJobId;

 @Column(
         name = "erp_job_code",
         length = 30,
         unique = true,
         updatable = false
 )
 private String erpJobCode;

 @Column(name = "sales_job_title", nullable = false, length = 255)
 private String salesJobTitle;

 @Column(name = "sales_job_description", columnDefinition = "text")
 private String salesJobDescription;

 @Column(name = "sales_job_status", nullable = false, length = 20)
 private String salesJobStatus = "OPEN";

 @ManyToOne(fetch = FetchType.LAZY)
 @JoinColumn(name = "created_by_person_id")
 private Person createdBy;

 @Column(name = "created_at", insertable = false, updatable = false)
 private LocalDateTime createdAt;

 @Column(name = "updated_at", insertable = false, updatable = false)
 private LocalDateTime updatedAt;
}