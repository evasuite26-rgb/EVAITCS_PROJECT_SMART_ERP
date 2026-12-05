package com.lms_erp.employee.repository;

import com.lms_erp.employee.entity.EmployeeUpdateHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EmployeeUpdateHistoryRepository
        extends JpaRepository<EmployeeUpdateHistory, Long> {

    @Query("""
            SELECT h
            FROM EmployeeUpdateHistory h
            LEFT JOIN FETCH h.changedBy cb
            LEFT JOIN FETCH cb.person
            WHERE h.employee.personId = :personId
            ORDER BY h.changedAt DESC, h.historyId DESC
            """)
    List<EmployeeUpdateHistory> findHistoryByEmployeePersonId(
            @Param("personId") Long personId
    );
}
