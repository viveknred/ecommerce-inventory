package com.example.ecommerce.event;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.example.ecommerce.config.KafkaConfig;
import com.example.ecommerce.service.OrderEmailComposer;

import tools.jackson.databind.ObjectMapper;

/** Queues the customer email for every fulfilment status change. */
@Component
public class OrderItemStatusKafkaListener {

    private final ObjectMapper objectMapper;
    private final OrderEmailComposer composer;
    private final KafkaJsonPublisher publisher;

    public OrderItemStatusKafkaListener(
            ObjectMapper objectMapper,
            OrderEmailComposer composer,
            KafkaJsonPublisher publisher) {
        this.objectMapper = objectMapper;
        this.composer = composer;
        this.publisher = publisher;
    }

    @KafkaListener(
            topics = KafkaConfig.ORDER_ITEM_STATUS_TOPIC,
            groupId = "ecommerce-order-status-events",
            properties = "auto.offset.reset=latest"
    )
    public void handle(String message) {
        OrderItemStatusChangedEvent event =
                objectMapper.readValue(message, OrderItemStatusChangedEvent.class);

        publisher.publish(
                KafkaConfig.EMAIL_TOPIC,
                String.valueOf(event.orderId()),
                composer.statusChangeForCustomer(event)
        );
    }
}
