package com.example.ecommerce.event;

import java.math.BigDecimal;

import com.example.ecommerce.entity.OrderItem;
import com.example.ecommerce.entity.OrderItemStatus;

/** Published inside the transaction; listeners act only once it has committed. */
public record OrderItemStatusChangedEvent(
        Long orderId,
        Long orderItemId,
        Long vendorId,
        String vendorName,
        Long productId,
        String productName,
        Integer quantity,
        BigDecimal lineTotal,
        String customerEmail,
        OrderItemStatus oldStatus,
        OrderItemStatus newStatus) {

    public static OrderItemStatusChangedEvent of(OrderItem item, OrderItemStatus oldStatus) {
        return new OrderItemStatusChangedEvent(
                item.getOrder().getId(),
                item.getId(),
                item.getVendor() != null ? item.getVendor().getId() : null,
                item.getVendor() != null ? item.getVendor().getBusinessName() : "Marketplace seller",
                item.getProduct().getId(),
                item.getProduct().getName(),
                item.getQuantity(),
                item.lineTotal(),
                item.getOrder().getUser().getEmail(),
                oldStatus,
                item.getStatus()
        );
    }
}
