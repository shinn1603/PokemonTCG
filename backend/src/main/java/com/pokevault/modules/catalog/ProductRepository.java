package com.pokevault.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    Optional<Product> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsByTcgSetId(Long setId);
    long countByActiveTrue();
    List<Product> findTop3ByActiveTrueAndFeaturedTrueOrderBySoldCountDesc();

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN p.cardMetadata m LEFT JOIN p.tcgSet s " +
            "WHERE p.active = true AND (" +
            "LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%')) " +
            "OR LOWER(COALESCE(m.cardNumber, '')) LIKE LOWER(CONCAT('%', :q, '%')) " +
            "OR LOWER(COALESCE(s.name, '')) LIKE LOWER(CONCAT('%', :q, '%')))")
    List<Product> searchAutocomplete(@Param("q") String q);
}
