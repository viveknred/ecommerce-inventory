package com.example.ecommerce.entity;

import java.util.List;
import java.util.Set;

/**
 * Fulfilment lifecycle of a single vendor line item.
 *
 * <p>Separate from {@link OrderStatus}, which tracks payment of the order as a
 * whole: an order with items from two vendors has one payment state but two
 * independent fulfilment states.
 */
public enum OrderItemStatus {
    PLACED,
    PACKED,
    SHIPPED,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCELLED;

    /** Forward-only transitions. PACKED is optional; nothing else may be skipped. */
    public Set<OrderItemStatus> allowedTransitions() {
        return switch (this) {
            case PLACED -> Set.of(PACKED, SHIPPED, CANCELLED);
            case PACKED -> Set.of(SHIPPED);
            case SHIPPED -> Set.of(OUT_FOR_DELIVERY);
            case OUT_FOR_DELIVERY -> Set.of(DELIVERED);
            case DELIVERED, CANCELLED -> Set.of();
        };
    }

    public boolean canTransitionTo(OrderItemStatus target) {
        return allowedTransitions().contains(target);
    }

    /** Allowed targets in lifecycle order, for API responses. */
    public List<OrderItemStatus> orderedTransitions() {
        return allowedTransitions().stream().sorted().toList();
    }

    public boolean isDispatched() {
        return this == SHIPPED || this == OUT_FOR_DELIVERY || this == DELIVERED;
    }
}
