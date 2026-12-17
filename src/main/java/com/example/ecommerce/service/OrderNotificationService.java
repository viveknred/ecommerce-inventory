package com.example.ecommerce.service;

import java.time.LocalDateTime;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.example.ecommerce.dto.OrderStatusNotification;
import com.example.ecommerce.entity.OrderStatus;

@Service
public class OrderNotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    public OrderNotificationService(
            SimpMessagingTemplate messagingTemplate) {

        this.messagingTemplate = messagingTemplate;
    }

    public void notifyStatusChange(
            Long orderId,
            OrderStatus oldStatus,
            OrderStatus newStatus) {

        OrderStatusNotification notification =
                new OrderStatusNotification(
                        orderId,
                        oldStatus,
                        newStatus,
                        LocalDateTime.now()
                );

        System.out.println(
                "[WebSocket] Sending order status update: "
                        + notification
        );

        messagingTemplate.convertAndSend(
                "/topic/orders/" + orderId,
                notification
        );
    }
}