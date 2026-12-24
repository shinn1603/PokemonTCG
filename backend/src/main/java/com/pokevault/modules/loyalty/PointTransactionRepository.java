package com.pokevault.modules.loyalty;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PointTransactionRepository extends JpaRepository<PointTransaction, Long> {
    List<PointTransaction> findTop50ByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM PointTransaction t WHERE t.user.id = :userId")
    Long sumBalanceByUserId(@Param("userId") Long userId);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM PointTransaction t WHERE t.user.id = :userId AND t.amount > 0")
    Long sumEarnedByUserId(@Param("userId") Long userId);

    @Query("SELECT COALESCE(SUM(ABS(t.amount)), 0) FROM PointTransaction t WHERE t.user.id = :userId AND t.amount < 0")
    Long sumSpentByUserId(@Param("userId") Long userId);
}
