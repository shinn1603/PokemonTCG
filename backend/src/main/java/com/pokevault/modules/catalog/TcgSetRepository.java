package com.pokevault.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TcgSetRepository extends JpaRepository<TcgSet, Long> {
    Optional<TcgSet> findByCodeIgnoreCase(String code);
    List<TcgSet> findAllByOrderByReleaseDateDesc();
}
