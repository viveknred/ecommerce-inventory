package com.example.ecommerce.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.example.ecommerce.config.AsyncConfig;
import com.example.ecommerce.entity.OrderItemStatus;
import com.example.ecommerce.entity.WebhookEventType;
import com.example.ecommerce.entity.WebhookSubscription;
import com.example.ecommerce.event.OrderCreatedEvent;
import com.example.ecommerce.event.OrderCreatedItem;
import com.example.ecommerce.event.OrderItemStatusChangedEvent;
import com.example.ecommerce.event.StockLowWebhookEvent;
import com.example.ecommerce.repository.ProductRepository;
import com.example.ecommerce.repository.WebhookSubscriptionRepository;

import tools.jackson.databind.ObjectMapper;

/**
 * Delivers signed webhook payloads after the originating transaction commits.
 * Timeouts and error responses are logged; they can never reach the customer.
 */
@Component
public class WebhookDispatcher {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebhookDispatcher.class);
    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private final WebhookSubscriptionRepository subscriptions;
    private final ProductRepository productRepository;
    private final WebhookUrlValidator urlValidator;
    private final ObjectMapper objectMapper;

    // Redirects stay off: following one would bypass the URL validation.
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    public WebhookDispatcher(
            WebhookSubscriptionRepository subscriptions,
            ProductRepository productRepository,
            WebhookUrlValidator urlValidator,
            ObjectMapper objectMapper) {
        this.subscriptions = subscriptions;
        this.productRepository = productRepository;
        this.urlValidator = urlValidator;
        this.objectMapper = objectMapper;
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderCreated(OrderCreatedEvent event) {
        event.itemsByVendor().forEach((vendorId, items) -> {
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("orderId", event.getOrderId());
            data.put("customerEmail", event.getUserEmail());
            data.put("items", items);
            data.put("total", OrderCreatedItem.total(items));
            dispatch(vendorId, WebhookEventType.ORDER_PLACED, data);
        });
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onItemStatusChanged(OrderItemStatusChangedEvent event) {
        if (event.newStatus() == OrderItemStatus.CANCELLED && event.vendorId() != null) {
            dispatch(event.vendorId(), WebhookEventType.ORDER_CANCELLED, event);
        }
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onStockLow(StockLowWebhookEvent event) {
        productRepository.findById(event.productId())
                .filter(product -> product.getVendor() != null)
                .ifPresent(product -> {
                    Map<String, Object> data = new LinkedHashMap<>();
                    data.put("productId", product.getId());
                    data.put("productName", product.getName());
                    data.put("stock", product.getStock());
                    dispatch(product.getVendor().getId(), WebhookEventType.STOCK_LOW, data);
                });
    }

    private void dispatch(Long vendorId, WebhookEventType type, Object data) {

        List<WebhookSubscription> targets = subscriptions.findActiveFor(vendorId, type);

        if (targets.isEmpty()) {
            return;
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("id", UUID.randomUUID().toString());
        payload.put("event", type);
        payload.put("occurredAt", LocalDateTime.now());
        payload.put("data", data);

        String body = objectMapper.writeValueAsString(payload);

        targets.forEach(target -> deliver(target, type, body));
    }

    private void deliver(WebhookSubscription target, WebhookEventType type, String body) {
        try {
            URI uri = urlValidator.validate(target.getTargetUrl());

            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(TIMEOUT)
                    .header("Content-Type", "application/json")
                    .header("X-Webhook-Event", type.name())
                    .header("X-Signature-256", WebhookSigner.sign(body, target.getSecret()))
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            httpClient.sendAsync(request, HttpResponse.BodyHandlers.discarding())
                    .whenComplete((response, ex) -> {
                        if (ex != null) {
                            LOGGER.warn("Webhook {} ({}) failed: {}", target.getId(), type, ex.toString());
                        } else if (response.statusCode() >= 300) {
                            LOGGER.warn("Webhook {} ({}) was answered with HTTP {}",
                                    target.getId(), type, response.statusCode());
                        } else {
                            LOGGER.info("Webhook {} ({}) delivered", target.getId(), type);
                        }
                    });
        } catch (RuntimeException ex) {
            LOGGER.warn("Webhook {} ({}) was not sent: {}", target.getId(), type, ex.getMessage());
        }
    }
}
