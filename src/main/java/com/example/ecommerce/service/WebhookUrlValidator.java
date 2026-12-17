package com.example.ecommerce.service;

import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Accepts only absolute http/https URLs and, unless explicitly allowed, refuses
 * hosts on the server's own or private network. Without that second rule a
 * vendor could make this server call its internal endpoints.
 */
@Component
public class WebhookUrlValidator {

    private final boolean allowPrivateTargets;

    public WebhookUrlValidator(
            @Value("${app.webhook.allow-private-targets:false}") boolean allowPrivateTargets) {
        this.allowPrivateTargets = allowPrivateTargets;
    }

    /**
     * Called on registration and again before every delivery, because DNS can
     * change in between.
     *
     * @throws IllegalArgumentException when the URL must not be called
     */
    public URI validate(String url) {

        URI uri;

        try {
            uri = new URI(url.trim());
        } catch (URISyntaxException ex) {
            throw new IllegalArgumentException("Webhook URL is not a valid URL");
        }

        if (!"http".equalsIgnoreCase(uri.getScheme())
                && !"https".equalsIgnoreCase(uri.getScheme())) {
            throw new IllegalArgumentException("Webhook URL must start with http:// or https://");
        }

        if (uri.getHost() == null || uri.getUserInfo() != null) {
            throw new IllegalArgumentException("Webhook URL must contain a valid host name");
        }

        if (!allowPrivateTargets && resolvesToPrivateAddress(uri.getHost())) {
            throw new IllegalArgumentException(
                    "Webhook URL must point to a publicly reachable host"
            );
        }

        return uri;
    }

    private boolean resolvesToPrivateAddress(String host) {
        try {
            for (InetAddress address : InetAddress.getAllByName(host)) {
                if (isPrivate(address)) {
                    return true;
                }
            }
            return false;
        } catch (UnknownHostException ex) {
            // Nothing to protect: an unresolvable host cannot be called.
            return false;
        }
    }

    private boolean isPrivate(InetAddress address) {
        byte[] bytes = address.getAddress();

        boolean uniqueLocalIpv6 =
                address instanceof Inet6Address && (bytes[0] & 0xFE) == 0xFC;
        boolean carrierGradeNat =
                bytes.length == 4 && (bytes[0] & 0xFF) == 100 && (bytes[1] & 0xC0) == 64;

        return address.isLoopbackAddress()
                || address.isAnyLocalAddress()
                || address.isLinkLocalAddress()
                || address.isSiteLocalAddress()
                || address.isMulticastAddress()
                || uniqueLocalIpv6
                || carrierGradeNat;
    }
}
