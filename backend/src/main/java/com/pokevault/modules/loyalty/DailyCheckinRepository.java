package com.pokevault.modules.loyalty;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DailyCheckinRepository extends JpaRepository<DailyCheckin, Long> {
    boolean existsByUserIdAndCheckinDate(Long userId, LocalDate date);
    Optional<DailyCheckin> findTopByUserIdOrderByCheckinDateDesc(Long userId);
    List<DailyCheckin> findTop14ByUserIdOrderByCheckinDateDesc(Long userId);
    long countByUserId(Long userId);
}
