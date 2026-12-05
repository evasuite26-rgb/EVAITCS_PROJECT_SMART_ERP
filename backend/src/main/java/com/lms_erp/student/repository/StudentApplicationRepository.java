package com.lms_erp.student.repository;

import com.lms_erp.person.entity.Person;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;
import java.util.List;
import java.util.Optional;

public interface StudentApplicationRepository extends JpaRepository<StudentApplication, Long> {

    Optional<StudentApplication> findByPerson(Person person);

    Optional<StudentApplication> findByPersonPersonId(Long personId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select sa from StudentApplication sa where sa.person.personId = :personId")
    Optional<StudentApplication> findByPersonPersonIdForUpdate(@Param("personId") Long personId);

    List<StudentApplication> findByApplicationStage(ApplicationStageMaster applicationStage);

    @Query("""
    SELECT sa
    FROM StudentApplication sa
    JOIN sa.person p
    LEFT JOIN sa.applicationStage ast
    WHERE sa.counselor.personId = :counselorPersonId
    AND (
        :search IS NULL
        OR :search = ''
        OR LOWER(
            CONCAT(
                COALESCE(p.firstName, ''),
                ' ',
                COALESCE(p.middleName, ''),
                ' ',
                COALESCE(p.lastName, '')
            )
        ) LIKE LOWER(CONCAT(:search, '%'))
        OR EXISTS (
            SELECT pc.contactId
            FROM PersonContact pc
            WHERE pc.person.personId = p.personId
            AND UPPER(pc.contactType.contactTypeName) IN (
                'PRIMARY_EMAIL',
                'ALTERNATE_EMAIL'
            )
            AND LOWER(pc.contactValue) LIKE LOWER(CONCAT(:search, '%'))
        )
    )
    AND (
        :status IS NULL
        OR :status = ''
        OR UPPER(ast.applicationStageName) = UPPER(:status)
    )
    ORDER BY sa.createdAt DESC, sa.personId DESC
    """)
    List<StudentApplication> findCounselorStudents(
            @Param("counselorPersonId") Long counselorPersonId,
            @Param("search") String search,
            @Param("status") String status,
            Pageable pageable
    );
    List<StudentApplication> findByApplicationStageApplicationStageName(String applicationStageName);

    // Added by Shweta - 2026-11-19
    @Query("""
    SELECT COUNT(sa)
    FROM StudentApplication sa
    WHERE sa.counselor.personId = :personId
      AND sa.appliedDate >= :fromDate
      AND sa.appliedDate <= :toDate
    """)
    long countApplicationsForCounsellorInPeriod(
            @Param("personId") Long personId,
            @Param("fromDate") java.time.LocalDate fromDate,
            @Param("toDate") java.time.LocalDate toDate
    );

    @Query("""
    SELECT COUNT(sa)
    FROM StudentApplication sa
    WHERE sa.counselor.personId = :personId
      AND sa.appliedDate >= :fromDate
      AND sa.appliedDate <= :toDate
      AND sa.admissionDate IS NOT NULL
      AND sa.admissionDate <= :toDate
    """)
    long countAdmissionsForCounsellorInPeriod(
            @Param("personId") Long personId,
            @Param("fromDate") java.time.LocalDate fromDate,
            @Param("toDate") java.time.LocalDate toDate
    );


    // Added by Shweta - 2026-11-20
    @Query("""
        SELECT UPPER(sa.applicationStage.applicationStageName), COUNT(sa)
        FROM StudentApplication sa
        GROUP BY UPPER(sa.applicationStage.applicationStageName)
        """)
    List<Object[]> countCandidatesByCurrentStage();

    @Query("""
        SELECT sa.applicationStage.applicationStageName, COUNT(sa)
        FROM StudentApplication sa
        GROUP BY sa.applicationStage.applicationStageName
        ORDER BY sa.applicationStage.applicationStageName
        """)
    List<Object[]> getCandidateStageDistribution();

    // Added by Shweta - 2026-11-20
    long countByAppliedDateBetween(
            java.time.LocalDate fromDate,
            java.time.LocalDate toDate
    );
    // Added by Shweta - 2026-11-21
// Fetch candidate names grouped by their current application stage.
    @Query("""
    SELECT
        UPPER(sa.applicationStage.applicationStageName),
        CONCAT(
            COALESCE(p.firstName, ''),
            CASE
                WHEN p.middleName IS NOT NULL AND p.middleName <> ''
                THEN CONCAT(' ', p.middleName)
                ELSE ''
            END,
            CASE
                WHEN p.lastName IS NOT NULL AND p.lastName <> ''
                THEN CONCAT(' ', p.lastName)
                ELSE ''
            END
        )
    FROM StudentApplication sa
    JOIN sa.person p
    WHERE sa.applicationStage IS NOT NULL
    ORDER BY UPPER(sa.applicationStage.applicationStageName),
             p.firstName,
             p.lastName
    """)
    List<Object[]> findCandidateNamesByCurrentStage();

    // Added by Shweta - 2026-11-25
    // Executive candidate list: latest applications first, optional stage.
    @Query(value = """
            SELECT sa
            FROM StudentApplication sa
            WHERE sa.applicationStage IS NOT NULL
              AND (:stage IS NULL
                   OR sa.applicationStage.applicationStageName = :stage)
            ORDER BY sa.createdAt DESC, sa.personId DESC
            """,
            countQuery = """
            SELECT COUNT(sa)
            FROM StudentApplication sa
            WHERE sa.applicationStage IS NOT NULL
              AND (:stage IS NULL
                   OR sa.applicationStage.applicationStageName = :stage)
            """)
    Page<StudentApplication> findForExecutiveCandidateList(
            @Param("stage") String stage,
            Pageable pageable
    );
}