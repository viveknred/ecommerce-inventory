package com.example.ecommerce.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

/** Serialises a payload to JSON and sends it, logging instead of throwing on failure. */
@Component
public class KafkaJsonPublisher {

    private static final Logger LOGGER = LoggerFactory.getLogger(KafkaJsonPublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public KafkaJsonPublisher(KafkaTemplate<String, String> kafkaTemplate, ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publish(String topic, String key, Object payload) {
        try {
            kafkaTemplate.send(topic, key, objectMapper.writeValueAsString(payload))
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            logFailure(topic, key, ex);
                        }
                    });
        } catch (RuntimeException ex) {
            logFailure(topic, key, ex);
        }
    }

    private void logFailure(String topic, String key, Throwable ex) {
        LOGGER.error("Could not publish to Kafka topic {} (key {}): {}", topic, key, ex.getMessage());
    }
}
