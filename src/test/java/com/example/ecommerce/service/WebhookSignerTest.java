package com.example.ecommerce.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class WebhookSignerTest {

    @Test
    void matchesAKnownHmacSha256Vector() {
        // RFC 4231, test case 2
        assertThat(WebhookSigner.sign("what do ya want for nothing?", "Jefe"))
                .isEqualTo("sha256=5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
    }
}
