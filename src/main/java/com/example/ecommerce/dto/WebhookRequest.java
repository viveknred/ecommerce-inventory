package com.example.ecommerce.dto;

import java.util.Set;

import com.example.ecommerce.entity.WebhookEventType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record WebhookRequest(
        @NotBlank @Size(max = 2048) String targetUrl,
        @NotEmpty(message = "select at least one event") Set<WebhookEventType> events) {
}
