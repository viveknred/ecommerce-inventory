package com.example.ecommerce.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.ecommerce.dto.VendorOrderItemResponse;
import com.example.ecommerce.entity.Order;
import com.example.ecommerce.entity.OrderItem;
import com.example.ecommerce.entity.OrderItemStatus;
import com.example.ecommerce.entity.OrderStatus;
import com.example.ecommerce.event.OrderItemStatusChangedEvent;
import com.example.ecommerce.exception.InvalidStateTransitionException;
import com.example.ecommerce.exception.ResourceNotFoundException;
import com.example.ecommerce.repository.OrderItemRepository;
import com.example.ecommerce.repository.OrderRepository;
import com.example.ecommerce.security.CurrentUserService;

/** Per-vendor fulfilment of order line items. */
@Service
public class OrderFulfillmentService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductService productService;
    private final CurrentUserService currentUserService;
    private final OrderNotificationService orderNotificationService;
    private final AuditService auditService;
    private final ApplicationEventPublisher eventPublisher;

    public OrderFulfillmentService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ProductService productService,
            CurrentUserService currentUserService,
            OrderNotificationService orderNotificationService,
            AuditService auditService,
            ApplicationEventPublisher eventPublisher) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productService = productService;
        this.currentUserService = currentUserService;
        this.orderNotificationService = orderNotificationService;
        this.auditService = auditService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public Page<VendorOrderItemResponse> getOwnItems(OrderItemStatus status, Pageable pageable) {
        return orderItemRepository
                .findForVendor(currentUserService.requireCurrentVendorId(), status, pageable)
                .map(VendorOrderItemResponse::from);
    }

    @Transactional
    public VendorOrderItemResponse updateOwnItemStatus(Long itemId, OrderItemStatus newStatus) {

        Long vendorId = currentUserService.requireCurrentVendorId();

        Long orderId = orderItemRepository
                .findOrderIdByItemId(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Order item not found with id: " + itemId));

        // Locking the order and its items serialises concurrent updates, so a
        // double cancel cannot restore stock twice.
        Order order = lockOrder(orderId);
        List<OrderItem> items = lockItems(orderId);

        OrderItem item = items.stream()
                .filter(candidate -> candidate.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Order item not found with id: " + itemId));

        if (item.getVendor() == null || !item.getVendor().getId().equals(vendorId)) {
            throw new AccessDeniedException(
                    "Order item " + itemId + " belongs to another vendor and cannot be updated by your account");
        }

        if (newStatus == OrderItemStatus.CANCELLED && item.getStatus().canTransitionTo(newStatus)) {
            reduceUnpaidTotal(order, items, item);
        }

        transition(item, newStatus);
        syncOrderStatus(order, items);

        return VendorOrderItemResponse.from(item);
    }

    /**
     * Moves one item along its lifecycle, restoring stock on cancellation.
     *
     * @throws InvalidStateTransitionException (422) for backward or skipped moves
     */
    void transition(OrderItem item, OrderItemStatus newStatus) {

        OrderItemStatus oldStatus = item.getStatus();

        if (!oldStatus.canTransitionTo(newStatus)) {
            throw new InvalidStateTransitionException(
                    "Order item " + item.getId() + " cannot move from " + oldStatus + " to " + newStatus);
        }

        item.changeStatus(newStatus);

        if (newStatus == OrderItemStatus.CANCELLED) {
            productService.adjustStock(item.getProduct().getId(), item.getQuantity());
        }

        auditService.log(
                "OrderItem",
                "ITEM_STATUS_UPDATE",
                Map.of(
                        "orderId", item.getOrder().getId(),
                        "orderItemId", item.getId(),
                        "oldStatus", oldStatus,
                        "newStatus", newStatus
                )
        );

        eventPublisher.publishEvent(OrderItemStatusChangedEvent.of(item, oldStatus));
    }

    Order lockOrder(Long orderId) {
        return orderRepository
                .findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
    }

    List<OrderItem> lockItems(Long orderId) {
        return orderItemRepository.findByOrderIdForUpdate(orderId);
    }

    /**
     * Takes a cancelled item off an order that has not been paid yet, keeping
     * any coupon discount proportional.
     */
    private void reduceUnpaidTotal(Order order, List<OrderItem> items, OrderItem cancelled) {

        BigDecimal before = items.stream()
                .filter(item -> item.getStatus() != OrderItemStatus.CANCELLED)
                .map(OrderItem::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal after = before.subtract(cancelled.lineTotal());

        if (order.getStatus() == OrderStatus.PENDING && after.signum() > 0) {
            order.setTotalAmount(
                    order.getTotalAmount().multiply(after).divide(before, 2, RoundingMode.HALF_UP));
        }
    }

    /**
     * Rolls item states up to the order: cancelled once every item is, shipped
     * once a paid order has nothing left to dispatch. An unpaid order is never
     * marked shipped because that would make it impossible to pay.
     */
    private void syncOrderStatus(Order order, List<OrderItem> items) {

        OrderStatus oldStatus = order.getStatus();
        List<OrderItem> remaining = items.stream()
                .filter(item -> item.getStatus() != OrderItemStatus.CANCELLED)
                .toList();

        if (remaining.isEmpty()) {
            order.setStatus(OrderStatus.CANCELLED);
        } else if (oldStatus == OrderStatus.PAID
                && remaining.stream().allMatch(item -> item.getStatus().isDispatched())) {
            order.setStatus(OrderStatus.SHIPPED);
        }

        if (order.getStatus() != oldStatus) {
            orderNotificationService.notifyStatusChange(order.getId(), oldStatus, order.getStatus());
        }
    }
}
