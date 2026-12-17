package com.example.ecommerce.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import com.example.ecommerce.config.KafkaConfig;
import com.example.ecommerce.dto.EmailMessage;

import tools.jackson.databind.ObjectMapper;

/**
 * The only place that talks to SMTP. Runs long after the order transaction has
 * committed, so a mail outage can only ever cost the email: the failure is
 * rethrown for the shared error handler to retry and finally dead-letter.
 */
@Component
public class EmailKafkaListener {

    private static final Logger LOGGER = LoggerFactory.getLogger(EmailKafkaListener.class);

    private final ObjectMapper objectMapper;
    private final JavaMailSender mailSender;
    private final String from;

    public EmailKafkaListener(
            ObjectMapper objectMapper,
            JavaMailSender mailSender,
            @Value("${app.mail.from:no-reply@ecommerce.local}") String from) {
        this.objectMapper = objectMapper;
        this.mailSender = mailSender;
        this.from = from;
    }

    @KafkaListener(
            topics = KafkaConfig.EMAIL_TOPIC,
            groupId = "ecommerce-email-sender",
            properties = "auto.offset.reset=latest"
    )
    public void handle(String payload) {
        EmailMessage email = objectMapper.readValue(payload, EmailMessage.class);

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(email.to());
        message.setSubject(email.subject());
        message.setText(email.body());

        try {
            mailSender.send(message);
            LOGGER.info("Sent email '{}' to {}", email.subject(), email.to());
        } catch (MailException ex) {
            LOGGER.warn(
                    "Email '{}' to {} failed: {}",
                    email.subject(),
                    email.to(),
                    NestedExceptionUtils.getMostSpecificCause(ex).getMessage()
            );
            throw ex;
        }
    }
}
