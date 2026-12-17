package com.example.ecommerce.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VendorProfileRequest(
        @NotBlank @Size(max = 255) String businessName,
        @NotBlank @Email @Size(max = 255) String supportEmail,
        @Size(max = 255) String logoUrl) {
}
