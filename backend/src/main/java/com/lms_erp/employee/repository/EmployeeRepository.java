package com.lms_erp.employee.repository;

import com.lms_erp.employee.dto.CounsellorDropdownResponse;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.trainer.dto.TrainerDropdownResponse;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    boolean existsByWorkEmailIgnoreCase(String workEmail);

    // =====================================================
    // FIND EMPLOYEE BY PERSON ID
    // =====================================================

    Optional<Employee> findByPersonPersonId(Long personId);
    Optional<Employee> findByPersonId(Long personId);
    // =====================================================
    // DASHBOARD
    // =====================================================

    long countByEmployeeStatus_StatusName(String statusName);

    boolean existsByEmployeeCode(String employeeCode);

    // =====================================================
    // FETCH EMPLOYEE WITH DETAILS
    // =====================================================

    @Query("""
            SELECT e
            FROM Employee e
            LEFT JOIN FETCH e.person
            LEFT JOIN FETCH e.department
            LEFT JOIN FETCH e.designation
            LEFT JOIN FETCH e.employeeStatus
            LEFT JOIN FETCH e.workMode
            
            LEFT JOIN FETCH e.location
            WHERE e.personId = :personId
            """)
    Optional<Employee> findByIdWithDetails(
            @Param("personId") Long personId
    );

    // =====================================================
    // FETCH ALL EMPLOYEES
    // =====================================================

    @Query("""
            SELECT DISTINCT e
            FROM Employee e
            LEFT JOIN FETCH e.person
            LEFT JOIN FETCH e.department
            LEFT JOIN FETCH e.designation
            LEFT JOIN FETCH e.employeeStatus
            LEFT JOIN FETCH e.workMode
           
            LEFT JOIN FETCH e.location
            ORDER BY e.personId
            """)
    List<Employee> findAllWithDetails();

    // =====================================================
    // FIND EMPLOYEE BY USER
    // =====================================================
