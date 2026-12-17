package com.example.ecommerce.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.example.ecommerce.entity.OrderItem;
import com.example.ecommerce.entity.OrderItemStatus;

public record VendorOrderItemResponse(
        Long id,
        Long orderId,
        String customerEmail,
        Long productId,
        String productName,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal lineTotal,
        OrderItemStatus status,
        List<OrderItemStatus> allowedTransitions,
        LocalDateTime orderedAt,
        LocalDateTime updatedAt) {

    public static VendorOrderItemResponse from(OrderItem item) {
        return new VendorOrderItemResponse(
                item.getId(),
                item.getOrder().getId(),
                item.getOrder().getUser().getEmail(),
                item.getProduct().getId(),
                item.getProduct().getName(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.lineTotal(),
                item.getStatus(),
                item.getStatus().orderedTransitions(),
                item.getOrder().getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}
