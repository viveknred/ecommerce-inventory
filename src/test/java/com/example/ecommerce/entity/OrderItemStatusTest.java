package com.example.ecommerce.entity;

import static com.example.ecommerce.entity.OrderItemStatus.*;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

class OrderItemStatusTest {

    @Test
    void allowsOnlyTheNextStep() {
        assertThat(PLACED.orderedTransitions()).isEqualTo(List.of(PACKED, SHIPPED, CANCELLED));
        assertThat(PACKED.orderedTransitions()).isEqualTo(List.of(SHIPPED));
        assertThat(SHIPPED.orderedTransitions()).isEqualTo(List.of(OUT_FOR_DELIVERY));
        assertThat(OUT_FOR_DELIVERY.orderedTransitions()).isEqualTo(List.of(DELIVERED));
    }

    @Test
    void finalStatesAreLocked() {
        assertThat(DELIVERED.allowedTransitions()).isEmpty();
        assertThat(CANCELLED.allowedTransitions()).isEmpty();
    }
}
