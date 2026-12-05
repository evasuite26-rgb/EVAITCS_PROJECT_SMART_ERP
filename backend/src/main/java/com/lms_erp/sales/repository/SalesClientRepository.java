package com.lms_erp.sales.repository;
import com.lms_erp.sales.entity.SalesClient;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface SalesClientRepository extends JpaRepository<SalesClient,Long> {
 List<SalesClient> findBySalesClientActiveTrueOrderBySalesClientNameAsc();
 Optional<SalesClient> findBySalesClientNameNormalized(String name);
}
