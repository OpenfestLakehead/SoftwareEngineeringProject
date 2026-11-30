package com.example.Openfest.service;

import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;

public interface StripeGateway {

    record CreateStripeSessionCommand(
            Long orderId,
            Long eventId,
            Long buyerId,
            String eventTitle,
            String buyerEmail,
            String currency,
            Long unitPriceCents,
            Integer quantity,
            Long applicationFeeCents,
            String destinationAccountId,
            long expiresAtEpochSeconds,
            String successUrl,
            String cancelUrl
    ) {}

    record StripeCheckoutSessionResult(
            String sessionId,
            String paymentIntentId,
            String url
    ) {}

    StripeCheckoutSessionResult createDestinationCheckoutSession(CreateStripeSessionCommand command)
            throws StripeException;

    void expireCheckoutSession(String sessionId) throws StripeException;

    Event constructVerifiedWebhookEvent(String payload, String sigHeader)
            throws SignatureVerificationException;
}
