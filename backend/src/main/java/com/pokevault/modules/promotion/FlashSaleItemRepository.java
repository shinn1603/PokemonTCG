package com.pokevault.modules.promotion;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface FlashSaleItemRepository extends JpaRepository<FlashSaleItem, Long> {

    @Query("SELECT i FROM FlashSaleItem i JOIN i.flashSale fs " +
            "WHERE i.variant.id = :variantId AND fs.active = true " +
            "AND fs.startTime <= :now AND fs.endTime >= :now AND i.soldCount < i.totalQuota")
    Optional<FlashSaleItem> findActiveByVariantId(@Param("variantId") Long variantId, @Param("now") LocalDateTime now);

    boolean existsByVariantId(Long variantId);
}
