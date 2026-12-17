package com.example.ecommerce.event;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.example.ecommerce.config.AsyncConfig;
import com.example.ecommerce.config.KafkaConfig;

@Component
public class OrderItemStatusKafkaPublisher {

    private final KafkaJsonPublisher publisher;

    public OrderItemStatusKafkaPublisher(KafkaJsonPublisher publisher) {
        this.publisher = publisher;
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishAfterCommit(OrderItemStatusChangedEvent event) {
        publisher.publish(
                KafkaConfig.ORDER_ITEM_STATUS_TOPIC,
                String.valueOf(event.orderId()),
                event
        );
    }
}
