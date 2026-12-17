package com.example.ecommerce.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.TopicPartition;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.kafka.KafkaException;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.KafkaAdmin;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaConfig {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(KafkaConfig.class);

    public static final String ORDER_CREATED_TOPIC =
            "order-created";

    public static final String ORDER_ITEM_STATUS_TOPIC =
            "order-item-status-changed";

    public static final String EMAIL_TOPIC =
            "email-notifications";

    public static final String DEAD_LETTER_SUFFIX =
            ".DLT";

    @Bean
    public NewTopic orderCreatedTopic() {

        return topic(ORDER_CREATED_TOPIC);
    }

    @Bean
    public KafkaAdmin.NewTopics vendorPortalTopics() {

        return new KafkaAdmin.NewTopics(
                topic(ORDER_ITEM_STATUS_TOPIC),
                topic(EMAIL_TOPIC),
                topic(ORDER_CREATED_TOPIC + DEAD_LETTER_SUFFIX),
                topic(ORDER_ITEM_STATUS_TOPIC + DEAD_LETTER_SUFFIX),
                topic(EMAIL_TOPIC + DEAD_LETTER_SUFFIX)
        );
    }

    /**
     * A failing record is retried twice, then parked on {@code <topic>.DLT} so
     * it neither blocks the topic nor gets lost.
     */
    @Bean
    public DefaultErrorHandler kafkaErrorHandler(
            KafkaTemplate<?, ?> kafkaTemplate) {

        DeadLetterPublishingRecoverer deadLetters =
                new DeadLetterPublishingRecoverer(
                        kafkaTemplate,
                        (message, ex) -> new TopicPartition(
                                message.topic() + DEAD_LETTER_SUFFIX,
                                message.partition()
                        )
                );

        DefaultErrorHandler handler =
                new DefaultErrorHandler(
                        (message, ex) -> {
                            LOGGER.error(
                                    "Giving up on {} offset {}, moving it to {}{}: {}",
                                    message.topic(),
                                    message.offset(),
                                    message.topic(),
                                    DEAD_LETTER_SUFFIX,
                                    NestedExceptionUtils
                                            .getMostSpecificCause(ex)
                                            .getMessage()
                            );
                            deadLetters.accept(message, ex);
                        },
                        new FixedBackOff(2000L, 2L)
                );

        // Listeners log their own one-line failures; skip the stack trace that
        // would otherwise be printed for every retry.
        handler.setLogLevel(KafkaException.Level.DEBUG);

        return handler;
    }

    private static NewTopic topic(String name) {

        return TopicBuilder
                .name(name)
                .partitions(1)
                .replicas(1)
                .build();
    }
}
