package com.pokevault.modules.storefront;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShippingZoneRepository extends JpaRepository<ShippingZone, Long> {
    List<ShippingZone> findByActiveTrueOrderBySortOrderAscProvinceNameAsc();
    List<ShippingZone> findAllByOrderBySortOrderAscProvinceNameAsc();
    Optional<ShippingZone> findByProvinceNameIgnoreCase(String provinceName);
}