//
//    @Query("""
//            SELECT e
//            FROM Employee e
//            JOIN e.person p
//            JOIN User u
//                ON u.person = p
//            WHERE u.userId = :userId
//            """)
//    Optional<Employee> findByUserId(
//            @Param("userId") Long userId
//    );

    // =====================================================
    // LAST EMPLOYEE CODE
    // =====================================================

    @Query(value = """
            SELECT employee_code
            FROM employees
            WHERE employee_code LIKE CONCAT(:prefix,'%')
            ORDER BY employee_code DESC
            LIMIT 1
            """, nativeQuery = true)
    String findLastEmployeeCodeByPrefix(
            @Param("prefix") String prefix
    );

    // =====================================================
    // TRAINER DROPDOWN
    // =====================================================

    @Query("""
            SELECT new com.lms_erp.trainer.dto.TrainerDropdownResponse(

                e.personId,

                concat(
                    coalesce(p.firstName,''),
                    ' ',
                    coalesce(p.middleName,''),
                    ' ',
                    coalesce(p.lastName,'')
                )

            )

            FROM Employee e

            JOIN e.person p
            JOIN e.designation d
            JOIN d.role r
            WHERE UPPER(TRIM(r.roleName)) = 'TRAINER'
            AND UPPER(
               REPLACE(
                   REPLACE(
                       REPLACE(TRIM(d.designationName), ' ', ''),
                       '_', ''
                   ),
                   '-', ''
               )
           ) <> 'PROJECTCOORDINATOR'

            ORDER BY p.firstName
            """)
    List<TrainerDropdownResponse> getTrainerDropdown();


    // =====================================================
    // FETCH ALL TRAINERS
    // =====================================================

    @Query("""
            SELECT e
            FROM Employee e
            JOIN FETCH e.person p
            JOIN FETCH e.designation d
            JOIN FETCH d.role r
            WHERE r.roleName='TRAINER'
            ORDER BY p.firstName
            """)
    List<Employee> findAllTrainers();

    // =====================================================
    // COUNSELLOR DROPDOWN
    // =====================================================

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD included in counsellor list
    @Query("""
            SELECT new com.lms_erp.employee.dto.CounsellorDropdownResponse(

                e.personId,

                concat(
                    coalesce(p.firstName,''),
                    ' ',
                    coalesce(p.middleName,''),
                    ' ',
                    coalesce(p.lastName,'')
                )

            )

            FROM Employee e

            JOIN e.person p
            JOIN e.designation d
            JOIN d.role r

            WHERE r.roleName IN ('COUNSELLOR','COUNSELLOR_TEAM_LEAD')

            ORDER BY p.firstName
            """)
    List<CounsellorDropdownResponse> getCounsellorDropdown();

    // =====================================================
    // FETCH ALL COUNSELLORS
    // =====================================================

    @Query("""
            SELECT e
            FROM Employee e
            JOIN FETCH e.person p
            JOIN FETCH e.designation d
            JOIN FETCH d.role r
            WHERE r.roleName='COUNSELLOR'
            ORDER BY p.firstName
            """)
    List<Employee> findAllCounsellors();

    // =====================================================
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD handled same as COUNSELLOR
    // COUNSELLORS + COUNSELLOR_TEAM_LEADS (lead assignment pools)
    // findAllCounsellors() stays COUNSELLOR-only because Super Admin
    // initial-setup logic depends on it.
    // =====================================================

    @Query("""
            SELECT e
            FROM Employee e
            JOIN FETCH e.person p
            JOIN FETCH e.designation d
            JOIN FETCH d.role r
            WHERE r.roleName IN ('COUNSELLOR','COUNSELLOR_TEAM_LEAD')
            ORDER BY p.firstName
            """)
    List<Employee> findAllCounsellorsAndTeamLeads();

    // =====================================================
    // ELIGIBLE REPLACEMENT COUNSELLORS (assessment reassignment)
    // Active counsellors, excluding the original, with no APPROVED
    // leave overlapping the scheduling period.
    // =====================================================
    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD included in counsellor list
    @Query("""
            SELECT e
            FROM Employee e
            JOIN FETCH e.person p
            JOIN e.designation d
            JOIN d.role r
            JOIN e.employeeStatus es
            WHERE r.roleName IN ('COUNSELLOR','COUNSELLOR_TEAM_LEAD')
              AND UPPER(es.statusName) = 'ACTIVE'
              AND e.personId <> :excludePersonId
              AND NOT EXISTS (
                    SELECT 1
                    FROM EmployeeLeaveRequest lr
                    WHERE lr.employee.personId = e.personId
                      AND UPPER(lr.leaveStatus.statusName) = 'APPROVED'
                      AND lr.startDate <= :periodEnd
                      AND lr.endDate >= :periodStart
              )
            ORDER BY p.firstName
            """)
    List<Employee> findEligibleReplacementCounsellors(
            @Param("excludePersonId") Long excludePersonId,
            @Param("periodStart") java.time.LocalDate periodStart,
            @Param("periodEnd") java.time.LocalDate periodEnd
    );

    @Query("""
SELECT new com.lms_erp.trainer.dto.TrainerDropdownResponse(

    e.personId,

    concat(
        coalesce(p.firstName, ''),
        ' ',
        coalesce(p.middleName, ''),
        ' ',
        coalesce(p.lastName, '')
    )

)

FROM Employee e

JOIN e.person p
JOIN e.designation d
JOIN d.role r

WHERE UPPER(TRIM(r.roleName)) = 'TRAINER'
AND UPPER(
    REPLACE(
        REPLACE(
            REPLACE(TRIM(d.designationName), ' ', ''),
            '_', ''
        ),
        '-', ''
    )
) <> 'PROJECTCOORDINATOR'

ORDER BY p.firstName
""")
    List<TrainerDropdownResponse> getAvailableTrainerDropdown();



    @Query("""
SELECT new com.lms_erp.trainer.dto.TrainerDropdownResponse(

    e.personId,

    concat(
        coalesce(p.firstName, ''),
        ' ',
        coalesce(p.middleName, ''),
        ' ',
        coalesce(p.lastName, '')
    )

)

FROM Employee e

JOIN e.person p
JOIN e.designation d
JOIN d.role r

WHERE UPPER(TRIM(r.roleName)) = 'TRAINER'
AND UPPER(
    REPLACE(
        REPLACE(
            REPLACE(TRIM(d.designationName), ' ', ''),
            '_', ''
        ),
        '-', ''
    )
) <> 'PROJECTCOORDINATOR'

ORDER BY p.firstName
""")
    List<TrainerDropdownResponse> getAvailableTrainerDropdownForEdit(
            @Param("batchId") Long batchId
    );

    // =====================================================
