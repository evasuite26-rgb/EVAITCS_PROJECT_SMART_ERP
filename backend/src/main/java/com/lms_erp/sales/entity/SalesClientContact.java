package com.lms_erp.sales.entity;

import com.lms_erp.person.entity.Person;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sales_client_contacts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesClientContact {

 @Id
 @GeneratedValue(strategy = GenerationType.IDENTITY)
 @Column(name = "sales_client_contact_id")
 private Long salesClientContactId;

 @ManyToOne(fetch = FetchType.LAZY, optional = false)
 @JoinColumn(name = "sales_client_id", nullable = false)
 private SalesClient client;

 @Column(name = "sales_contact_name", nullable = false, length = 200)
 private String salesContactName;

 @Column(name = "sales_contact_email", nullable = false, length = 254)
 private String salesContactEmail;

 @Column(name = "sales_contact_phone", length = 30)
 private String salesContactPhone;

 @Column(name = "sales_contact_active", nullable = false)
 private Boolean salesContactActive = true;

 @ManyToOne(fetch = FetchType.LAZY)
 @JoinColumn(name = "created_by_person_id")
 private Person createdBy;

 @Column(name = "created_at", insertable = false, updatable = false)
 private LocalDateTime createdAt;

 @Column(name = "updated_at", insertable = false, updatable = false)
 private LocalDateTime updatedAt;
}