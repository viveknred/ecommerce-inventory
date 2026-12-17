package com.example.ecommerce.service;

import java.time.LocalDateTime;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.example.ecommerce.config.AsyncConfig;
import com.example.ecommerce.dto.VendorNewOrderNotification;
import com.example.ecommerce.event.OrderCreatedEvent;
import com.example.ecommerce.event.OrderCreatedItem;
import com.example.ecommerce.repository.UserRepository;

/**
 * Live "new order" alert for vendors, sent to each vendor account's private
 * {@code /user/queue/vendor-orders} so no other client can listen in.
 */
@Component
public class VendorOrderNotifier {

    public static final String DESTINATION = "/queue/vendor-orders";

    private final SimpMessagingTemplate messagingTemplate;
    private final UserRepository userRepository;

    public VendorOrderNotifier(SimpMessagingTemplate messagingTemplate, UserRepository userRepository) {
        this.messagingTemplate = messagingTemplate;
        this.userRepository = userRepository;
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderCreated(OrderCreatedEvent event) {

        event.itemsByVendor().forEach((vendorId, items) -> {

            VendorNewOrderNotification notification =
                    new VendorNewOrderNotification(
                            event.getOrderId(),
                            items.stream().map(OrderCreatedItem::getProductName).toList(),
                            OrderCreatedItem.total(items),
                            LocalDateTime.now()
                    );

            userRepository.findByVendorId(vendorId).forEach(user ->
                    messagingTemplate.convertAndSendToUser(
                            user.getEmail(),
                            DESTINATION,
                            notification
                    ));
        });
    }
}
