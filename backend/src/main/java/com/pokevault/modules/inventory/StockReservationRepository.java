package com.pokevault.modules.inventory;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface StockReservationRepository extends JpaRepository<StockReservation, Long> {
    List<StockReservation> findByOrderIdAndStatus(Long orderId, String status);
    List<StockReservation> findByStatusAndExpiresAtBefore(String status, LocalDateTime now);
}
