package com.pokevault.modules.promotion;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FlashSaleRepository extends JpaRepository<FlashSale, Long> {
    List<FlashSale> findAllByOrderByStartTimeDesc();
}
