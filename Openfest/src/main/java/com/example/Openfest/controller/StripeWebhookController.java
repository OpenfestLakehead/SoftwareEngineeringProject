package com.example.Openfest.controller;

import com.example.Openfest.service.PaymentOrderService;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import com.stripe.model.StripeObject;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/webhooks/stripe")
public class StripeWebhookController {

    private final PaymentOrderService paymentOrderService;

    @Value("${stripe.webhook-secret}")
    private String webhookSecret;

    public StripeWebhookController(
            PaymentOrderService paymentOrderService) {
        this.paymentOrderService = paymentOrderService;
    }

    @PostMapping
    public ResponseEntity<String> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String signature) {

        if (webhookSecret == null || webhookSecret.isBlank()) {
            return ResponseEntity.status(503)
                    .body("Webhook is not configured");
        }

        Event event;

        try {
            event = Webhook.constructEvent(
                    payload, signature, webhookSecret);

        } catch (SignatureVerificationException e) {

            System.err.println("Stripe signature verification failed");

            return ResponseEntity.badRequest()
                    .body("Invalid Stripe signature");

        } catch (RuntimeException e) {

            System.err.println("Stripe webhook payload error: "
                    + e.getClass().getSimpleName());

            return ResponseEntity.badRequest()
                    .body("Invalid webhook payload");
        }

        boolean completed = "checkout.session.completed"
                .equals(event.getType());

        boolean expired = "checkout.session.expired"
                .equals(event.getType());

        if (completed || expired) {

            StripeObject object = event.getDataObjectDeserializer()
                    .getObject()
                    .orElse(null);

            if (!(object instanceof Session session)) {
                return ResponseEntity.status(500)
                        .body("Unable to read checkout session");
            }

            try {
                String orderMetadata = session.getMetadata()
                        .get("orderId");

                if (orderMetadata == null) {
                    return ResponseEntity.ok("Unrelated checkout session");
                }

                Long orderId = Long.valueOf(orderMetadata);

                if (completed) {

                    if (!"paid".equals(session.getPaymentStatus())) {
                        return ResponseEntity.ok("Payment not completed");
                    }

                    paymentOrderService.confirmPayment(
                            orderId,
                            session.getId(),
                            session.getAmountTotal(),
                            session.getCurrency(),
                            session.getPaymentStatus()
                    );

                } else if (expired) {

                    paymentOrderService.expireOrder(
                            orderId,
                            session.getId()
                    );
                }

            } catch (RuntimeException e) {
                return ResponseEntity.status(500)
                        .body("Unable to process payment event");
            }
        }

        return ResponseEntity.ok("Webhook received");
    }
}