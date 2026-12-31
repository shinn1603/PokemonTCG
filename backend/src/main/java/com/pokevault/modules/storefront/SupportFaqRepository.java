package com.pokevault.modules.storefront;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportFaqRepository extends JpaRepository<SupportFaq, Long> {
    List<SupportFaq> findByActiveTrueOrderBySortOrderAscIdAsc();
    List<SupportFaq> findAllByOrderBySortOrderAscIdAsc();
}
