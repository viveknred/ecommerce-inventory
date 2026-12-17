package com.example.ecommerce.service;

import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.ecommerce.dto.WebhookRequest;
import com.example.ecommerce.dto.WebhookResponse;
import com.example.ecommerce.entity.WebhookSubscription;
import com.example.ecommerce.exception.ResourceNotFoundException;
import com.example.ecommerce.repository.WebhookSubscriptionRepository;
import com.example.ecommerce.security.CurrentUserService;

/** Lets a vendor manage its own webhook subscriptions. */
@Service
public class WebhookService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final WebhookSubscriptionRepository repository;
    private final WebhookUrlValidator urlValidator;
    private final CurrentUserService currentUserService;
    private final VendorService vendorService;
    private final AuditService auditService;

    public WebhookService(
            WebhookSubscriptionRepository repository,
            WebhookUrlValidator urlValidator,
            CurrentUserService currentUserService,
            VendorService vendorService,
            AuditService auditService) {
        this.repository = repository;
        this.urlValidator = urlValidator;
        this.currentUserService = currentUserService;
        this.vendorService = vendorService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<WebhookResponse> list() {
        return repository
                .findByVendorIdOrderByIdDesc(currentUserService.requireCurrentVendorId())
                .stream()
                .map(WebhookResponse::from)
                .toList();
    }

    @Transactional
    public WebhookResponse register(WebhookRequest request) {

        Long vendorId = currentUserService.requireCurrentVendorId();

        WebhookSubscription subscription = new WebhookSubscription();
        subscription.setVendor(vendorService.getEntity(vendorId));
        subscription.setTargetUrl(urlValidator.validate(request.targetUrl()).toString());
        subscription.setEvents(request.events());
        subscription.setSecret(generateSecret());

        WebhookSubscription saved = repository.save(subscription);

        auditService.log(
                "Webhook",
                "WEBHOOK_REGISTERED",
                Map.of(
                        "webhookId", saved.getId(),
                        "vendorId", vendorId,
                        "targetUrl", saved.getTargetUrl(),
                        "events", request.events()
                )
        );

        return WebhookResponse.from(saved);
    }

    @Transactional
    public WebhookResponse setActive(Long id, boolean active) {
        WebhookSubscription subscription = requireOwn(id);
        subscription.setIsActive(active);
        return WebhookResponse.from(subscription);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(requireOwn(id));
    }

    private WebhookSubscription requireOwn(Long id) {

        Long vendorId = currentUserService.requireCurrentVendorId();

        WebhookSubscription subscription = repository
                .findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Webhook not found with id: " + id));

        if (!subscription.getVendor().getId().equals(vendorId)) {
            throw new AccessDeniedException("Webhook " + id + " belongs to another vendor");
        }

        return subscription;
    }

    private String generateSecret() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return "whsec_" + HexFormat.of().formatHex(bytes);
    }
}
