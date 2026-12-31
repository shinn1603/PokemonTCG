package com.pokevault.modules.storefront;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StorePolicyRepository extends JpaRepository<StorePolicy, Long> {
    List<StorePolicy> findByActiveTrueOrderBySortOrderAscIdAsc();
    List<StorePolicy> findAllByOrderBySortOrderAscIdAsc();
    Optional<StorePolicy> findBySlug(String slug);
}
