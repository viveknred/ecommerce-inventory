package com.example.ecommerce.security;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

import java.security.Principal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;

class StompSecurityInterceptorTest {

    private final StompSecurityInterceptor interceptor = new StompSecurityInterceptor(
            mock(JwtService.class), mock(CustomUserDetailsService.class));

    @Test
    void orderTopicsStayPublic() {
        assertThatCode(() -> send(StompCommand.SUBSCRIBE, "/topic/orders/11", null)).doesNotThrowAnyException();
    }

    @Test
    void privateQueueNeedsASignedInSession() {
        assertThatThrownBy(() -> send(StompCommand.SUBSCRIBE, "/user/queue/vendor-orders", null))
                .isInstanceOf(MessagingException.class);
        assertThatCode(() -> send(StompCommand.SUBSCRIBE, "/user/queue/vendor-orders", () -> "v@example.com"))
                .doesNotThrowAnyException();
    }

    @ParameterizedTest
    @ValueSource(strings = {"/queue/**", "/queue/vendor-orders-user1", "/topic/**", "/topic/orders/*"})
    void wildcardAndRawQueueSubscriptionsAreRefused(String destination) {
        assertThatThrownBy(() -> send(StompCommand.SUBSCRIBE, destination, () -> "v@example.com"))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void clientsCannotPublish() {
        assertThatThrownBy(() -> send(StompCommand.SEND, "/topic/orders/11", () -> "v@example.com"))
                .isInstanceOf(MessagingException.class);
    }

    private void send(StompCommand command, String destination, Principal user) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(command);
        accessor.setDestination(destination);
        accessor.setUser(user);
        accessor.setLeaveMutable(true);
        interceptor.preSend(
                MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders()), null);
    }
}
