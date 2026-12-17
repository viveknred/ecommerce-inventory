package com.example.ecommerce.security;

import java.util.regex.Pattern;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

/**
 * Authenticates STOMP sessions from the {@code Authorization} CONNECT header
 * and whitelists what clients may do.
 *
 * <p>Order-status topics stay open, as in backend Phase 5. Private queues need
 * a signed-in session. Everything else is refused: the simple broker accepts
 * wildcard subscriptions such as {@code /queue/**}, which would otherwise
 * expose every vendor's notifications, and raw SENDs could forge them.
 */
@Component
public class StompSecurityInterceptor implements ChannelInterceptor {

    private static final Pattern PUBLIC_TOPIC = Pattern.compile("/topic/orders/\\d+");
    private static final Pattern PRIVATE_QUEUE = Pattern.compile("/user/queue/[a-z-]+");

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    public StompSecurityInterceptor(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {

        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        if (accessor.getCommand() == StompCommand.CONNECT
                || accessor.getCommand() == StompCommand.STOMP) {
            authenticate(accessor);
        } else if (accessor.getCommand() == StompCommand.SUBSCRIBE) {
            authoriseSubscription(accessor);
        } else if (accessor.getCommand() == StompCommand.SEND) {
            throw new MessagingException("Clients may not send messages");
        }

        return message;
    }

    private void authenticate(StompHeaderAccessor accessor) {

        String header = accessor.getFirstNativeHeader("Authorization");

        if (header == null || !header.startsWith("Bearer ")) {
            return;
        }

        try {
            String token = header.substring(7);
            UserDetails user =
                    userDetailsService.loadUserByUsername(jwtService.extractEmail(token));

            if (!jwtService.isTokenValid(token, user.getUsername())) {
                throw new MessagingException("Invalid token");
            }

            accessor.setUser(
                    new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities())
            );
        } catch (RuntimeException ex) {
            throw new MessagingException("Invalid or expired token");
        }
    }

    private void authoriseSubscription(StompHeaderAccessor accessor) {

        String destination = accessor.getDestination();

        boolean allowed = destination != null
                && (PUBLIC_TOPIC.matcher(destination).matches()
                || (accessor.getUser() != null
                && PRIVATE_QUEUE.matcher(destination).matches()));

        if (!allowed) {
            throw new MessagingException("Subscription not allowed: " + destination);
        }
    }
}
