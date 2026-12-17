package com.example.ecommerce.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.ecommerce.entity.WebhookEventType;
import com.example.ecommerce.entity.WebhookSubscription;

public interface WebhookSubscriptionRepository extends JpaRepository<WebhookSubscription, Long> {

    List<WebhookSubscription> findByVendorIdOrderByIdDesc(Long vendorId);

    @Query("""
            SELECT w
            FROM WebhookSubscription w
            WHERE w.vendor.id = :vendorId
              AND w.isActive = true
              AND :eventType MEMBER OF w.events
            """)
    List<WebhookSubscription> findActiveFor(
            @Param("vendorId") Long vendorId,
            @Param("eventType") WebhookEventType eventType
    );
}
