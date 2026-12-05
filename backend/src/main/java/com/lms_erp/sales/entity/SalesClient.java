
package com.lms_erp.sales.entity;

import com.lms_erp.person.entity.Person;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sales_clients")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesClient {

 @Id
 @GeneratedValue(strategy = GenerationType.IDENTITY)
 @Column(name = "client_id")
 private Long salesClientId;

 @Column(name = "client_name", nullable = false, length = 255)
 private String salesClientName;

 @Column(name = "client_name_normalized", nullable = false, length = 255, unique = true)
 private String salesClientNameNormalized;

 @Column(name = "client_location", length = 255)
 private String salesClientLocation;

 @Column(name = "client_website", length = 500)
 private String salesClientWebsite;

 @Column(name = "client_active", nullable = false)
 private Boolean salesClientActive = true;

 @ManyToOne(fetch = FetchType.LAZY)
 @JoinColumn(name = "created_by_person_id")
 private Person createdBy;

 @Column(name = "created_at", insertable = false, updatable = false)
 private LocalDateTime createdAt;

 @Column(name = "updated_at", insertable = false, updatable = false)
 private LocalDateTime updatedAt;

}
