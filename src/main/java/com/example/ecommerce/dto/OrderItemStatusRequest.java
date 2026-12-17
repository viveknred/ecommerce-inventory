package com.example.ecommerce.dto;

import com.example.ecommerce.entity.OrderItemStatus;

import jakarta.validation.constraints.NotNull;

public record OrderItemStatusRequest(@NotNull OrderItemStatus status) {
}
