package com.pokevault.modules.promotion;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserVoucherRepository extends JpaRepository<UserVoucher, Long> {
    List<UserVoucher> findByUserIdOrderBySavedAtDesc(Long userId);
    boolean existsByUserIdAndVoucherId(Long userId, Long voucherId);
}
