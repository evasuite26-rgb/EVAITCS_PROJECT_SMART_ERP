package com.lms_erp.sales.repository;
import com.lms_erp.sales.entity.SalesClientContact;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface SalesClientContactRepository extends JpaRepository<SalesClientContact,Long> {
 List<SalesClientContact> findByClientSalesClientIdAndSalesContactActiveTrueOrderBySalesContactNameAsc(Long clientId);
 boolean existsByClientSalesClientIdAndSalesContactEmailIgnoreCase(Long clientId,String email);
}
