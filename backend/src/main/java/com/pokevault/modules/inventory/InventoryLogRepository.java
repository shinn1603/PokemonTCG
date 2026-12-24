package com.pokevault.modules.inventory;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InventoryLogRepository extends JpaRepository<InventoryLog, Long> {
    List<InventoryLog> findTop50ByVariantIdOrderByCreatedAtDesc(Long variantId);
    List<InventoryLog> findTop100ByOrderByCreatedAtDesc();
    boolean existsByVariantId(Long variantId);
}
