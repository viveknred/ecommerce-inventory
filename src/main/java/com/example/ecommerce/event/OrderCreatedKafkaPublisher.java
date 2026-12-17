package com.example.ecommerce.event;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.example.ecommerce.config.AsyncConfig;
import com.example.ecommerce.config.KafkaConfig;

@Component
public class OrderCreatedKafkaPublisher {

    private final KafkaJsonPublisher publisher;

    public OrderCreatedKafkaPublisher(KafkaJsonPublisher publisher) {
        this.publisher = publisher;
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishAfterCommit(OrderCreatedEvent event) {
        publisher.publish(
                KafkaConfig.ORDER_CREATED_TOPIC,
                String.valueOf(event.getOrderId()),
                event
        );
    }
}
