package com.pokevault.modules.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Optional<Order> findByOrderCode(String orderCode);
    Optional<Order> findByIdAndUserId(Long id, Long userId);
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Order> findAllByOrderByCreatedAtDesc();
    List<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status);
    List<Order> findByStatusAndPaymentExpiresAtBefore(OrderStatus status, LocalDateTime now);
    List<Order> findByStatusAndDeliveredAtBefore(OrderStatus status, LocalDateTime cutoff);
    boolean existsByUserIdAndStatusIn(Long userId, List<OrderStatus> statuses);

    @Query("SELECT COALESCE(SUM(oi.quantity), 0) FROM OrderItem oi JOIN oi.order o " +
            "WHERE o.user.id = :userId AND oi.flashSaleItemId = :fsItemId AND o.status <> com.pokevault.modules.order.OrderStatus.CANCELLED")
    long sumUserBoughtFlashSaleQty(@Param("userId") Long userId, @Param("fsItemId") Long fsItemId);
}
