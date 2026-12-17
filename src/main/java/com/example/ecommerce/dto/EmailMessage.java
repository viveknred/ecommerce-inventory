package com.example.ecommerce.dto;

/** One outgoing email, as queued on the email topic. */
public record EmailMessage(String to, String subject, String body) {
}
