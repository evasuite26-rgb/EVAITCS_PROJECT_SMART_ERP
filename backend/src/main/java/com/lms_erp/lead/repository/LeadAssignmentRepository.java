package com.lms_erp.lead.repository;

import com.lms_erp.lead.entity.LeadAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface LeadAssignmentRepository
        extends JpaRepository<LeadAssignment, Long> {


    // Added by Srishti Nigam - 26 Nov 2026 - Is this employee still the lead's active counsellor?
    boolean existsByLead_PersonIdAndEmployee_PersonIdAndIsActiveTrue(
            Long leadPersonId,
            Long employeePersonId
    );


    @Query("""
    SELECT la
    FROM LeadAssignment la
    JOIN FETCH la.employee e
    JOIN FETCH e.person
    WHERE la.lead.personId = :personId
      AND la.isActive = true
""")
    Optional<LeadAssignment> findByLead_PersonIdAndIsActiveTrue(
            @Param("personId") Long personId
    );


    @Query("""
SELECT la
FROM LeadAssignment la
JOIN FETCH la.employee e
JOIN FETCH e.person
WHERE la.lead.personId=:personId
ORDER BY la.assignedAt DESC
""")
    List<LeadAssignment> findByLead_PersonIdOrderByAssignedAtDesc(
            @Param("personId") Long personId
    );
    // Added by Shweta - 2026-11-19
    @Query("""
    SELECT COUNT(la)
    FROM LeadAssignment la
    WHERE la.employee.personId = :personId
      AND la.assignedAt >= :fromDateTime
      AND la.assignedAt < :toDateTime
    """)
    long countAssignmentsForEmployeeInPeriod(
            @Param("personId") Long personId,
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTime") LocalDateTime toDateTime
    );

    @Query("""
    SELECT COUNT(DISTINCT la.assignmentId)
    FROM LeadAssignment la
    JOIN LeadStatusHistory h
      ON h.lead.personId = la.lead.personId
    WHERE la.employee.personId = :personId
      AND la.assignedAt >= :fromDateTime
      AND la.assignedAt < :toDateTime
      AND h.newStatus.statusName = 'CONVERTED'
      AND h.changedByPerson.personId = la.employee.personId
      AND h.changedAt >= la.assignedAt
      AND h.changedAt < :toDateTime
    """)
    long countConvertedAssignmentsForEmployeeInPeriod(
            @Param("personId") Long personId,
            @Param("fromDateTime") LocalDateTime fromDateTime,
            @Param("toDateTime") LocalDateTime toDateTime
    );
}