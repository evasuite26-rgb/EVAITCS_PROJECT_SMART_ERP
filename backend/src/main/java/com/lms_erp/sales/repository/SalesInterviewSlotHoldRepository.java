package com.lms_erp.sales.repository;

import com.lms_erp.sales.entity.SalesInterviewSlotHold;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface SalesInterviewSlotHoldRepository extends JpaRepository<SalesInterviewSlotHold, Long> {

 @Query("select count(h) > 0 from SalesInterviewSlotHold h where h.holdStatus = 'ACTIVE' and h.slotStart < :end and h.slotEnd > :start")
 boolean existsActiveHoldOverlap(
         @Param("start") LocalDateTime start,
         @Param("end") LocalDateTime end
 );

 @Query("select h from SalesInterviewSlotHold h where h.holdStatus = 'ACTIVE' and h.slotStart < :end and h.slotEnd > :start order by h.slotStart")
 List<SalesInterviewSlotHold> findActiveOverlapping(
         @Param("start") LocalDateTime start,
         @Param("end") LocalDateTime end
 );

 List<SalesInterviewSlotHold> findByHoldStatusOrderBySlotStartAsc(String status);

 List<SalesInterviewSlotHold> findByHoldGroupIdAndHoldStatus(String holdGroupId, String holdStatus);

 @Modifying(clearAutomatically = true, flushAutomatically = true)
 @Query("""
    update SalesInterviewSlotHold h
    set h.holdStatus = 'EXPIRED',
        h.releasedAt = :now,
        h.releaseReason = 'Slot expired automatically after its end time.'
    where h.holdStatus = 'ACTIVE'
      and h.slotEnd <= :now
    """)
 int expireActiveHolds(@Param("now") LocalDateTime now);
}