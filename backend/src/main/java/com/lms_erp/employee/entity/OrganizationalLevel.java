package com.lms_erp.employee.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "organizational_levels")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrganizationalLevel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "organizational_level_id")
    private Long organizationalLevelId;

    @Column(name = "level_code", nullable = false, unique = true, length = 10)
    private String levelCode;

    @Column(name = "level_name", nullable = false, length = 100)
    private String levelName;

    @Column(name = "level_rank", nullable = false, unique = true)
    private Integer levelRank;

    @Column(name = "description", length = 255)
    private String description;

    @Column(name = "is_active", nullable = false)
    private Boolean active = true;
}
