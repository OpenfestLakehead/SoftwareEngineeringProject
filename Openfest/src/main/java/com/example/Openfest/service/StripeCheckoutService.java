package com.example.Openfest.service;

import com.example.Openfest.entity.TicketOrder;
import com.stripe.exception.StripeException;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.param.checkout.SessionCreateParams;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class StripeCheckoutService {

    @Value("${stripe.secret-key}")
    private String secretKey;

    @Value("${stripe.currency}")
    private String currency;

    public boolean isConfigured() {
        return secretKey != null && !secretKey.isBlank();
    }

    public Session retrieveCheckoutSession(String sessionId)
            throws StripeException {

        if (!isConfigured()) {
            throw new IllegalStateException("Stripe is not configured");
        }

        RequestOptions options = RequestOptions.builder()
                .setApiKey(secretKey)
                .build();

        return Session.retrieve(sessionId, options);
    }

    public Session createCheckoutSession(TicketOrder order)
            throws StripeException {

        if (!isConfigured()) {
            throw new IllegalStateException("Stripe is not configured");
        }

        if (order.getStripeSessionId() != null) {
            return retrieveCheckoutSession(order.getStripeSessionId());
        }

        long amount = order.getAmount()
                .movePointRight(2)
                .longValueExact();

        SessionCreateParams params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .addAllowedPaymentMethodType(
                        SessionCreateParams.AllowedPaymentMethodType.CARD)
                .setSuccessUrl(
                        "http://localhost:3000/dashboard?payment=success")
                .setCancelUrl(
                        "http://localhost:3000/dashboard?payment=cancelled")
                .putMetadata("orderId", order.getId().toString())
                .addLineItem(
                        SessionCreateParams.LineItem.builder()
                                .setQuantity(1L)
                                .setPriceData(
                                        SessionCreateParams.LineItem.PriceData.builder()
                                                .setCurrency(currency)
                                                .setUnitAmount(amount)
                                                .setProductData(
                                                        SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                                                .setName(order.getEvent().getTitle())
                                                                .build())
                                                .build())
                                .build())
                .build();

        RequestOptions options = RequestOptions.builder()
                .setApiKey(secretKey)
                .setIdempotencyKey("ticket-order-" + order.getId())
                .build();

        return Session.create(params, options);
    }
}