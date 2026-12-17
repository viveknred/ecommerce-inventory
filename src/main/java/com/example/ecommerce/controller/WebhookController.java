package com.example.ecommerce.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.ecommerce.dto.ActiveRequest;
import com.example.ecommerce.dto.WebhookRequest;
import com.example.ecommerce.dto.WebhookResponse;
import com.example.ecommerce.service.WebhookService;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/vendors/webhooks")
@PreAuthorize("hasRole('VENDOR')")
@Tag(name = "Webhooks", description = "Outgoing webhook subscriptions of the signed-in vendor")
public class WebhookController {

    private final WebhookService webhookService;

    public WebhookController(WebhookService webhookService) {
        this.webhookService = webhookService;
    }

    @GetMapping
    public List<WebhookResponse> list() {
        return webhookService.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WebhookResponse register(@Valid @RequestBody WebhookRequest request) {
        return webhookService.register(request);
    }

    @PatchMapping("/{id}")
    public WebhookResponse setActive(
            @PathVariable("id") Long id,
            @Valid @RequestBody ActiveRequest request) {
        return webhookService.setActive(id, request.active());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) {
        webhookService.delete(id);
    }
}
