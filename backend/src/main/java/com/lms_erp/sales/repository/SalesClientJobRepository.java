package com.lms_erp.sales.repository;
import com.lms_erp.sales.entity.SalesClientJob;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface SalesClientJobRepository extends JpaRepository<SalesClientJob,Long> {
 List<SalesClientJob> findByClientSalesClientIdAndSalesJobStatusOrderBySalesJobTitleAsc(Long clientId,String status);
}
