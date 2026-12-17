package com.example.ecommerce.repository;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.ecommerce.entity.OrderItem;
import com.example.ecommerce.entity.OrderItemStatus;
import com.example.ecommerce.entity.OrderStatus;

import jakarta.persistence.LockModeType;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);

    /**
     * Phase 4 review gate: true when the given user has at least one order in
     * one of the supplied statuses that contains the given product.
     */
    @Query("""
            SELECT COUNT(oi) > 0
            FROM OrderItem oi
            WHERE oi.order.user.id = :userId
              AND oi.product.id = :productId
              AND oi.status <> com.example.ecommerce.entity.OrderItemStatus.CANCELLED
              AND (oi.order.status IN :statuses
                   OR oi.status = com.example.ecommerce.entity.OrderItemStatus.DELIVERED)
            """)
    boolean hasPurchasedProduct(
            @Param("userId") Long userId,
            @Param("productId") Long productId,
            @Param("statuses") Collection<OrderStatus> statuses
    );

    @Query("SELECT oi.order.id FROM OrderItem oi WHERE oi.id = :itemId")
    Optional<Long> findOrderIdByItemId(@Param("itemId") Long itemId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT oi FROM OrderItem oi WHERE oi.order.id = :orderId ORDER BY oi.id")
    List<OrderItem> findByOrderIdForUpdate(@Param("orderId") Long orderId);

    @Query(
            value = """
                    SELECT oi
                    FROM OrderItem oi
                    JOIN FETCH oi.order o
                    JOIN FETCH o.user
                    JOIN FETCH oi.product
                    WHERE oi.vendor.id = :vendorId
                      AND (:status IS NULL OR oi.status = :status)
                    """,
            countQuery = """
                    SELECT COUNT(oi)
                    FROM OrderItem oi
                    WHERE oi.vendor.id = :vendorId
                      AND (:status IS NULL OR oi.status = :status)
                    """
    )
    Page<OrderItem> findForVendor(
            @Param("vendorId") Long vendorId,
            @Param("status") OrderItemStatus status,
            Pageable pageable
    );

    @Query("""
            SELECT COUNT(DISTINCT oi.order.id)
            FROM OrderItem oi
            WHERE oi.vendor.id = :vendorId
              AND oi.status IN :statuses
            """)
    long countOrdersWithStatus(
            @Param("vendorId") Long vendorId,
            @Param("statuses") Collection<OrderItemStatus> statuses
    );

    @Query("""
            SELECT COALESCE(SUM(oi.unitPrice * oi.quantity), 0)
            FROM OrderItem oi
            WHERE oi.vendor.id = :vendorId
              AND oi.status = :status
            """)
    BigDecimal sumLineTotals(
            @Param("vendorId") Long vendorId,
            @Param("status") OrderItemStatus status
    );
}
