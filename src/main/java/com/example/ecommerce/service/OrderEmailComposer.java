package com.example.ecommerce.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Component;

import com.example.ecommerce.dto.EmailMessage;
import com.example.ecommerce.entity.Vendor;
import com.example.ecommerce.event.OrderCreatedEvent;
import com.example.ecommerce.event.OrderCreatedItem;
import com.example.ecommerce.event.OrderItemStatusChangedEvent;

/** Wording of the order emails. */
@Component
public class OrderEmailComposer {

    public EmailMessage newOrderForVendor(
            Vendor vendor,
            OrderCreatedEvent event,
            List<OrderCreatedItem> items) {

        StringBuilder lines = new StringBuilder();
        BigDecimal total = BigDecimal.ZERO;

        for (OrderCreatedItem item : items) {
            lines.append("  - ")
                    .append(item.getProductName())
                    .append(" x ")
                    .append(item.getQuantity())
                    .append("  INR ")
                    .append(item.lineTotal())
                    .append('\n');
            total = total.add(item.lineTotal());
        }

        return new EmailMessage(
                vendor.getSupportEmail(),
                "New order #" + event.getOrderId() + " received",
                """
                Hello %s,

                %s has placed an order containing your products:

                %s
                Your total: INR %s

                Open the vendor portal to fulfil it.
                """.formatted(vendor.getBusinessName(), event.getUserEmail(), lines, total)
        );
    }

    public EmailMessage statusChangeForCustomer(OrderItemStatusChangedEvent event) {

        String headline = switch (event.newStatus()) {
            case PLACED -> "Your order has been placed";
            case PACKED -> "Your order has been packed";
            case SHIPPED -> "Your order has been shipped";
            case OUT_FOR_DELIVERY -> "Out for delivery";
            case DELIVERED -> "Delivered";
            case CANCELLED -> "Your order has been cancelled";
        };

        return new EmailMessage(
                event.customerEmail(),
                headline + " - order #" + event.orderId(),
                """
                Hello,

                %s.

                Order:    #%s
                Item:     %s x %s
                Sold by:  %s
                Status:   %s

                Other items in the same order may be updated separately by their own sellers.
                """.formatted(
                        headline,
                        event.orderId(),
                        event.productName(),
                        event.quantity(),
                        event.vendorName(),
                        event.newStatus()
                )
        );
    }
}
