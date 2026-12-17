package com.example.ecommerce.dto;

import java.math.BigDecimal;

/**
 * @param totalProducts  active products in the vendor's catalogue
 * @param lowStockAlerts active products with fewer than 5 units
 * @param pendingOrders  distinct orders with items still to be dispatched
 * @param totalRevenue   value of the vendor's DELIVERED line items
 */
public record VendorDashboardResponse(
        long totalProducts,
        long lowStockAlerts,
        long pendingOrders,
        BigDecimal totalRevenue) {
}
