package com.example.ecommerce.service;

import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.ecommerce.dto.VendorDashboardResponse;
import com.example.ecommerce.entity.OrderItemStatus;
import com.example.ecommerce.repository.OrderItemRepository;
import com.example.ecommerce.repository.ProductRepository;
import com.example.ecommerce.security.CurrentUserService;

@Service
public class VendorDashboardService {

    private static final int LOW_STOCK_LIMIT = 5;

    private static final Set<OrderItemStatus> PENDING =
            Set.of(OrderItemStatus.PLACED, OrderItemStatus.PACKED);

    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;
    private final CurrentUserService currentUserService;

    public VendorDashboardService(
            ProductRepository productRepository,
            OrderItemRepository orderItemRepository,
            CurrentUserService currentUserService) {
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public VendorDashboardResponse getSummary() {

        Long vendorId = currentUserService.requireCurrentVendorId();

        return new VendorDashboardResponse(
                productRepository.countByVendorIdAndIsActiveTrue(vendorId),
                productRepository.countByVendorIdAndIsActiveTrueAndStockLessThan(vendorId, LOW_STOCK_LIMIT),
                orderItemRepository.countOrdersWithStatus(vendorId, PENDING),
                orderItemRepository.sumLineTotals(vendorId, OrderItemStatus.DELIVERED)
        );
    }
}
