package com.example.ecommerce.dto;

import java.time.LocalDateTime;

import com.example.ecommerce.entity.OrderStatus;

public record OrderStatusNotification(
        Long orderId,
        OrderStatus oldStatus,
        OrderStatus newStatus,
        LocalDateTime timestamp) {
}