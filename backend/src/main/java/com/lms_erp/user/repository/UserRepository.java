package com.lms_erp.user.repository;

import com.lms_erp.user.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @EntityGraph(attributePaths = {"person"})
    Optional<User> findByUsername(String username);

    @EntityGraph(attributePaths = {"person"})
    Optional<User> findByUsernameIgnoreCase(String username);

    boolean existsByUsername(String username);

    boolean existsByPersonPersonId(Long personId);

    List<User> findAllByPersonPersonId(Long personId);

    // Resolve the Student-side login account for both pending applications
    // (LEAD role) and promoted students (STUDENT role).
    // Do not return an Employee account belonging to the same Person.
    @EntityGraph(attributePaths = {"person"})
    @Query("""
        SELECT DISTINCT u
        FROM User u
        JOIN UserRole ur ON ur.user.userId = u.userId
        JOIN ur.role r
        WHERE u.person.personId = :personId
          AND UPPER(TRIM(r.roleName)) IN ('LEAD', 'STUDENT')
        """)
    Optional<User> findByPersonPersonId(@Param("personId") Long personId);

    // Resolve the independent Employee login account, never the Student account.
    @EntityGraph(attributePaths = {"person"})
    @Query("""
        SELECT DISTINCT u
        FROM User u
        WHERE u.person.personId = :personId
          AND EXISTS (
              SELECT ur.userRoleId
              FROM UserRole ur
              JOIN ur.role r
              WHERE ur.user = u
                AND UPPER(TRIM(r.roleName)) <> 'STUDENT'
          )
          AND NOT EXISTS (
              SELECT studentRole.userRoleId
              FROM UserRole studentRole
              JOIN studentRole.role sr
              WHERE studentRole.user = u
                AND UPPER(TRIM(sr.roleName)) = 'STUDENT'
          )
        """)
    Optional<User> findEmployeeAccountByPersonPersonId(
            @Param("personId") Long personId
    );

    List<User> findAll();

    List<User> findByIsLockedTrue();

    @EntityGraph(attributePaths = {"person"})
    @Query("""
        SELECT u
        FROM User u
        JOIN UserRole ur
            ON ur.user.userId = u.userId
        WHERE u.isActive = true
          AND ur.role.roleName = 'COUNSELLOR'
        """)
    List<User> findActiveCounsellors();

    @EntityGraph(attributePaths = {"person"})
    @Query("""
        SELECT u
        FROM User u
        JOIN UserRole ur
            ON ur.user.userId = u.userId
        WHERE ur.role.roleName = 'COUNSELLOR'
          AND u.isActive = true
        ORDER BY u.person.firstName
        """)
    List<User> findAllCounsellors();

    // Fetch User and Person together.
    @Query("""
        SELECT u
        FROM User u
        LEFT JOIN FETCH u.person
        """)
    List<User> findAllWithPerson();

    // Added by Shweta
    @EntityGraph(attributePaths = {"person"})
    @Query("""
        SELECT u
        FROM User u
        JOIN u.person p
        JOIN StudentApplication sa
            ON sa.personId = p.personId
        JOIN sa.applicationStage ast
        JOIN Lead l
            ON l.personId = p.personId
        WHERE (
              l.createdBy.personId = :counsellorPersonId
              OR EXISTS (
                  SELECT la.assignmentId
                  FROM LeadAssignment la
                  WHERE la.lead.personId = p.personId
                    AND la.employee.personId = :counsellorPersonId
                    AND la.isActive = true
              )
          )
          AND l.isArchived = false
          AND UPPER(ast.applicationStageName) IN (
              'REGISTERED',
              'APPLICATION_STARTED',
              'DRAFT',
              'RECHECK_REQUIRED'
          )
        ORDER BY p.firstName ASC, p.lastName ASC
        """)
    List<User> findStudentCredentialUsersByLeadCreator(
            @Param("counsellorPersonId") Long counsellorPersonId
    );

    // Added by Shweta
    @EntityGraph(attributePaths = {"person"})
    @Query("""
        SELECT u
        FROM User u
        JOIN u.person p
        JOIN StudentApplication sa
            ON sa.personId = p.personId
        JOIN sa.applicationStage ast
        WHERE UPPER(ast.applicationStageName) IN (
              'REGISTERED',
              'APPLICATION_STARTED',
              'DRAFT',
              'RECHECK_REQUIRED'
        )
        ORDER BY p.firstName ASC, p.lastName ASC
        """)
    List<User> findStudentCredentialUsers();


    // Added by Shweta - 2026-11-27
    // Only active, unlocked Candidate Coordinator accounts are selectable.
    @EntityGraph(attributePaths = {"person"})
    @Query("""
        SELECT DISTINCT u
        FROM User u
        JOIN UserRole ur ON ur.user.userId = u.userId
        JOIN ur.role r
        WHERE u.isActive = true
          AND COALESCE(u.isLocked, false) = false
          AND UPPER(TRIM(r.roleName)) = 'CANDIDATE_COORDINATOR'
        ORDER BY u.person.firstName, u.person.lastName
        """)
    List<User> findActiveCandidateCoordinators();


    // Added by Shweta - 2026-11-27
    // Server-side validation when an Admin selects a coordinator.
    @Query("""
        SELECT CASE WHEN COUNT(u) > 0 THEN true ELSE false END
        FROM User u
        JOIN UserRole ur ON ur.user.userId = u.userId
        JOIN ur.role r
        WHERE u.person.personId = :personId
          AND u.isActive = true
          AND COALESCE(u.isLocked, false) = false
          AND UPPER(TRIM(r.roleName)) = 'CANDIDATE_COORDINATOR'
        """)
    boolean existsActiveCandidateCoordinator(
            @Param("personId") Long personId
    );

    // Added by Shweta - 2026-12-02
    // locking the active coordinator user rows for the duration of allocation.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"person"})
    @Query("""
     SELECT u
      FROM User u
      WHERE u.isActive = true
        AND COALESCE(u.isLocked, false) = false
        AND EXISTS (
            SELECT ur.userRoleId
             FROM UserRole ur
             JOIN ur.role r
         WHERE ur.user = u
             AND UPPER(TRIM(r.roleName)) = 'CANDIDATE_COORDINATOR'
      )
      ORDER BY u.person.personId
      """)
    List<User> findActiveCandidateCoordinatorsForUpdate();
}