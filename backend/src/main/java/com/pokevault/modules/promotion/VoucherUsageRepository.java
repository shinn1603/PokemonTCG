package com.pokevault.modules.promotion;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VoucherUsageRepository extends JpaRepository<VoucherUsage, Long> {
    long countByVoucherIdAndUserIdAndStatus(Long voucherId, Long userId, String status);
    List<VoucherUsage> findByOrderIdAndStatus(Long orderId, String status);
    boolean existsByVoucherId(Long voucherId);
}
