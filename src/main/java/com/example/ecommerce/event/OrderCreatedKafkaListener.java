package com.example.ecommerce.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.example.ecommerce.config.KafkaConfig;
import com.example.ecommerce.repository.VendorRepository;
import com.example.ecommerce.service.OrderEmailComposer;

import tools.jackson.databind.ObjectMapper;

/**
 * Turns an order into one queued email per vendor. Each email is its own
 * message, so retrying one vendor's delivery never re-sends another's.
 *
 * <p>Starts from the latest offset when the group has none: replaying the
 * topic's history would email vendors about old orders.
 */
@Component
public class OrderCreatedKafkaListener {

    private static final Logger LOGGER = LoggerFactory.getLogger(OrderCreatedKafkaListener.class);

    private final ObjectMapper objectMapper;
    private final VendorRepository vendorRepository;
    private final OrderEmailComposer composer;
    private final KafkaJsonPublisher publisher;

    public OrderCreatedKafkaListener(
            ObjectMapper objectMapper,
            VendorRepository vendorRepository,
            OrderEmailComposer composer,
            KafkaJsonPublisher publisher) {
        this.objectMapper = objectMapper;
        this.vendorRepository = vendorRepository;
        this.composer = composer;
        this.publisher = publisher;
    }

    @KafkaListener(
            topics = KafkaConfig.ORDER_CREATED_TOPIC,
            groupId = "ecommerce-order-events",
            properties = "auto.offset.reset=latest"
    )
    public void handle(String message) {
        OrderCreatedEvent event = objectMapper.readValue(message, OrderCreatedEvent.class);

        event.itemsByVendor().forEach((vendorId, items) ->
                vendorRepository.findById(vendorId).ifPresent(vendor ->
                        publisher.publish(
                                KafkaConfig.EMAIL_TOPIC,
                                String.valueOf(event.getOrderId()),
                                composer.newOrderForVendor(vendor, event, items)
                        )));

        LOGGER.info("Queued vendor emails for order {}", event.getOrderId());
    }
}
