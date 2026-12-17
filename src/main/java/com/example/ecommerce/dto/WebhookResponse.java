package com.example.ecommerce.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.example.ecommerce.entity.WebhookEventType;
import com.example.ecommerce.entity.WebhookSubscription;

/** The secret is only ever returned to the vendor that owns the subscription. */
public record WebhookResponse(
        Long id,
        String targetUrl,
        List<WebhookEventType> events,
        boolean active,
        String secret,
        LocalDateTime createdAt) {

    public static WebhookResponse from(WebhookSubscription subscription) {
        return new WebhookResponse(
                subscription.getId(),
                subscription.getTargetUrl(),
                subscription.getEvents().stream().sorted().toList(),
                subscription.getIsActive(),
                subscription.getSecret(),
                subscription.getCreatedAt()
        );
    }
}
