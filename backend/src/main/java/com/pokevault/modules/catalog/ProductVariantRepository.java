package com.pokevault.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    Optional<ProductVariant> findBySku(String sku);
    boolean existsBySku(String sku);

    @Query("SELECT v FROM ProductVariant v JOIN FETCH v.product p WHERE v.active = true AND v.availableStock <= v.lowStockThreshold ORDER BY v.availableStock ASC")
    List<ProductVariant> findLowStockVariants();
}
