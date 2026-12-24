package com.pokevault.modules.aftersales;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReturnRequestRepository extends JpaRepository<ReturnRequest, Long> {
    boolean existsByOrderIdAndStatusIn(Long orderId, List<String> statuses);
    List<ReturnRequest> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<ReturnRequest> findAllByOrderByCreatedAtDesc();
}
