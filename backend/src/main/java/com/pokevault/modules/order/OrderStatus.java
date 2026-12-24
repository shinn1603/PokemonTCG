package com.pokevault.modules.order;

import java.util.Set;

public enum OrderStatus {
    PENDING_PAYMENT,
    PENDING_CONFIRM,
    CONFIRMED,
    PACKING,
    SHIPPING,
    DELIVERED,
    COMPLETED,
    CANCELLED,
    RETURN_REQUESTED,
    RETURN_APPROVED,
    RETURN_REJECTED,
    REFUNDED;

    public Set<OrderStatus> allowedNext() {
        return switch (this) {
            case PENDING_PAYMENT -> Set.of(PENDING_CONFIRM, CONFIRMED, CANCELLED);
            case PENDING_CONFIRM -> Set.of(CONFIRMED, CANCELLED);
            case CONFIRMED -> Set.of(PACKING, CANCELLED);
            case PACKING -> Set.of(SHIPPING, CANCELLED);
            case SHIPPING -> Set.of(DELIVERED);
            case DELIVERED -> Set.of(COMPLETED, RETURN_REQUESTED);
            case RETURN_REQUESTED -> Set.of(RETURN_APPROVED, RETURN_REJECTED);
            case RETURN_APPROVED -> Set.of(REFUNDED);
            case RETURN_REJECTED -> Set.of(COMPLETED);
            case COMPLETED, CANCELLED, REFUNDED -> Set.of();
        };
    }

    public boolean canTransitionTo(OrderStatus next) {
        return allowedNext().contains(next);
    }
}
