package com.example.ecommerce.dto;

import jakarta.validation.constraints.NotNull;

/** Body of the active/inactive toggles on products and webhooks. */
public record ActiveRequest(@NotNull Boolean active) {
}
