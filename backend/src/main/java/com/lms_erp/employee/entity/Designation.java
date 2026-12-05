package com.lms_erp.employee.entity;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.user.entity.Role;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "designations",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_designation_department_name",
                columnNames = {"department_id", "designation_name"}
        )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Designation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "designation_id")
    private Long designationId;

    @Column(name = "designation_name", nullable = false, length = 100)
    private String designationName;

    /**
     * Legacy compatibility column. New writes keep this equal to the selected
     * organizational level's code (L1-L5) until older consumers are migrated.
     */
    @Column(name = "designation_level", length = 20)
    private String designationLevel;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "department_id")
    private Department department;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "organizational_level_id")
    private OrganizationalLevel organizationalLevel;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;

    @PrePersist
    public void prePersist() {
        this.createdAt = UtcDateTime.now();
    }
}
