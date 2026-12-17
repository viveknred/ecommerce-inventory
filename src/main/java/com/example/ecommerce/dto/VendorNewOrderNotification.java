package com.example.ecommerce.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Pushed over WebSocket to a vendor when an order containing its products arrives. */
public record VendorNewOrderNotification(
        Long orderId,
        List<String> products,
        BigDecimal total,
        LocalDateTime placedAt) {
}
