package com.pokevault.modules.storefront;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StoreSettingRepository extends JpaRepository<StoreSetting, String> {
    List<StoreSetting> findAllByOrderByGroupNameAscSettingKeyAsc();
}
