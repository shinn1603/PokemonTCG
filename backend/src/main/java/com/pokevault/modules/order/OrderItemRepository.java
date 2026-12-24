package com.pokevault.modules.order;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    Optional<OrderItem> findByIdAndOrderUserId(Long id, Long userId);
    boolean existsByProductId(Long productId);
    boolean existsByVariantId(Long variantId);
    boolean existsByFlashSaleItemIdIn(List<Long> flashSaleItemIds);
}
