package com.pokevault.modules.aftersales;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductReviewRepository extends JpaRepository<ProductReview, Long> {
    boolean existsByOrderItemId(Long orderItemId);
    List<ProductReview> findByProductIdAndStatusOrderByCreatedAtDesc(Long productId, String status);
    List<ProductReview> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<ProductReview> findAllByOrderByCreatedAtDesc();
}
