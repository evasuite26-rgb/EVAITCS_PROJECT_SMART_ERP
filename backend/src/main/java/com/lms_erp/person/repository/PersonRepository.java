package com.lms_erp.person.repository;

import com.lms_erp.person.entity.Person;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;


@Repository
public interface PersonRepository
        extends JpaRepository<Person, Long> {


    @Lock(LockModeType.PESSIMISTIC_WRITE)

    @Query("""
            SELECT p
            FROM Person p
            WHERE p.personId = :personId
            """)

    Optional<Person> findByIdForUpdate(

            @Param("personId")
            Long personId
    );

}