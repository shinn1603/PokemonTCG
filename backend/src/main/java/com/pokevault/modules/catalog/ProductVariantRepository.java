package com.pokevault.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    Optional<ProductVariant> findBySku(String sku);
    boolean existsBySku(String sku);

    @Query("SELECT v FROM ProductVariant v JOIN FETCH v.product p " +
            "WHERE v.active = true AND p.active = true AND v.availableStock <= v.lowStockThreshold " +
            "AND (p.productType <> com.pokevault.modules.catalog.ProductType.GRADED OR v.availableStock = 0) " +
            "ORDER BY v.availableStock ASC")
    List<ProductVariant> findLowStockVariants();

    @Query("SELECT DISTINCT v.language FROM ProductVariant v JOIN v.product p WHERE v.active = true AND p.active = true AND v.language IS NOT NULL AND v.language <> 'NA' ORDER BY v.language")
    List<String> findDistinctLanguages();

    @Query("SELECT DISTINCT v.cardCondition FROM ProductVariant v JOIN v.product p WHERE v.active = true AND p.active = true AND v.cardCondition IS NOT NULL ORDER BY v.cardCondition")
    List<String> findDistinctConditions();

    @Query("SELECT DISTINCT v.gradingCompany FROM ProductVariant v JOIN v.product p WHERE v.active = true AND p.active = true AND v.gradingCompany IS NOT NULL AND v.gradingCompany <> '' ORDER BY v.gradingCompany")
    List<String> findDistinctGradingCompanies();

    @Query("SELECT DISTINCT m.rarity FROM CardMetadata m JOIN m.product p WHERE p.active = true AND m.rarity IS NOT NULL AND m.rarity <> '' ORDER BY m.rarity")
    List<String> findDistinctRarities();
}