// FETCH ALL ADMINS
// =====================================================

    @Query("""
    SELECT e
    FROM Employee e
    JOIN FETCH e.person p
    JOIN FETCH e.designation d
    JOIN FETCH d.role r
    WHERE r.roleName = 'ADMIN'
      AND LOWER(TRIM(d.designationName)) NOT IN ('super administrator', 'super admin', 'super_admin')
    ORDER BY p.firstName
    """)
    List<Employee> findAllAdmins();

    // Added by Srishti Nigam - 26 Nov 2026 - all Counsellor Team Leads (notified when a Final Review meeting is scheduled with Admin)
    @Query("""
    SELECT e
    FROM Employee e
    JOIN FETCH e.person p
    JOIN FETCH e.designation d
    JOIN FETCH d.role r
    WHERE r.roleName = 'COUNSELLOR_TEAM_LEAD'
    ORDER BY p.firstName
    """)
    List<Employee> findAllCounsellorTeamLeads();


    // =====================================================
// FIND EMPLOYEE BY USER ID WITH PERSON
// =====================================================

    @Query("""
        SELECT e
        FROM Employee e
        JOIN FETCH e.person p
        JOIN User u
            ON u.person = p
        WHERE u.userId = :userId
        """)
    Optional<Employee> findByUserId(
            @Param("userId") Long userId
    );

    @Query("""
        SELECT e
        FROM Employee e
        JOIN FETCH e.person p
        JOIN FETCH e.designation d
        JOIN FETCH d.role r
        WHERE e.personId = :personId
        """)
    Optional<Employee> findByPersonIdWithDetails(@Param("personId") Long personId);

    @Query("""
    SELECT new com.lms_erp.trainer.dto.TrainerDropdownResponse(

        e.personId,

        concat(
            coalesce(p.firstName, ''),
            ' ',
            coalesce(p.middleName, ''),
            ' ',
            coalesce(p.lastName, '')
        )

    )

    FROM Employee e

    JOIN e.person p
    JOIN e.designation d
    JOIN d.role r

   WHERE UPPER(TRIM(r.roleName)) = 'TRAINER'
   AND UPPER(
       REPLACE(
           REPLACE(
               REPLACE(TRIM(d.designationName), ' ', ''),
               '_', ''
           ),
           '-', ''
       )
   ) <> 'PROJECTCOORDINATOR'

    AND NOT EXISTS (
        SELECT b
        FROM Batch b
        WHERE b.trainer.personId = e.personId
        AND b.startDate <= :endDate
        AND b.endDate >= :startDate
    )

    ORDER BY p.firstName
""")
    List<TrainerDropdownResponse> getAvailableTrainerDropdownByDate(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("""
    SELECT new com.lms_erp.trainer.dto.TrainerDropdownResponse(

        e.personId,

        concat(
            coalesce(p.firstName,''),
            ' ',
            coalesce(p.middleName,''),
            ' ',
            coalesce(p.lastName,'')
        )

    )

    FROM Employee e

    JOIN e.person p
    JOIN e.designation d
    JOIN d.role r

    WHERE r.roleName = 'EXTERNAL_TRAINER'

    ORDER BY p.firstName
""")
    List<TrainerDropdownResponse> getExternalTrainerDropdown();


    // Added by Shweta - Lock Sales employee during student assignment
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT e
        FROM Employee e
        WHERE e.personId = :personId
        """)
    Optional<Employee> findByPersonIdForUpdate(
            @Param("personId") Long personId
    );

    // Added by Shweta - Fetch active TEAMSALES employees
    @Query("""
        SELECT DISTINCT e
        FROM Employee e
        JOIN FETCH e.person p
        JOIN e.employeeStatus es
        JOIN User u
            ON u.person = p
        JOIN UserRole ur
            ON ur.user = u
        JOIN ur.role r
        WHERE UPPER(r.roleName) = 'TEAMSALES'
          AND UPPER(es.statusName) = 'ACTIVE'
        ORDER BY p.firstName, p.lastName
        """)
    List<Employee> findActiveSalesEmployees();

    // Added by Shweta - Fetch active Team Leads for Sales notifications
    @Query("""
    SELECT DISTINCT e
    FROM Employee e
    JOIN FETCH e.person p
    JOIN e.employeeStatus es
    JOIN User u ON u.person = p
    JOIN UserRole ur ON ur.user = u
    JOIN ur.role r
    WHERE UPPER(r.roleName) = 'TEAMLEAD'
      AND UPPER(es.statusName) = 'ACTIVE'
    ORDER BY p.firstName, p.lastName
    """)
    List<Employee> findActiveTeamLeads();

    // Added by Shweta - 2026-11-13
    @EntityGraph(attributePaths = {
            "employeeStatus",
            "designation"
    })
    Optional<Employee> findWithAttendanceDetailsByPersonId(Long personId);

    // Added by Shweta - 2026-11-17
// Fetch active employees having Interview Coordinator user role.
    @Query("""
    SELECT DISTINCT e
    FROM Employee e
    JOIN FETCH e.person p
    JOIN e.employeeStatus es
    JOIN User u ON u.person = p
    JOIN UserRole ur ON ur.user = u
    JOIN ur.role r
    WHERE UPPER(TRIM(r.roleName)) = 'INTERVIEW_COORDINATOR'
      AND UPPER(TRIM(es.statusName)) = 'ACTIVE'
    ORDER BY p.firstName, p.lastName
    """)
    List<Employee> findActiveInterviewCoordinators();


    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD included in counsellor list
    @Query("""
    SELECT DISTINCT e
    FROM Employee e
    JOIN FETCH e.person p
    JOIN FETCH e.department d
    JOIN FETCH e.designation des
    JOIN des.role r
    JOIN e.employeeStatus es
    WHERE UPPER(TRIM(r.roleName)) IN ('COUNSELLOR','COUNSELLOR_TEAM_LEAD')
      AND UPPER(TRIM(es.statusName)) = 'ACTIVE'
    ORDER BY p.firstName ASC, p.lastName ASC
    """)
    List<Employee> findAllActiveCounsellorsForAnalytics();

    // Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD included in counsellor list
    @Query("""
    SELECT e
    FROM Employee e
    JOIN FETCH e.person p
    JOIN FETCH e.department d
    JOIN FETCH e.designation des
    JOIN des.role r
    JOIN e.employeeStatus es
    WHERE e.personId = :personId
      AND UPPER(TRIM(r.roleName)) IN ('COUNSELLOR','COUNSELLOR_TEAM_LEAD')
      AND UPPER(TRIM(es.statusName)) = 'ACTIVE'
    """)
    Optional<Employee> findActiveCounsellorForAnalytics(
            @Param("personId") Long personId
    );


    // Added by Shweta - 2026-11-28
    // Dedicated employee lookup for Project Coordinator meeting participants.
    @Query("""
            SELECT e
            FROM Employee e
            JOIN FETCH e.person p
            JOIN FETCH e.designation d
            JOIN FETCH d.role r
            WHERE UPPER(TRIM(r.roleName)) = 'PROJECT_COORDINATOR'
            ORDER BY p.firstName
            """)
    List<Employee> findAllProjectCoordinators();

}